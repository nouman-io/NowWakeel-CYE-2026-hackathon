from hashlib import sha256
from typing import Annotated, Literal
from urllib.parse import quote, unquote
from uuid import UUID, uuid4

from fastapi import APIRouter, Header, HTTPException, Query, Request, Response
from pydantic import BaseModel, Field, StringConstraints
from sqlalchemy import text
from starlette.concurrency import run_in_threadpool

from app.modules.identity.router import CurrentUser, Db
from app.modules.verification.schemas import MAX_BYTES

router = APIRouter(prefix="/api/v1", tags=["case workspace"])
SELECT_CASE = """
    SELECT c.*,COALESCE(l.full_name,lp.display_name) AS lawyer_name,cp.display_name AS client_name,
           b.starts_at,b.ends_at,b.mode AS appointment_mode,b.state AS booking_state
    FROM wakeelnow.cases c
    JOIN wakeelnow.user_profiles cp ON cp.id=c.client_id
    JOIN wakeelnow.user_profiles lp ON lp.id=c.lawyer_id
    LEFT JOIN wakeelnow.lawyer_profiles l ON l.user_id=c.lawyer_id
    LEFT JOIN wakeelnow.planned_requests b ON b.id=c.booking_id
"""
OWNER = "(c.client_id=:actor AND :is_client OR c.lawyer_id=:actor AND :is_lawyer)"
PAYMENT = "(c.booking_id IS NULL OR b.payment_status IN ('VERIFIED','NOT_REQUIRED'))"
BUFFER_TYPES = {"application/pdf", "image/jpeg", "image/png"}


def role_params(user):
    return {"actor":user.id,"is_client":"client" in user.permissions.roles and user.profileComplete,
            "is_lawyer":"lawyer" in user.permissions.roles}


def owned(db, key, user, *, lock=False):
    row = db.execute(text(SELECT_CASE+f" WHERE c.id=:id AND {OWNER} AND {PAYMENT}"+
                          (" FOR UPDATE OF c" if lock else "")),
                     {"id":key,**role_params(user)}).mappings().one_or_none()
    if row is None:
        raise HTTPException(404,"CASE_NOT_FOUND")
    return row


def writable(db, key, user):
    row = owned(db,key,user,lock=True)
    if row.status!="ACTIVE":
        raise HTTPException(409,"CASE_READ_ONLY")
    if user.permissions.bookingsRestricted or not db.scalar(text("""
        SELECT wakeelnow.urgent_realtime_allowed(:client) AND wakeelnow.urgent_realtime_allowed(:lawyer)
    """),{"client":row.client_id,"lawyer":row.lawyer_id}):
        raise HTTPException(403,"CASE_ACCESS_RESTRICTED")
    return row


def event(db,key,kind,actor):
    db.execute(text("SELECT wakeelnow.case_event(:id,:kind,:actor)"),{"id":key,"kind":kind,"actor":actor})


def rows(db, query, params):
    return [dict(row) for row in db.execute(text(query),params).mappings()]


@router.get("/cases")
def cases(user:CurrentUser,db:Db,offset:int=Query(0,ge=0,le=10000),
          status:Literal["ACTIVE","COMPLETED","CANCELLED"]|None=None):
    data=rows(db,SELECT_CASE+f" WHERE {OWNER} AND {PAYMENT} AND (CAST(:status AS text) IS NULL OR c.status=:status)"
              " ORDER BY c.created_at DESC,c.id LIMIT 31 OFFSET :offset",
              {**role_params(user),"offset":offset,"status":status})
    return {"items":data[:30],"nextOffset":offset+30 if len(data)>30 else None}


@router.get("/cases/source/{kind}/{key}")
def source(kind:str,key:UUID,user:CurrentUser,db:Db):
    field={"planned":"booking_id","urgent":"urgent_id"}.get(kind)
    if field is None:
        raise HTTPException(404,"CASE_NOT_FOUND")
    row=db.execute(text(SELECT_CASE+f" WHERE c.{field}=:id AND {OWNER} AND {PAYMENT}"),
                   {"id":key,**role_params(user)}).mappings().one_or_none()
    if not row:
        raise HTTPException(404,"CASE_NOT_FOUND")
    return {"id":row.id}


@router.get("/cases/{key}")
def detail(key:UUID,user:CurrentUser,db:Db):
    return dict(owned(db,key,user))


@router.get("/cases/{key}/activity")
def activity(key:UUID,user:CurrentUser,db:Db,before:int=Query(2**63-1,gt=0,le=2**63-1)):
    owned(db,key,user)
    data=rows(db,"""SELECT id,kind,actor_id,created_at FROM wakeelnow.case_activity
              WHERE case_id=:id AND id<:before ORDER BY id DESC LIMIT 51""",{"id":key,"before":before})
    return {"items":data[:50],"nextBefore":data[49]["id"] if len(data)>50 else None}


