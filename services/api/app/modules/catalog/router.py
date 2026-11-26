from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text

from app.modules.catalog import service
from app.modules.catalog.schemas import Mode, Offering, OfferingUpdate
from app.modules.identity.router import Db, require_client, require_lawyer
from app.modules.identity.schemas import Me

router = APIRouter(prefix="/api/v1", tags=["legal catalog"])
Lawyer = Annotated[Me, Depends(require_lawyer)]
Client = Annotated[Me, Depends(require_client)]


def filters(q: Annotated[str, Query(max_length=120)] = "",
            area: Annotated[str, Query(max_length=120)] = "",
            city: Annotated[str, Query(max_length=120)] = "",
            jurisdiction: Annotated[str, Query(max_length=120)] = "",
            mode: Mode | None = None,
            maxFeeMinor: Annotated[int | None, Query(ge=0, le=100_000_000)] = None,
            available: bool = False, limit: Annotated[int, Query(ge=1, le=50)] = 20,
            offset: Annotated[int, Query(ge=0, le=10000)] = 0):
    return dict(q=q.strip(), area=area.strip(), city=city.strip(), jurisdiction=jurisdiction.strip(),
                mode=mode or "", max_fee=maxFeeMinor, available=available, limit=limit, offset=offset)


@router.get("/practice-areas")
def practice_areas(db: Db, q: Annotated[str, Query(max_length=120)] = ""):
    rows = db.execute(text("""
        SELECT id,slug,name,aliases FROM wakeelnow.practice_areas a
        WHERE strpos(lower(a.name),lower(:q))>0
          OR EXISTS (SELECT 1 FROM unnest(a.aliases) x WHERE strpos(lower(x),lower(:q))>0)
        ORDER BY id
    """), {"q": q.strip()}).mappings().all()
    return {"items": [dict(row) for row in rows], "nextOffset": None}


@router.get("/lawyers")
def public_directory(db: Db, options: Annotated[dict, Depends(filters)]):
    return service.public_lawyers(db, **options)


@router.get("/lawyers/{lawyer_id}")
def public_profile(lawyer_id: UUID, db: Db):
    rows = service.public_lawyers(db, lawyer=lawyer_id, limit=1)["items"]
    if not rows:
        raise HTTPException(404, "LAWYER_NOT_FOUND")
    return rows[0]


@router.get("/search/lawyers")
def planned_search(user: Client, db: Db, intakeId: UUID, options: Annotated[dict, Depends(filters)], lawyerId: UUID | None = None):
    if user.permissions.bookingsRestricted:
        raise HTTPException(403, "CLIENT_INTAKE_RESTRICTED")
    area = db.execute(text("""
        SELECT a.slug FROM wakeelnow.legal_intakes i
        JOIN wakeelnow.practice_areas a ON a.id=i.area_id
        WHERE i.id=:id AND i.client_id=:owner AND i.confirmed
    """), {"id": intakeId, "owner": user.id}).scalar_one_or_none()
    if not area:
        raise HTTPException(404, "CONFIRMED_INTAKE_NOT_FOUND")
    return service.public_lawyers(db, **{**options, "area": area}, lawyer=lawyerId)


@router.get("/lawyer/services")
def offerings(user: Lawyer, db: Db):
    owner = service.approved_owner(db, user)
    rows = db.execute(text(service.OFFERING_FIELDS + " WHERE o.lawyer_id=:owner ORDER BY o.name,o.id"),
                      {"owner": owner.user_id}).mappings().all()
    return {"items": [dict(row) for row in rows], "nextOffset": None,
            "demoPracticeAreas": owner.practice_areas if owner.demo else None}


@router.post("/lawyer/services", status_code=201)
def create_offering(data: Offering, user: Lawyer, db: Db):
    owner = service.approved_owner(db, user, lock=True)
    result = service.save_offering(db, owner, data)
    db.commit()
    return result


@router.patch("/lawyer/services/{offering_id}")
def update_offering(offering_id: UUID, data: OfferingUpdate, user: Lawyer, db: Db):
    owner = service.approved_owner(db, user, lock=True)
    result = service.save_offering(db, owner, data, offering_id)
    db.commit()
    return result
