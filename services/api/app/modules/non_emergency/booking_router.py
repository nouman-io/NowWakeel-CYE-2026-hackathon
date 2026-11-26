from datetime import timedelta
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request
from pydantic import AwareDatetime
from sqlalchemy import text

from app.modules.catalog.schemas import Mode
from app.modules.identity.router import CurrentUser, Db, require_client
from app.modules.identity.schemas import Me
from app.modules.non_emergency import booking_actions as actions, booking_service as store
from app.modules.non_emergency.booking_types import (
    Cancel, Draft, Reschedule, ResponseToProposal, Submission, Version,
)

router = APIRouter(prefix="/api/v1/non-emergency", tags=["planned booking"])
Client = Annotated[Me, Depends(require_client)]
Key = Annotated[UUID, Header(alias="Idempotency-Key")]


def actor_side(row,user):
    if row.client_id == user.id and user.profileComplete and "client" in user.permissions.roles:
        return "client"
    if row.lawyer_id == user.id and "lawyer" in user.permissions.roles:
        return "lawyer"
    raise HTTPException(403,"BOOKING_ROLE_REQUIRED")


def action(db,user,booking_id,key,operation,data,handler,side=None):
    row = store.booking(db,booking_id,user.id,lock=True)
    viewer = actor_side(row,user)
    if side and side != viewer:
        raise HTTPException(403,"BOOKING_ROLE_REQUIRED")
    if user.permissions.bookingsRestricted and operation not in {"cancel","decline","complete"}:
        raise HTTPException(403,"BOOKING_ACCESS_RESTRICTED")
    operation = f"{operation}:{booking_id}"
    previous = store.begin_key(db,user.id,operation,key,data)
    row = store.expire(db,row)
    if previous is None:
        if row.version != data.version:
            raise HTTPException(409,"BOOKING_VERSION_CONFLICT")
        row = handler(db,row,user,data)
        store.end_key(db,user.id,operation,key,row.id)
    result = store.detail(db,row,user.id)
    db.commit()
    return result


@router.get("/available-slots")
def available_slots(user: CurrentUser, db: Db, serviceId: UUID, startsFrom: AwareDatetime,
                    startsBefore: AwareDatetime, mode: Mode | None = None, requestId: UUID | None = None):
    if user.permissions.bookingsRestricted:
        raise HTTPException(403,"BOOKING_ACCESS_RESTRICTED")
    if not startsFrom < startsBefore <= startsFrom+timedelta(days=31):
        raise HTTPException(422,"INVALID_SLOT_SEARCH_RANGE")
    if requestId is not None:
        row = store.booking(db,requestId,user.id)
        if actor_side(row,user) != "lawyer" or row.service_id != serviceId:
            raise HTTPException(403,"BOOKING_ROLE_REQUIRED")
    else:
        require_client(user)
    return store.available(db,serviceId,startsFrom,startsBefore,mode,exclude=requestId)


@router.post("/requests", status_code=201)
def create_request(data: Draft, user: Client, db: Db, key: Key, request: Request):
    if user.permissions.bookingsRestricted:
        raise HTTPException(403,"BOOKING_ACCESS_RESTRICTED")
    previous = store.begin_key(db,user.id,"create",key,data)
    if previous:
        row = store.expire(db,store.booking(db,previous,user.id,lock=True))
    else:
        row = store.create(db,user,data,request.app.state.planned_prepayment_required)
        store.end_key(db,user.id,"create",key,row.id)
    result = store.detail(db,row,user.id)
    db.commit()
    return result


@router.get("/requests")
def list_requests(user: CurrentUser, db: Db, view: str = "client",
                  limit: Annotated[int,Query(ge=1,le=50)] = 20,
                  offset: Annotated[int,Query(ge=0,le=10000)] = 0):
    if view == "client":
        require_client(user)
        where = "client_id=:user"
    elif view == "lawyer":
        if "lawyer" not in user.permissions.roles:
            raise HTTPException(403,"BOOKING_ROLE_REQUIRED")
        where = "lawyer_id=:user AND state<>'DRAFT'"
    else:
        raise HTTPException(422,"INVALID_BOOKING_VIEW")
    rows = db.execute(text(store.REQUEST+f" WHERE {where} ORDER BY created_at DESC,id LIMIT :limit OFFSET :offset"),
                      {"user":user.id,"limit":limit+1,"offset":offset}).mappings().all()
    active = sorted(rows[:limit], key=lambda row: (row.lawyer_id,row.id))
    details = {}
    for row in active:
        if row.state in {"REQUESTED","RESCHEDULE_PROPOSED","PAYMENT_REQUIRED"}:
            row = store.expire(db,store.booking(db,row.id,user.id,lock=True))
        details[row.id] = store.detail(db,row,user.id)
    db.commit()
    return {"items":[details[row.id] for row in rows[:limit]],"nextOffset":offset+limit if len(rows)>limit else None}


@router.get("/requests/{booking_id}")
def get_request(booking_id: UUID, user: CurrentUser, db: Db):
    row = store.booking(db,booking_id,user.id,lock=True)
    actor_side(row,user)
    result = store.detail(db,store.expire(db,row),user.id)
    db.commit()
    return result


@router.post("/requests/{booking_id}/submit")
def submit_request(booking_id: UUID, data: Submission, user: Client, db: Db, key: Key):
    return action(db,user,booking_id,key,"submit",data,actions.submit,"client")


@router.post("/requests/{booking_id}/accept")
def accept_request(booking_id: UUID, data: Version, user: CurrentUser, db: Db, key: Key):
    return action(db,user,booking_id,key,"accept",data,actions.accept,"lawyer")


@router.post("/requests/{booking_id}/decline")
def decline_request(booking_id: UUID, data: Version, user: CurrentUser, db: Db, key: Key):
    return action(db,user,booking_id,key,"decline",data,actions.decline,"lawyer")


@router.post("/requests/{booking_id}/reschedule")
def propose_reschedule(booking_id: UUID, data: Reschedule, user: CurrentUser, db: Db, key: Key):
    return action(db,user,booking_id,key,"propose",data,actions.propose,"lawyer")


@router.post("/requests/{booking_id}/reschedule-response")
def respond_to_reschedule(booking_id: UUID, data: ResponseToProposal, user: Client, db: Db, key: Key):
    return action(db,user,booking_id,key,"respond",data,actions.resolve_proposal,"client")


@router.post("/requests/{booking_id}/cancel")
def cancel_request(booking_id: UUID, data: Cancel, user: CurrentUser, db: Db, key: Key):
    return action(db,user,booking_id,key,"cancel",data,actions.cancel)


@router.post("/requests/{booking_id}/complete")
def complete_request(booking_id: UUID, data: Version, user: CurrentUser, db: Db, key: Key):
    return action(db,user,booking_id,key,"complete",data,actions.complete,"lawyer")


@router.get("/requests/{booking_id}/handoff")
def case_handoff(booking_id: UUID, user: CurrentUser, db: Db):
    row = store.booking(db,booking_id,user.id)
    actor_side(row,user)
    if row.state not in {"ACTIVE","COMPLETED"} or row.payment_status not in {"NOT_REQUIRED","VERIFIED"}:
        raise HTTPException(409,"CASE_HANDOFF_NOT_READY")
    return {"bookingId":row.id,"clientId":row.client_id,"lawyerId":row.lawyer_id,
            "serviceId":row.service_id,"feeVersionId":row.fee_version_id,"status":"READY"}
