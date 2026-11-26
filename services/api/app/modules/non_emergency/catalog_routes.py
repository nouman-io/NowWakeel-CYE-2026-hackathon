from datetime import timedelta
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text

from app.modules.catalog import service
from app.modules.catalog.schemas import Brief, Intake, Window, WindowUpdate, utc_now
from app.modules.identity.router import Db, require_client, require_lawyer
from app.modules.identity.schemas import Me

router = APIRouter(prefix="/api/v1", tags=["planned preparation"])
Lawyer = Annotated[Me, Depends(require_lawyer)]
Client = Annotated[Me, Depends(require_client)]
WINDOW_FIELDS = 'id,mode,starts_at AS "startsAt",ends_at AS "endsAt",active,version'


def read_intake(db, user, intake):
    if user.permissions.bookingsRestricted:
        raise HTTPException(403, "CLIENT_INTAKE_RESTRICTED")
    row = db.execute(text("""
        SELECT i.id,a.slug AS "areaSlug",i.summary,i.confirmed,i.version
        FROM wakeelnow.legal_intakes i JOIN wakeelnow.practice_areas a ON a.id=i.area_id
        WHERE i.id=:id AND i.client_id=:owner
    """), {"id": intake, "owner": user.id}).mappings().one_or_none()
    if not row:
        raise HTTPException(404, "INTAKE_NOT_FOUND")
    return dict(row)


@router.post("/intakes", status_code=201)
def create_intake(data: Intake, user: Client, db: Db):
    if user.permissions.bookingsRestricted:
        raise HTTPException(403, "CLIENT_INTAKE_RESTRICTED")
    area = service.area_for(db, data.areaSlug)
    intake = db.scalar(text("""
        INSERT INTO wakeelnow.legal_intakes (client_id,area_id) VALUES (:owner,:area) RETURNING id
    """), {"owner": user.id, "area": area.id})
    result = read_intake(db, user, intake)
    db.commit()
    return result


@router.get("/intakes/{intake_id}")
def get_intake(intake_id: UUID, user: Client, db: Db):
    return read_intake(db, user, intake_id)


@router.patch("/intakes/{intake_id}/brief")
def update_brief(intake_id: UUID, data: Brief, user: Client, db: Db):
    read_intake(db, user, intake_id)
    area = service.area_for(db, data.areaSlug)
    result = db.execute(text("""
        UPDATE wakeelnow.legal_intakes SET area_id=:area,summary=:summary,confirmed=:confirmed,
          version=version+1,updated_at=now() WHERE id=:id AND client_id=:owner AND version=:version
    """), {"area": area.id, "summary": data.summary, "confirmed": data.confirmed,
           "id": intake_id, "owner": user.id, "version": data.version})
    if result.rowcount != 1:
        raise HTTPException(409, "INTAKE_VERSION_CONFLICT")
    row = read_intake(db, user, intake_id)
    db.commit()
    return row


@router.post("/intakes/{intake_id}/classify")
def classify(intake_id: UUID, user: Client, db: Db):
    read_intake(db, user, intake_id)
    raise HTTPException(503, "AI_CLASSIFICATION_UNAVAILABLE")


@router.get("/non-emergency/availability")
def availability(user: Lawyer, db: Db):
    service.approved_owner(db, user)
    rows = db.execute(text(f"""
        SELECT {WINDOW_FIELDS} FROM wakeelnow.planned_availability
        WHERE lawyer_id=:owner AND ends_at>now() ORDER BY starts_at,id LIMIT 200
    """), {"owner": user.id}).mappings().all()
    return {"items": [dict(row) for row in rows], "nextOffset": None}


def save_window(db, user, data, window=None):
    service.approved_owner(db, user, lock=True)
    active = data.active if window is not None else True
    now = utc_now()
    if active and (data.startsAt <= now or data.endsAt > now+timedelta(days=365)):
        raise HTTPException(422, "AVAILABILITY_OUTSIDE_SCHEDULING_HORIZON")
    fields = {"owner": user.id, "start": data.startsAt, "end": data.endsAt, "mode": data.mode, "id": window}
    if active and db.scalar(text("""
        SELECT EXISTS (
            SELECT 1 FROM wakeelnow.planned_availability WHERE lawyer_id=:owner AND active
              AND id IS DISTINCT FROM CAST(:id AS uuid) AND starts_at<:end AND ends_at>:start
        )
    """), fields):
        raise HTTPException(409, "AVAILABILITY_OVERLAP")
    if window is None:
        row = db.execute(text(f"""
            INSERT INTO wakeelnow.planned_availability (lawyer_id,mode,starts_at,ends_at)
            VALUES (:owner,:mode,:start,:end) RETURNING {WINDOW_FIELDS}
        """), fields).mappings().one()
    else:
        old = db.execute(text("""
            SELECT version FROM wakeelnow.planned_availability WHERE id=:id AND lawyer_id=:owner
        """), fields).scalar_one_or_none()
        if old is None:
            raise HTTPException(404, "AVAILABILITY_NOT_FOUND")
        if old != data.version:
            raise HTTPException(409, "AVAILABILITY_VERSION_CONFLICT")
        if db.scalar(text("""
            SELECT EXISTS (
                SELECT 1 FROM wakeelnow.planned_reservations
                WHERE window_id=:id AND ends_at>clock_timestamp()
                  AND (state='BOOKED' OR (state='HELD' AND expires_at>clock_timestamp()))
                  AND (NOT :active OR ends_at>:end OR :start<>(
                    SELECT starts_at FROM wakeelnow.planned_availability WHERE id=:id
                  ) OR :mode<>(
                    SELECT mode FROM wakeelnow.planned_availability WHERE id=:id
                  ))
            )
        """), {**fields,"active":active}):
            raise HTTPException(409, "AVAILABILITY_HAS_RESERVATIONS")
        row = db.execute(text(f"""
            UPDATE wakeelnow.planned_availability SET mode=:mode,starts_at=:start,ends_at=:end,
             active=:active,version=version+1 WHERE id=:id AND lawyer_id=:owner RETURNING {WINDOW_FIELDS}
        """), {**fields,"active":active}).mappings().one()
    db.commit()
    return dict(row)


@router.post("/non-emergency/availability", status_code=201)
def create_window(data: Window, user: Lawyer, db: Db):
    return save_window(db, user, data)


@router.patch("/non-emergency/availability/{window_id}")
def edit_window(window_id: UUID, data: WindowUpdate, user: Lawyer, db: Db):
    return save_window(db, user, data, window_id)


