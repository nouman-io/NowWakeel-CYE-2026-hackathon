from datetime import timedelta
from hashlib import sha256

from fastapi import HTTPException
from sqlalchemy import text

from app.modules.catalog.service import OFFERING_FIELDS, eligibility_sql
from app.modules.non_emergency.booking_rules import aligned_slot, allowed, after_accept, handoff

REQUEST = "SELECT * FROM wakeelnow.planned_requests"
HOLD = timedelta(minutes=30)
PROPOSAL = timedelta(minutes=15)
PAYMENT = timedelta(hours=24)


def now(db):
    return db.scalar(text("SELECT clock_timestamp()"))


def lock_lawyer(db, lawyer):
    db.execute(text("SELECT id FROM wakeelnow.user_profiles WHERE id=:id FOR UPDATE"), {"id":lawyer})


def record(db, row, actor):
    db.execute(text("""
        INSERT INTO wakeelnow.planned_status_history (request_id,version,state,actor_id)
        VALUES (:id,:version,:state,:actor)
    """), {"id":row.id,"version":row.version,"state":row.state,"actor":actor})


def transition(db, row, state, actor, expires=None):
    allowed(row.state, state)
    result = db.execute(text("""
        UPDATE wakeelnow.planned_requests
        SET state=:state,version=version+1,expires_at=:expires,updated_at=clock_timestamp()
        WHERE id=:id RETURNING *
    """), {"id":row.id,"state":state,"expires":expires}).mappings().one()
    record(db, result, actor)
    return result


def release(db, booking, kind=None):
    db.execute(text("""
        UPDATE wakeelnow.planned_reservations SET state='RELEASED'
        WHERE request_id=:id AND state<>'RELEASED' AND (CAST(:kind AS text) IS NULL OR kind=:kind)
    """), {"id":booking,"kind":kind})


def proposal_status(db, booking, status):
    db.execute(text("""
        UPDATE wakeelnow.planned_reschedules SET state=:state,decided_at=clock_timestamp()
        WHERE request_id=:id AND state='PROPOSED'
    """), {"id":booking,"state":status})


def expire(db, row):
    if row.state not in {"REQUESTED","RESCHEDULE_PROPOSED","PAYMENT_REQUIRED"}:
        return row
    moment = now(db)
    if row.expires_at and row.expires_at <= moment:
        release(db, row.id)
        proposal_status(db, row.id, "EXPIRED")
        return transition(db, row, "CANCELLED" if row.state == "PAYMENT_REQUIRED" else "EXPIRED", None)
    if row.state == "RESCHEDULE_PROPOSED":
        deadline = db.scalar(text("""
            SELECT expires_at FROM wakeelnow.planned_reservations
            WHERE request_id=:id AND kind='PROPOSED' AND state='HELD'
        """), {"id":row.id})
        if deadline is None or deadline <= moment:
            release(db, row.id, "PROPOSED")
            proposal_status(db, row.id, "EXPIRED")
            return transition(db, row, "REQUESTED", None, row.expires_at)
    return row


def booking(db, key, user, lock=False):
    row = db.execute(text(REQUEST + " WHERE id=:id AND (client_id=:user OR (lawyer_id=:user AND state<>'DRAFT'))"),
                     {"id":key,"user":user}).mappings().one_or_none()
    if row is None:
        raise HTTPException(404, "BOOKING_NOT_FOUND")
    if not lock:
        return row
    lock_lawyer(db, row.lawyer_id)
    return db.execute(text(REQUEST + " WHERE id=:id FOR UPDATE"), {"id":key}).mappings().one()


def offer(db, service, lawyer=None, area=None):
    result = db.execute(text("""
        WITH eligible AS (SELECT p.user_id,p.practice_areas
    """ + eligibility_sql(db) + """)
    """ + OFFERING_FIELDS + """
        JOIN eligible p ON p.user_id=o.lawyer_id
        WHERE o.id=:id AND o.published
          AND o.lawyer_id=COALESCE(CAST(:lawyer AS uuid),o.lawyer_id)
          AND a.id=COALESCE(CAST(:area AS integer),a.id)
          AND EXISTS(SELECT 1 FROM unnest(p.practice_areas) x WHERE lower(x)=lower(a.name))
    """), {"id":service,"lawyer":lawyer,"area":area}).mappings().one_or_none()
    if result is None:
        raise HTTPException(422, "BOOKING_SERVICE_INELIGIBLE")
    return result


def confirmed_intake(db, client, intake):
    row = db.execute(text("""
        SELECT id,area_id,summary,version FROM wakeelnow.legal_intakes
        WHERE id=:id AND client_id=:client AND confirmed AND length(btrim(summary))>0
        FOR SHARE
    """), {"id":intake,"client":client}).mappings().one_or_none()
    if not row:
        raise HTTPException(422, "CONFIRMED_BRIEF_REQUIRED")
    return row


