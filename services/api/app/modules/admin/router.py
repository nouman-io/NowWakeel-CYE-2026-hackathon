from datetime import datetime
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import text

from app.modules.identity.router import Db, require_admin
from app.modules.identity.schemas import Me

router = APIRouter(prefix="/api/v1/admin", tags=["operations"])


class PlannedSummary(BaseModel):
    id: UUID
    state: str
    starts_at: datetime


class UrgentSummary(BaseModel):
    id: UUID
    state: str
    category: str


class Operations(BaseModel):
    planned: list[PlannedSummary]
    urgent: list[UrgentSummary]


@router.get("/operations", response_model=Operations)
def operations(_admin: Annotated[Me, Depends(require_admin)], db: Db):
    planned = db.execute(text("""
        SELECT id,state,starts_at FROM wakeelnow.planned_requests
        ORDER BY created_at DESC,id DESC LIMIT 50
    """)).mappings().all()
    urgent = db.execute(text("""
        SELECT id,state,category FROM wakeelnow.urgent_requests
        ORDER BY created_at DESC,id DESC LIMIT 50
    """)).mappings().all()
    return {"planned": [dict(row) for row in planned], "urgent": [dict(row) for row in urgent]}