@router.post("/cases/{key}/complete",status_code=204)
def complete(key:UUID,user:CurrentUser,db:Db):
    row=owned(db,key,user,lock=True)
    if row.lawyer_id!=user.id or "lawyer" not in user.permissions.roles:
        raise HTTPException(403,"CASE_LAWYER_REQUIRED")
    if row.status!="COMPLETED":
        writable(db,key,user)
        db.execute(text("UPDATE wakeelnow.cases SET status='COMPLETED' WHERE id=:id"),{"id":key})
        event(db,key,"CASE_CLOSED_BY_LAWYER",user.id)
        db.commit()


class Message(BaseModel):
    operationId:UUID
    body:Annotated[str,StringConstraints(strip_whitespace=True,min_length=1,max_length=4000)]


class ReadThrough(BaseModel):
    through:int=Field(ge=1,le=2**63-1)


@router.get("/cases/{key}/messages")
def messages(key:UUID,user:CurrentUser,db:Db,before:int=Query(2**63-1,gt=0,le=2**63-1)):
    owned(db,key,user)
    data=rows(db,"""SELECT id,body,sender_id=:actor AS mine,created_at,read_at
              FROM wakeelnow.case_messages WHERE case_id=:id AND id<:before ORDER BY id DESC LIMIT 51""",
              {"id":key,"actor":user.id,"before":before})
    return {"items":data[:50],"nextBefore":data[49]["id"] if len(data)>50 else None}


@router.post("/cases/{key}/messages",status_code=201)
def send_message(key:UUID,data:Message,user:CurrentUser,db:Db):
    writable(db,key,user)
    params={"id":key,"actor":user.id,"operation":data.operationId,"body":data.body}
    result=db.scalar(text("""
        INSERT INTO wakeelnow.case_messages(case_id,sender_id,operation_id,body)
        VALUES (:id,:actor,:operation,:body)
        ON CONFLICT(case_id,sender_id,operation_id) DO NOTHING RETURNING id
    """),params)
    if result is not None:
        event(db,key,"CASE_MESSAGE",user.id)
    else:
        previous=db.execute(text("""SELECT id,body FROM wakeelnow.case_messages
          WHERE case_id=:id AND sender_id=:actor AND operation_id=:operation"""),params).one()
        if previous.body!=data.body:
            raise HTTPException(409,"MESSAGE_IDEMPOTENCY_CONFLICT")
        result=previous.id
    db.commit()
    return {"id":result}


@router.put("/cases/{key}/messages/read",status_code=204)
def read_messages(key:UUID,data:ReadThrough,user:CurrentUser,db:Db):
    owned(db,key,user)
    result=db.execute(text("""
        UPDATE wakeelnow.case_messages SET read_at=clock_timestamp()
        WHERE case_id=:id AND sender_id<>:actor AND read_at IS NULL AND id<=:through
    """),{"id":key,"actor":user.id,"through":data.through})
    if result.rowcount:
        # Clear message notifications once the recipient has read the case inbox.
        db.execute(text("""
            UPDATE wakeelnow.case_notifications n SET read_at=clock_timestamp()
            FROM wakeelnow.case_activity a WHERE a.id=n.activity_id
              AND a.case_id=:id AND a.kind='CASE_MESSAGE' AND n.owner_id=:actor
              AND n.read_at IS NULL AND NOT EXISTS (
                SELECT 1 FROM wakeelnow.case_messages m WHERE m.case_id=:id
                AND m.sender_id<>:actor AND m.read_at IS NULL
              )
        """),{"id":key,"actor":user.id})
    db.commit()


@router.get("/cases/{key}/documents")
def documents(key:UUID,user:CurrentUser,db:Db):
    owned(db,key,user)
    return rows(db,"""SELECT id,filename,mime,byte_count,created_at,owner_id=:actor AS mine
                FROM wakeelnow.case_documents WHERE case_id=:id AND removed_at IS NULL
                ORDER BY created_at DESC,id""",{"id":key,"actor":user.id})


