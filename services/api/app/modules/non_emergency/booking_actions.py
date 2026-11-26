from fastapi import HTTPException
from sqlalchemy import text

from app.modules.non_emergency import booking_service as store
from app.modules.non_emergency.booking_rules import after_accept
from app.modules.non_emergency.booking_types import Selection


def require_state(row, *states):
    if row.state not in states:
        raise HTTPException(409, "INVALID_BOOKING_TRANSITION")


def snapshot_slot(db,row):
    service = store.offer(db,row.service_id,row.lawyer_id,row.area_id)
    return {**dict(service), "durationMinutes":row.duration_minutes}


def current_selection(row):
    return Selection(windowId=row.window_id, startsAt=row.starts_at, mode=row.mode)


def submit(db,row,user,data):
    require_state(row,"DRAFT")
    brief = store.confirmed_intake(db,user.id,row.intake_id)
    offer = store.offer(db,row.service_id,row.lawyer_id,brief.area_id)
    if (brief.version != row.intake_version or offer["version"] != row.service_version
            or offer["feeVersionId"] != row.fee_version_id or data.feeVersionId != row.fee_version_id):
        raise HTTPException(409,"BOOKING_QUOTE_CHANGED")
    selection = current_selection(row)
    end = store.validate_slot(db,row.lawyer_id,selection,offer,row.id)
    deadline = min(store.now(db)+store.HOLD,row.starts_at)
    db.execute(text("UPDATE wakeelnow.planned_requests SET terms_version=:terms WHERE id=:id"),
               {"id":row.id,"terms":data.termsVersion})
    store.hold(db,row,selection,end,"ORIGINAL",deadline)
    return store.transition(db,row,"REQUESTED",user.id,deadline)


def confirm(db,row,actor):
    row = store.transition(db,row,"ACCEPTED",actor)
    row = store.transition(db,row,"CONFIRMED",actor)
    state = after_accept(row.payment_required)
    deadline = min(store.now(db)+store.PAYMENT,row.starts_at) if row.payment_required else None
    result = db.execute(text("""
        UPDATE wakeelnow.planned_reservations SET state=:state,expires_at=:deadline
        WHERE request_id=:id AND kind='ORIGINAL' AND state='HELD'
    """), {"id":row.id,"state":"HELD" if row.payment_required else "BOOKED","deadline":deadline})
    if result.rowcount != 1:
        raise HTTPException(409,"BOOKING_HOLD_UNAVAILABLE")
    return store.transition(db,row,state,actor,deadline)


def accept(db,row,user,_data):
    require_state(row,"REQUESTED")
    store.validate_slot(db,row.lawyer_id,current_selection(row),snapshot_slot(db,row),row.id)
    return confirm(db,row,user.id)


def decline(db,row,user,_data):
    require_state(row,"REQUESTED","RESCHEDULE_PROPOSED")
    store.release(db,row.id)
    store.proposal_status(db,row.id,"CANCELLED")
    return store.transition(db,row,"DECLINED",user.id)


def propose(db,row,user,data):
    require_state(row,"REQUESTED")
    if data.mode != row.mode or data.startsAt == row.starts_at:
        raise HTTPException(422,"INVALID_RESCHEDULE_SLOT")
    end = store.validate_slot(db,row.lawyer_id,data,snapshot_slot(db,row),row.id)
    deadline = min(row.expires_at, data.startsAt, store.now(db)+store.PROPOSAL)
    reservation = store.hold(db,row,data,end,"PROPOSED",deadline)
    db.execute(text("""
        INSERT INTO wakeelnow.planned_reschedules(request_id,reservation_id,state)
        VALUES (:id,:reservation,'PROPOSED')
    """), {"id":row.id,"reservation":reservation})
    return store.transition(db,row,"RESCHEDULE_PROPOSED",user.id,row.expires_at)


def resolve_proposal(db,row,user,data):
    require_state(row,"RESCHEDULE_PROPOSED")
    if not data.accept:
        store.release(db,row.id,"PROPOSED")
        store.proposal_status(db,row.id,"REJECTED")
        return store.transition(db,row,"REQUESTED",user.id,row.expires_at)
    proposed = db.execute(text("""
        SELECT id,window_id,starts_at,ends_at FROM wakeelnow.planned_reservations
        WHERE request_id=:id AND kind='PROPOSED' AND state='HELD'
    """), {"id":row.id}).mappings().one()
    selection = Selection(windowId=proposed.window_id,startsAt=proposed.starts_at,mode=row.mode)
    store.validate_slot(db,row.lawyer_id,selection,snapshot_slot(db,row),row.id)
    store.release(db,row.id,"ORIGINAL")
    db.execute(text("UPDATE wakeelnow.planned_reservations SET kind='ORIGINAL' WHERE id=:id"), {"id":proposed.id})
    store.proposal_status(db,row.id,"ACCEPTED")
    row = db.execute(text("""
        UPDATE wakeelnow.planned_requests SET window_id=:window,starts_at=:start,ends_at=:end
        WHERE id=:id RETURNING *
    """), {"id":row.id,"window":proposed.window_id,"start":proposed.starts_at,"end":proposed.ends_at}).mappings().one()
    return confirm(db,row,user.id)


def cancel(db,row,user,data):
    require_state(row,"DRAFT","REQUESTED","RESCHEDULE_PROPOSED","PAYMENT_REQUIRED","ACTIVE")
    if row.state != "DRAFT" and row.starts_at <= store.now(db):
        raise HTTPException(409,"CANCELLATION_WINDOW_CLOSED")
    store.release(db,row.id)
    store.proposal_status(db,row.id,"CANCELLED")
    db.execute(text("""
        INSERT INTO wakeelnow.planned_cancellations(request_id,actor_id,reason)
        VALUES (:id,:actor,:reason)
    """), {"id":row.id,"actor":user.id,"reason":data.reason})
    return store.transition(db,row,"CANCELLED",user.id)


def complete(db,row,user,_data):
    require_state(row,"ACTIVE")
    if row.ends_at > store.now(db):
        raise HTTPException(409,"APPOINTMENT_NOT_FINISHED")
    store.release(db,row.id)
    return store.transition(db,row,"COMPLETED",user.id)
