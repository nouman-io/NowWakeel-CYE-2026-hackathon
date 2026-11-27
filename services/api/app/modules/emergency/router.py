from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from sqlalchemy import text

from app.modules.catalog.service import approved_owner
from app.modules.emergency import rules, service
from app.modules.emergency.types import (
    BroadcastFeedItem,
    BroadcastOfferCreate,
    BroadcastOfferView,
    BroadcastStart,
    ChooseOffer,
    DispatchView,
    Handoff,
    Intake,
    IntakeEdit,
    IntakeView,
    OnlineLawyerPin,
    Presence,
    PresenceHeartbeat,
    PresenceView,
    Progress,
    Quote,
    RadarView,
    RequestList,
    RequestView,
    SelectedLawyerView,
    Target,
    Version,
)
from app.modules.identity.router import CurrentUser, Db, require_client, require_lawyer
from app.modules.identity.schemas import Me

router = APIRouter(prefix="/api/v1/emergency", tags=["emergency legal assistance"])
Lawyer = Annotated[Me, Depends(require_lawyer)]
Key = Annotated[UUID, Header(alias="Idempotency-Key")]


def urgent_client(user: Annotated[Me, Depends(require_client)]) -> Me:
    if user.permissions.bookingsRestricted:
        raise HTTPException(403,"URGENT_ACCESS_RESTRICTED")
    return user


Client = Annotated[Me, Depends(urgent_client)]


def side(row,user):
    if row.client_id == user.id and "client" in user.permissions.roles and user.profileComplete:
        return "client"
    if row.lawyer_id == user.id and "lawyer" in user.permissions.roles:
        return "lawyer"
    raise HTTPException(403,"URGENT_PARTICIPANT_REQUIRED")


def mutation(db, key, user, data, expected=None, restricted=False):
    row = service.request_row(db,key,user.id,True)
    viewer = side(row,user)
    if expected and viewer != expected:
        raise HTTPException(403,"URGENT_ROLE_REQUIRED")
    if not restricted and user.permissions.bookingsRestricted:
        raise HTTPException(403,"URGENT_ACCESS_RESTRICTED")
    row=service.expire(db,row)
    if row.version != data.version:
        raise HTTPException(409,"URGENT_VERSION_CONFLICT")
    return row


def respond(db,row,user):
    result=service.detail(db,row,user.id)
    db.commit()
    return result


@router.post("/intakes",response_model=IntakeView,status_code=201)
def create_intake(data: Intake,user: Client,db: Db):
    row=service.save_intake(db,user.id,data)
    db.commit()
    return service.intake_view(row)


@router.get("/intakes/{key}",response_model=IntakeView)
def get_intake(key: UUID,user: Client,db: Db):
    return service.intake_view(service.intake(db,user.id,key))


@router.patch("/intakes/{key}",response_model=IntakeView)
def change_intake(key: UUID,data: IntakeEdit,user: Client,db: Db):
    row=service.save_intake(db,user.id,data,key)
    db.commit()
    return service.intake_view(row)


@router.get("/online-lawyers", response_model=list[OnlineLawyerPin])
def online_lawyers(
    user: Client,
    db: Db,
    latitude: float | None = Query(default=None, ge=-90, le=90),
    longitude: float | None = Query(default=None, ge=-180, le=180),
    radiusKm: Annotated[int, Query(ge=10, le=400)] = 10,
    category: str | None = None,
    mode: str | None = None,
):
    return service.online_lawyers(db, user.id, latitude=latitude, longitude=longitude, radius_km=radiusKm, category=category, mode=mode)


def searchable_intake(db, user, intake_id):
    row=service.intake(db,user.id,intake_id,True)
    if row.state=="DRAFT":
        rules.transition(row.state,"SEARCHING")
        db.execute(text("UPDATE wakeelnow.urgent_intakes SET state='SEARCHING' WHERE id=:id"),{"id":row.id})
    return row