def validate_slot(db, lawyer, selection, service, booking_id=None):
    window = db.execute(text("""
        SELECT * FROM wakeelnow.planned_availability WHERE id=:id AND lawyer_id=:lawyer AND active
    """), {"id":selection.windowId,"lawyer":lawyer}).mappings().one_or_none()
    start = selection.startsAt
    if (not window or window.mode != selection.mode or selection.mode not in service["modes"]
            or start <= now(db) or not aligned_slot(start,window.starts_at,window.ends_at,service["durationMinutes"])):
        raise HTTPException(422, "INVALID_APPOINTMENT_SLOT")
    end = start + timedelta(minutes=service["durationMinutes"])
    if db.scalar(text("""
        SELECT EXISTS(SELECT 1 FROM wakeelnow.urgent_requests
          WHERE lawyer_id=:lawyer AND state='ACTIVE' AND accepted_at<:end AND capacity_ends_at>:start)
    """), {"lawyer":lawyer,"start":start,"end":end}):
        raise HTTPException(409, "APPOINTMENT_SLOT_TAKEN")
    if db.scalar(text("""
        SELECT EXISTS(
            SELECT 1 FROM wakeelnow.planned_reservations v JOIN wakeelnow.planned_requests r ON r.id=v.request_id
            WHERE r.lawyer_id=:lawyer AND r.id IS DISTINCT FROM CAST(:request AS uuid)
              AND v.starts_at<:end AND v.ends_at>:start
              AND (v.state='BOOKED' OR (v.state='HELD' AND v.expires_at>clock_timestamp()))
        )
    """), {"lawyer":lawyer,"request":booking_id,"start":start,"end":end}):
        raise HTTPException(409, "APPOINTMENT_SLOT_TAKEN")
    return end


def available(db, service_id, date_from, date_to, mode=None, exclude=None):
    item = offer(db, service_id)
    rows = db.execute(text("""
        SELECT w.id AS "windowId",w.mode,s.slot AS "startsAt",
               s.slot+make_interval(mins=>:minutes) AS "endsAt"
        FROM wakeelnow.planned_availability w
        JOIN wakeelnow.service_offerings o ON o.lawyer_id=w.lawyer_id AND o.id=:service
        CROSS JOIN LATERAL generate_series(w.starts_at, w.ends_at-make_interval(mins=>:minutes),
                                           make_interval(mins=>:minutes)) AS s(slot)
        WHERE w.active AND w.ends_at>:start AND w.starts_at<:end
          AND w.mode=ANY(o.modes) AND (CAST(:mode AS text) IS NULL OR w.mode=:mode)
          AND s.slot>=:start AND s.slot<:end AND s.slot>clock_timestamp()
          AND NOT EXISTS (
              SELECT 1 FROM wakeelnow.urgent_requests u WHERE u.lawyer_id=w.lawyer_id
               AND u.state='ACTIVE' AND u.capacity_ends_at>s.slot
               AND u.accepted_at<s.slot+make_interval(mins=>:minutes)
          )
          AND NOT EXISTS (
              SELECT 1 FROM wakeelnow.planned_reservations v JOIN wakeelnow.planned_requests r ON r.id=v.request_id
              WHERE r.lawyer_id=w.lawyer_id AND r.id IS DISTINCT FROM CAST(:exclude AS uuid)
                AND v.starts_at<s.slot+make_interval(mins=>:minutes) AND v.ends_at>s.slot
                AND (v.state='BOOKED' OR (v.state='HELD' AND v.expires_at>clock_timestamp()))
          )
        ORDER BY s.slot,w.id LIMIT 500
    """), {"minutes":item["durationMinutes"],"service":service_id,"start":date_from,"end":date_to,
           "mode":mode,"exclude":exclude}).mappings().all()
    return {"items":[dict(row) for row in rows]}


def begin_key(db, user, operation, key, payload):
    digest = sha256(payload.model_dump_json().encode()).hexdigest()
    values = {"user":user,"operation":operation,"key":key,"digest":digest}
    db.execute(text("""
        INSERT INTO wakeelnow.planned_idempotency(actor_id,operation,key,fingerprint)
        VALUES (:user,:operation,:key,:digest) ON CONFLICT DO NOTHING
    """), values)
    row = db.execute(text("""
        SELECT fingerprint,request_id FROM wakeelnow.planned_idempotency
        WHERE actor_id=:user AND operation=:operation AND key=:key FOR UPDATE
    """), values).mappings().one()
    if row.fingerprint != digest:
        raise HTTPException(422, "IDEMPOTENCY_PAYLOAD_MISMATCH")
    return row.request_id


def end_key(db,user,operation,key,result):
    db.execute(text("""
        UPDATE wakeelnow.planned_idempotency SET request_id=:id
        WHERE actor_id=:user AND operation=:operation AND key=:key
    """), {"id":result,"user":user,"operation":operation,"key":key})