@router.post("/cases/{key}/documents",status_code=201)
async def upload(key:UUID,request:Request,user:CurrentUser,db:Db,
                 filename:Annotated[str,Header(min_length=1,max_length=2200,alias="X-Filename")]):
    mime=request.headers.get("content-type","")
    filename=unquote(filename)
    if mime not in BUFFER_TYPES or not 1<=len(filename.strip())<=180 or any(ord(c)<32 or c in "/\\" for c in filename):
        raise HTTPException(422,"CASE_DOCUMENT_INVALID")
    data=bytearray()
    async for chunk in request.stream():
        if len(data)+len(chunk)>MAX_BYTES:
            raise HTTPException(413,"DOCUMENT_TOO_LARGE")
        data.extend(chunk)
    if not data:
        raise HTTPException(422,"CASE_DOCUMENT_INVALID")
    doc=uuid4()

    def save():
        writable(db,key,user)
        storage=request.app.state.evidence_storage
        storage.upload(f"cases/{key}/{doc}",mime,bytes(data))
        db.execute(text("""
            INSERT INTO wakeelnow.case_documents(id,case_id,owner_id,filename,mime,byte_count,sha256)
            VALUES (:doc,:id,:actor,:filename,:mime,:size,:digest)
        """),{"doc":doc,"id":key,"actor":user.id,"filename":filename,"mime":mime,
               "size":len(data),"digest":sha256(data).hexdigest()})
        event(db,key,"CASE_DOCUMENT_ADDED",user.id)
        db.commit()
    await run_in_threadpool(save)
    return {"id":doc}


def document(db,key,doc,user,lock=False):
    case=owned(db,key,user,lock=lock)
    if case.status=="CANCELLED":
        raise HTTPException(409,"CASE_DOCUMENT_ACCESS_ENDED")
    row=db.execute(text("""SELECT * FROM wakeelnow.case_documents
                     WHERE id=:doc AND case_id=:id AND removed_at IS NULL"""),{"id":key,"doc":doc}).mappings().one_or_none()
    if row is None:
        raise HTTPException(404,"CASE_DOCUMENT_NOT_FOUND")
    return row


@router.get("/cases/{key}/documents/{doc}")
def download(key:UUID,doc:UUID,request:Request,user:CurrentUser,db:Db):
    row=document(db,key,doc,user)
    body=request.app.state.evidence_storage.download(f"cases/{key}/{doc}")
    document(db,key,doc,user)
    if len(body)!=row.byte_count or sha256(body).hexdigest()!=row.sha256:
        raise HTTPException(503,"DOCUMENT_INTEGRITY_FAILURE")
    return Response(body,media_type=row.mime,headers={"Cache-Control":"private, no-store",
                    "X-Content-Type-Options":"nosniff","Content-Disposition":f"attachment; filename*=UTF-8''{quote(row.filename,safe='')}"})


@router.delete("/cases/{key}/documents/{doc}",status_code=204)
def remove(key:UUID,doc:UUID,user:CurrentUser,db:Db):
    writable(db,key,user)
    row=document(db,key,doc,user)
    if row.owner_id!=user.id:
        raise HTTPException(403,"CASE_DOCUMENT_OWNER_REQUIRED")
    db.execute(text("UPDATE wakeelnow.case_documents SET removed_at=clock_timestamp() WHERE id=:doc"),{"doc":doc})
    event(db,key,"CASE_DOCUMENT_REMOVED",user.id)
    db.commit()


@router.get("/case-notifications/unread-count")
def unread_notifications_count(user:CurrentUser,db:Db):
    count=db.scalar(text(
        "SELECT count(*) FROM wakeelnow.case_notifications n "
        "JOIN wakeelnow.case_activity a ON a.id=n.activity_id "
        "JOIN wakeelnow.cases c ON c.id=a.case_id LEFT JOIN wakeelnow.planned_requests b ON b.id=c.booking_id "
        f"WHERE n.owner_id=:actor AND n.read_at IS NULL AND {OWNER} AND {PAYMENT}"
    ),role_params(user))
    return {"unread":int(count or 0)}


@router.get("/case-notifications")
def notifications(user:CurrentUser,db:Db,before:int=Query(2**63-1,gt=0,le=2**63-1)):
    data=rows(db,"""SELECT n.id,n.read_at,a.kind,a.created_at,a.case_id
        FROM wakeelnow.case_notifications n JOIN wakeelnow.case_activity a ON a.id=n.activity_id
        JOIN wakeelnow.cases c ON c.id=a.case_id LEFT JOIN wakeelnow.planned_requests b ON b.id=c.booking_id
        WHERE n.owner_id=:actor AND n.id<:before AND """+OWNER+" AND "+PAYMENT+
        " ORDER BY n.id DESC LIMIT 51",{"before":before,**role_params(user)})
    return {"items":data[:50],"nextBefore":data[49]["id"] if len(data)>50 else None}


@router.put("/case-notifications/read",status_code=204)
def read_notifications(data:ReadThrough,user:CurrentUser,db:Db):
    db.execute(text("""
        UPDATE wakeelnow.case_notifications SET read_at=clock_timestamp()
        WHERE owner_id=:actor AND id<=:through AND read_at IS NULL
    """),{"actor":user.id,"through":data.through})
    db.commit()
