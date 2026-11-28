import base64
from datetime import datetime
import hmac
import json
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query, Request
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import text

from app.modules.catalog.service import eligibility_sql
from app.modules.emergency import service
from app.modules.emergency.router import side
from app.modules.identity.router import CurrentUser, Db
from app.modules.identity.service import read_identity

router = APIRouter(prefix="/api/v1/emergency/requests/{key}/communication", tags=["emergency calls"])
inbox_router = APIRouter(prefix="/api/v1/emergency/calls", tags=["emergency calls"])
Mode = Literal["voice", "video"]
MEDIA = {"connecting", "connected", "reconnecting"}
TERMINAL = {"rejected", "missed", "failed", "ended"}


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Start(Input):
    mode: Mode
    attemptId: UUID


class Session(Input):
    callId: UUID


class LinkState(Session):
    state: Literal["connected", "reconnecting", "failed"]


class Signal(Session):
    messageId: UUID
    kind: Literal["offer", "answer", "ice"]
    payload: str = Field(min_length=1, max_length=32768)

    @model_validator(mode="after")
    def validate_payload(self):
        if self.kind == "ice":
            try:
                data = json.loads(self.payload)
                if (not isinstance(data, dict) or not isinstance(data.get("candidate"), str)
                        or not data["candidate"].startswith("candidate:")
                        or not set(data) <= {"candidate", "sdpMid", "sdpMLineIndex", "usernameFragment"}):
                    raise ValueError
            except ValueError:
                raise ValueError("Invalid ICE candidate") from None
        elif not self.payload.startswith("v=0"):
            raise ValueError("Invalid session description")
        return self


class Call(BaseModel):
    id: UUID
    mode: Mode
    state: str
    incoming: bool
    participant: str
    version: int
    expiresAt: datetime


class ReceivedSignal(BaseModel):
    cursor: int
    kind: Literal["offer", "answer", "ice"]
    payload: str


class Relay(BaseModel):
    urls: list[str]
    username: str
    credential: str


class Incoming(BaseModel):
    requestId: UUID
    mode: Mode
    participant: str


def authorize(db, key, user):
    request = service.request_row(db, key, user.id, True)
    viewer = side(request, user)
    if request.state != "ACTIVE" or request.mode not in {"PHONE", "VIDEO", "ON_SITE"}:
        raise HTTPException(409, "CALL_ENGAGEMENT_UNAVAILABLE")
    client = read_identity(db, request.client_id)
    if (user.permissions.bookingsRestricted or client.permissions.bookingsRestricted or not client.profileComplete
            or not db.scalar(text("SELECT EXISTS (SELECT 1 " + eligibility_sql(db) + " AND p.user_id=:lawyer)"),
                             {"lawyer": request.lawyer_id})):
        raise HTTPException(403, "CALL_PARTICIPANTS_UNAVAILABLE")
    other = request.lawyer_id if viewer == "client" else request.client_id
    name = db.scalar(text("SELECT display_name FROM wakeelnow.user_profiles WHERE id=:id"), {"id": other})
    return request, other, name or ("Selected lawyer" if viewer == "client" else "Requesting client")


def notify(db, request, call):
    service.publish(db, request, event="call", version=call.version)


def purge_calls(db):
    db.execute(text("""
        UPDATE wakeelnow.urgent_calls c SET
          state=CASE WHEN r.state<>'ACTIVE' THEN 'ended'
                     WHEN c.state='ringing' THEN 'missed' ELSE 'failed' END,
          ended_at=clock_timestamp(),version=c.version+1
        FROM wakeelnow.urgent_requests r WHERE r.id=c.request_id AND c.ended_at IS NULL
          AND (r.state<>'ACTIVE' OR c.expires_at<=clock_timestamp())
    """))
    db.execute(text("""
        DELETE FROM wakeelnow.urgent_call_signals s USING wakeelnow.urgent_calls c
        WHERE c.id=s.call_id AND (c.ended_at IS NOT NULL OR s.created_at<=clock_timestamp()-interval '90 seconds')
    """))
    db.commit()


def change(db, request, call, state, *, connected=None):
    row = db.execute(text("""
        UPDATE wakeelnow.urgent_calls SET state=:state,version=version+1,
          accepted_at=CASE WHEN accepted_at IS NULL AND :state='connecting' THEN clock_timestamp() ELSE accepted_at END,
          ended_at=CASE WHEN :terminal THEN clock_timestamp() ELSE ended_at END,
          expires_at=CASE WHEN :state='connecting' THEN clock_timestamp()+interval '60 seconds'
            WHEN :state='reconnecting' THEN LEAST(expires_at,clock_timestamp()+interval '45 seconds')
            WHEN :state='connected' THEN accepted_at+interval '2 hours' ELSE expires_at END,
          caller_connected=COALESCE(:caller,caller_connected),
          recipient_connected=COALESCE(:recipient,recipient_connected)
        WHERE id=:id RETURNING *
    """), {"id":call.id,"state":state,"terminal":state in TERMINAL,
           "caller": connected[0] if connected else None,"recipient": connected[1] if connected else None}).one()
    if state in TERMINAL:
        db.execute(text("DELETE FROM wakeelnow.urgent_call_signals WHERE call_id=:id"), {"id":call.id})
    notify(db,request,row)
    return row