@router.get("/available-lawyers",response_model=list[Quote])
def available_lawyers(intakeId: UUID,user: Client,db: Db,lawyerId: UUID | None=None,serviceId: UUID | None=None):
    row=searchable_intake(db,user,intakeId)
    choices=service.candidates(db,row,lawyerId,serviceId)
    db.commit()
    return choices


@router.get("/intakes/{key}/selected-lawyer", response_model=SelectedLawyerView)
def selected_lawyer(key: UUID, lawyerId: UUID, serviceId: UUID, user: Client, db: Db):
    row = searchable_intake(db, user, key)
    choices = service.candidates(db, row, lawyerId, serviceId)
    intake = service.intake_view(row)
    if intake.state == "DRAFT":
        intake = intake.model_copy(update={"state": "SEARCHING"})
    db.commit()
    return {"intake": intake, "quote": choices[0] if choices else None}


@router.post("/requests",response_model=RequestView,status_code=201)
def create_request(data: Target,user: Client,db: Db,key: Key):
    return respond(db,service.create_request(db,user,key,data),user)


@router.get("/requests",response_model=RequestList)
def list_requests(user: CurrentUser,db: Db,view: Literal["client","lawyer"]="client",
                  offset: Annotated[int,Query(ge=0,le=10000)]=0):
    if view=="client":
        require_client(user)
    elif "lawyer" not in user.permissions.roles:
        raise HTTPException(403,"URGENT_ROLE_REQUIRED")
    column="client_id" if view=="client" else "lawyer_id"
    rows=db.execute(text(service.REQUEST+f" WHERE {column}=:owner ORDER BY created_at DESC,id LIMIT 21 OFFSET :offset"),
                    {"owner":user.id,"offset":offset}).mappings().all()
    expired={}
    moment=service.clock(db)
    for row in sorted(rows[:20],key=lambda row:(row.lawyer_id,row.id)):
        if row.state=="PENDING_ACCEPTANCE" and row.expires_at <= moment:
            expired[row.id]=service.expire(db,service.request_row(db,row.id,user.id,True))
    items=[]
    for original in rows[:20]:
        row=expired.get(original.id,original)
        items.append(dict(id=row.id,category=row.category,mode=row.mode,state=row.state,city=row.city,
                          createdAt=row.created_at,expiresAt=row.expires_at))
    db.commit()
    return {"items":items,"nextOffset":offset+20 if len(rows)>20 else None}


@router.get("/requests/{key}",response_model=RequestView)
def read_request(key: UUID,user: CurrentUser,db: Db):
    row=service.request_row(db,key,user.id,True)
    side(row,user)
    return respond(db,service.expire(db,row),user)


@router.post("/requests/{key}/accept",response_model=RequestView)
def accept(key: UUID,data: Version,user: Lawyer,db: Db):
    row=mutation(db,key,user,data,"lawyer")
    return respond(db,service.accept(db,row,user.id),user)


@router.post("/requests/{key}/decline",response_model=RequestView)
def decline(key: UUID,data: Version,user: Lawyer,db: Db):
    row=mutation(db,key,user,data,"lawyer",True)
    return respond(db,service.jump(db,row,"DECLINED",user.id),user)


@router.post("/requests/{key}/cancel",response_model=RequestView)
def cancel(key: UUID,data: Version,user: CurrentUser,db: Db):
    row=mutation(db,key,user,data,restricted=True)
    if row.state=="PENDING_ACCEPTANCE" and side(row,user)!="client":
        raise HTTPException(403,"URGENT_ROLE_REQUIRED")
    return respond(db,service.jump(db,row,"CANCELLED",user.id),user)


@router.get("/availability",response_model=PresenceView)
def read_presence(user: Lawyer,db: Db):
    approved_owner(db,user)
    return service.presence(db,user)


@router.post("/availability",response_model=PresenceView)
def set_presence(data: Presence,user: Lawyer,db: Db):
    result=service.set_presence(db,user,data)
    db.commit()
    return result