def create(db, user, data, prepayment):
    if data.lawyerId == user.id:
        raise HTTPException(422,"SELF_BOOKING_NOT_ALLOWED")
    lock_lawyer(db,data.lawyerId)
    brief = confirmed_intake(db,user.id,data.intakeId)
    item = offer(db,data.serviceId,data.lawyerId,brief.area_id)
    if db.scalar(text("""
        SELECT EXISTS(SELECT 1 FROM wakeelnow.planned_requests
        WHERE client_id=:client AND intake_id=:intake
          AND state IN ('DRAFT','REQUESTED','RESCHEDULE_PROPOSED','ACTIVE','PAYMENT_REQUIRED'))
    """), {"client":user.id,"intake":data.intakeId}):
        raise HTTPException(409,"OPEN_BOOKING_EXISTS")
    end = validate_slot(db,data.lawyerId,data,item)
    row = db.execute(text("""
        INSERT INTO wakeelnow.planned_requests
          (client_id,lawyer_id,intake_id,intake_version,brief,area_id,service_id,service_version,fee_version_id,
           service_name,scope,amount_minor,currency,duration_minutes,window_id,mode,starts_at,ends_at,
           payment_required,payment_status)
        VALUES (:client,:lawyer,:intake,:intake_version,:brief,:area,:service,:service_version,:fee,:name,
           :scope,:amount,:currency,:minutes,:window,:mode,:start,:end,:prepayment,:payment)
        ON CONFLICT (client_id,intake_id) WHERE state IN
            ('DRAFT','REQUESTED','RESCHEDULE_PROPOSED','PAYMENT_REQUIRED','ACTIVE') DO NOTHING
        RETURNING *
    """), {"client":user.id,"lawyer":data.lawyerId,"intake":brief.id,"intake_version":brief.version,
           "brief":brief.summary,"area":brief.area_id,"service":data.serviceId,"service_version":item["version"],
           "fee":item["feeVersionId"],"name":item["name"],"scope":item["scope"],"amount":item["amountMinor"],
           "currency":item["currency"],"minutes":item["durationMinutes"],"window":data.windowId,
           "mode":data.mode,"start":data.startsAt,"end":end,"prepayment":prepayment,
           "payment":"UNPAID" if prepayment else "NOT_REQUIRED"}).mappings().one_or_none()
    if row is None:
        raise HTTPException(409,"OPEN_BOOKING_EXISTS")
    record(db,row,user.id)
    return row


def hold(db,row,selection,end,kind,expires):
    return db.scalar(text("""
        INSERT INTO wakeelnow.planned_reservations(request_id,kind,window_id,starts_at,ends_at,state,expires_at)
        VALUES (:id,:kind,:window,:start,:end,'HELD',:expires) RETURNING id
    """), {"id":row.id,"kind":kind,"window":selection.windowId,"start":selection.startsAt,"end":end,"expires":expires})


def detail(db,row,user):
    history = db.execute(text("""
        SELECT state,version,occurred_at AS "occurredAt" FROM wakeelnow.planned_status_history
        WHERE request_id=:id ORDER BY version
    """), {"id":row.id}).mappings().all()
    proposed = db.execute(text("""
        SELECT v.starts_at AS "startsAt",v.ends_at AS "endsAt",v.expires_at AS "expiresAt"
        FROM wakeelnow.planned_reschedules p JOIN wakeelnow.planned_reservations v ON v.id=p.reservation_id
        WHERE p.request_id=:id AND p.state='PROPOSED'
    """), {"id":row.id}).mappings().one_or_none()
    cancellation = db.scalar(text("SELECT reason FROM wakeelnow.planned_cancellations WHERE request_id=:id"), {"id":row.id})
    moment = now(db)
    can_cancel = row.state == "DRAFT" or (
        row.state in {"REQUESTED","RESCHEDULE_PROPOSED","PAYMENT_REQUIRED","ACTIVE"} and row.starts_at > moment
    )
    return {
        "id":row.id,"intakeId":row.intake_id,"serviceId":row.service_id,"lawyerId":row.lawyer_id,
        "viewer":"client" if row.client_id == user else "lawyer",
        "state":row.state,"version":row.version,"brief":row.brief,"startsAt":row.starts_at,
        "endsAt":row.ends_at,"mode":row.mode,"expiresAt":row.expires_at,"proposal":dict(proposed) if proposed else None,
        "quote":{"feeVersionId":row.fee_version_id,"serviceName":row.service_name,"scope":row.scope,
                 "amountMinor":row.amount_minor,"currency":row.currency},
        "paymentStatus":row.payment_status,"history":[dict(event) for event in history],"cancellationReason":cancellation,
        "canCancel":can_cancel,"canComplete":row.state=="ACTIVE" and row.ends_at<=moment and row.lawyer_id==user,
        "caseHandoff":{"status":handoff(row.state),"bookingId":row.id},
    }