def current(db, request, call_id=None):
    row = db.execute(text("""
        SELECT * FROM wakeelnow.urgent_calls WHERE request_id=:key AND (CAST(:id AS uuid) IS NULL OR id=:id)
        ORDER BY created_at DESC LIMIT 1 FOR UPDATE
    """), {"key":request.id,"id":call_id}).one_or_none()
    if row and row.ended_at is None and row.expires_at <= service.clock(db):
        row = change(db,request,row,"missed" if row.state=="ringing" else "failed")
    if call_id and not row:
        raise HTTPException(404,"CALL_NOT_FOUND")
    return row


def view(row, user, name):
    if row is None:
        return None
    return Call(id=row.id,mode=row.mode,state=row.state,incoming=row.recipient_id==user.id,
                participant=name,version=row.version,expiresAt=row.expires_at)


@inbox_router.get("/incoming", response_model=list[Incoming])
def incoming(user: CurrentUser, db: Db):
    if user.permissions.bookingsRestricted:
        return []
    rows = db.execute(text("""
        SELECT c.request_id FROM wakeelnow.urgent_calls c JOIN wakeelnow.urgent_requests r ON r.id=c.request_id
        WHERE c.recipient_id=:actor AND r.state='ACTIVE' AND c.state='ringing'
          AND c.expires_at>clock_timestamp() ORDER BY r.lawyer_id,c.request_id LIMIT 10
    """), {"actor":user.id}).scalars().all()
    items = []
    for key in rows:
        try:
            request, _, name = authorize(db,key,user)
        except HTTPException:
            continue
        row = current(db,request)
        if row and row.state=="ringing" and row.recipient_id==user.id:
            items.append(Incoming(requestId=key, mode=row.mode, participant=name))
    db.commit()
    return items


@inbox_router.delete("/me", status_code=204)
def sign_out(user: CurrentUser, db: Db):
    keys = db.execute(text("""
        SELECT c.request_id FROM wakeelnow.urgent_calls c
        JOIN wakeelnow.urgent_requests r ON r.id=c.request_id
        WHERE c.ended_at IS NULL AND (c.caller_id=:actor OR c.recipient_id=:actor)
        ORDER BY r.lawyer_id,c.request_id
    """), {"actor":user.id}).scalars().all()
    for key in keys:
        request = service.request_row(db,key,user.id,True)
        row = current(db,request)
        if row and row.ended_at is None:
            change(db,request,row,"ended")
    db.commit()


@router.get("", response_model=Call | None)
def read(key: UUID, user: CurrentUser, db: Db):
    request, _, name = authorize(db,key,user)
    result = view(current(db,request),user,name)
    db.commit()
    return result


@router.get("/relay", response_model=list[Relay])
def relay(key: UUID, request: Request, user: CurrentUser, db: Db):
    authorize(db,key,user)
    config = request.app.state.call_config
    urls = [value.strip() for value in config.webrtc_turn_urls.split(",") if value.strip()]
    if not urls:
        return []
    if config.webrtc_turn_secret:
        username = f"{int(service.clock(db).timestamp()) + 7500}:{user.id}"
        digest = hmac.digest(config.webrtc_turn_secret.get_secret_value().encode(),username.encode(),"sha1")
        return [Relay(urls=urls,username=username,credential=base64.b64encode(digest).decode("ascii"))]
    if config.webrtc_turn_username and config.webrtc_turn_credential:
        return [Relay(urls=urls,username=config.webrtc_turn_username,
                      credential=config.webrtc_turn_credential.get_secret_value())]
    return []