@router.post("/presence/heartbeat",response_model=PresenceView)
def heartbeat(user: Lawyer,db: Db,data: PresenceHeartbeat | None = None):
    result=service.heartbeat(db,user,data)
    db.commit()
    return result


@router.get("/intakes/{key}/dispatch",response_model=DispatchView)
def get_dispatch(key: UUID,user: Client,db: Db):
    row=service.intake(db,user.id,key)
    result=service.dispatch_view(db,row)
    db.commit()
    return result


@router.post("/intakes/{key}/broadcast",response_model=DispatchView)
def start_broadcast(key: UUID,data: BroadcastStart,user: Client,db: Db):
    result=service.start_broadcast(db,user,key,data)
    db.commit()
    return result


@router.post("/intakes/{key}/broadcast/cancel",response_model=DispatchView)
def cancel_broadcast(key: UUID,data: Version,user: Client,db: Db):
    result=service.cancel_broadcast(db,user,key,data)
    db.commit()
    return result


@router.post("/intakes/{key}/offers/{offerId}/choose",response_model=RequestView)
def choose_offer(key: UUID,offerId: UUID,data: ChooseOffer,user: Client,db: Db):
    row=service.choose_offer(db,user,key,offerId,data)
    return respond(db,row,user)


@router.get("/radar",response_model=RadarView)
def lawyer_radar(user: Lawyer,db: Db):
    result=service.lawyer_radar(db,user)
    db.commit()
    return result


@router.post("/radar/{key}/respond",response_model=BroadcastOfferView)
def respond_radar(key: UUID,data: BroadcastOfferCreate,user: Lawyer,db: Db):
    result=service.respond_broadcast(db,user,key,data)
    db.commit()
    return result


@router.post("/requests/{key}/progress",response_model=RequestView)
def progress(key: UUID,data: Progress,user: Lawyer,db: Db):
    row=mutation(db,key,user,data,"lawyer",True)
    if row.state!="ACTIVE":
        raise HTTPException(409,"URGENT_STATE_CONFLICT")
    if row.mode=="ON_SITE":
        rules.progress_sequence(service.current_progress(db,key),data.step)
    elif data.step!="COMPLETED":
        raise HTTPException(422,"URGENT_ONSITE_REQUIRED")
    if data.step=="COMPLETED":
        return respond(db,service.jump(db,row,"COMPLETED",user.id),user)
    service.save_progress(db,row,user.id,data.step)
    row=db.execute(text("UPDATE wakeelnow.urgent_requests SET version=version+1 WHERE id=:id RETURNING *"),
                   {"id":key}).mappings().one()
    service.record(db,row,data.step,user.id)
    service.publish(db,row)
    return respond(db,row,user)


@router.patch("/requests/{key}/location-consent",response_model=RequestView)
def revoke_location(key: UUID,data: Version,user: CurrentUser,db: Db):
    row=mutation(db,key,user,data,"client",True)
    result=db.execute(text("""
        UPDATE wakeelnow.urgent_meetings SET revoked_at=clock_timestamp()
        WHERE request_id=:id AND revoked_at IS NULL
    """),{"id":key})
    if result.rowcount:
        service.clear_position(db, key)
        row=db.execute(text("UPDATE wakeelnow.urgent_requests SET version=version+1 WHERE id=:id RETURNING *"),
                       {"id":key}).mappings().one()
        service.record(db,row,"LOCATION_REVOKED",user.id)
        service.publish(db,row)
    return respond(db,row,user)


@router.get("/requests/{key}/handoff",response_model=Handoff)
def handoff(key: UUID,user: CurrentUser,db: Db):
    row=service.request_row(db,key,user.id)
    side(row,user)
    if row.state not in {"ACTIVE","COMPLETED"}:
        raise HTTPException(409,"CASE_HANDOFF_NOT_READY")
    return {"requestId":row.id,"clientId":row.client_id,"lawyerId":row.lawyer_id,
            "feeVersionId":row.fee_version_id,"status":"READY"}