@router.post("/session", response_model=Call, status_code=201)
def start(key: UUID, data: Start, user: CurrentUser, db: Db):
    request, other, name = authorize(db,key,user)
    if data.mode == "video" and request.mode != "VIDEO":
        raise HTTPException(422,"CALL_MODE_UNAVAILABLE")
    prior = db.execute(text("""
        SELECT * FROM wakeelnow.urgent_calls WHERE request_id=:key AND caller_id=:user AND attempt_id=:attempt
    """), {"key":key,"user":user.id,"attempt":data.attemptId}).one_or_none()
    latest = current(db,request)
    if prior:
        result = view(latest if latest and latest.id==prior.id else prior,user,name)
        db.commit()
        return result
    if latest and latest.ended_at is None:
        raise HTTPException(409,"CALL_ALREADY_ACTIVE")
    if db.scalar(text("""
        SELECT count(*)>=5 FROM wakeelnow.urgent_calls
        WHERE caller_id=:user AND created_at>clock_timestamp()-interval '1 minute'
    """), {"user":user.id}):
        raise HTTPException(429,"CALL_RATE_LIMIT")
    row = db.execute(text("""
        INSERT INTO wakeelnow.urgent_calls(request_id,caller_id,recipient_id,attempt_id,mode,state,expires_at)
        VALUES (:key,:user,:other,:attempt,:mode,'ringing',clock_timestamp()+interval '60 seconds') RETURNING *
    """), {"key":key,"user":user.id,"other":other,"attempt":data.attemptId,"mode":data.mode}).one()
    notify(db,request,row)
    db.commit()
    return view(row,user,name)


@router.post("/{operation}", response_model=Call)
def action(key: UUID, operation: Literal["accept","reject","end"], data: Session, user: CurrentUser, db: Db):
    request, _, name = authorize(db,key,user)
    row = current(db,request,data.callId)
    target = {"accept":"connecting","reject":"rejected","end":"ended"}[operation]
    if operation!="end" and user.id!=row.recipient_id:
        raise HTTPException(403,"CALL_RECIPIENT_REQUIRED")
    if row.state==target or operation=="end" and row.state in TERMINAL:
        return view(row,user,name)
    if row.state in TERMINAL or operation!="end" and row.state!="ringing":
        raise HTTPException(409,"CALL_STATE_CONFLICT")
    result = change(db,request,row,target)
    db.commit()
    return view(result,user,name)


@router.put("/link", response_model=Call)
def link(key: UUID, data: LinkState, user: CurrentUser, db: Db):
    request, _, name = authorize(db,key,user)
    row = current(db,request,data.callId)
    if row.state not in MEDIA:
        raise HTTPException(409,"CALL_STATE_CONFLICT")
    connected = data.state=="connected"
    flags = (connected,row.recipient_connected) if user.id==row.caller_id else (row.caller_connected,connected)
    if data.state == "failed":
        target = "failed"
    elif data.state == "reconnecting":
        target = "reconnecting"
    else:
        target = "connected" if all(flags) else row.state
    if target!=row.state or flags!=(row.caller_connected,row.recipient_connected):
        row = change(db,request,row,target,connected=flags)
        db.commit()
    return view(row,user,name)


@router.get("/signals", response_model=list[ReceivedSignal])
def signals(key: UUID, callId: UUID, user: CurrentUser, db: Db, after: int = Query(0,ge=0)):
    request, _, _ = authorize(db,key,user)
    row = current(db,request,callId)
    if row.state not in MEDIA:
        raise HTTPException(409,"CALL_STATE_CONFLICT")
    return db.execute(text("""
        SELECT cursor,kind,payload FROM wakeelnow.urgent_call_signals
        WHERE call_id=:id AND sender_id<>:user AND cursor>:after
          AND created_at>clock_timestamp()-interval '90 seconds'
        ORDER BY cursor LIMIT 100
    """), {"id":row.id,"user":user.id,"after":after}).mappings().all()


@router.put("/signals", status_code=204)
def signal(key: UUID, data: Signal, user: CurrentUser, db: Db):
    request, _, _ = authorize(db,key,user)
    row = current(db,request,data.callId)
    if row.state not in MEDIA:
        raise HTTPException(409,"CALL_STATE_CONFLICT")
    if (data.kind=="offer" and user.id!=row.caller_id) or (data.kind=="answer" and user.id!=row.recipient_id):
        raise HTTPException(403,"CALL_SIGNAL_ROLE")
    params = {"id":row.id,"user":user.id,"message":data.messageId,"kind":data.kind,"payload":data.payload}
    if db.scalar(text("""
        SELECT EXISTS(SELECT 1 FROM wakeelnow.urgent_call_signals
        WHERE call_id=:id AND sender_id=:user AND message_id=:message)
    """),params):
        return
    if db.scalar(text("""
        SELECT count(*)>=100 FROM wakeelnow.urgent_call_signals
        WHERE call_id=:id AND sender_id=:user AND created_at>clock_timestamp()-interval '1 minute'
    """),params):
        raise HTTPException(429,"CALL_SIGNAL_RATE_LIMIT")
    db.execute(text("""
        INSERT INTO wakeelnow.urgent_call_signals(call_id,sender_id,message_id,kind,payload)
        VALUES (:id,:user,:message,:kind,:payload)
    """),params)
    row = db.execute(text("UPDATE wakeelnow.urgent_calls SET version=version+1 WHERE id=:id RETURNING *"),params).one()
    notify(db,request,row)
    db.commit()
