from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.auth import Principal, require_principal
from app.core.database import get_session
from app.modules.identity.schemas import Consent, ConsentInput, Dashboard, Me, Permissions, ProfileInput
from app.modules.identity.service import bootstrap_profile, read_identity, save_consent, update_profile

router = APIRouter(prefix="/api/v1", tags=["identity"])
Db = Annotated[Session, Depends(get_session)]


def current_user(principal: Annotated[Principal, Depends(require_principal)], db: Db) -> Me:
    bootstrap_profile(db, principal.subject)
    identity = read_identity(db, principal.subject)
    db.commit()
    return identity


CurrentUser = Annotated[Me, Depends(current_user)]


def require_client(user: CurrentUser) -> Me:
    if not user.profileComplete or "client" not in user.permissions.roles or user.permissions.restricted:
        raise HTTPException(403, "CLIENT_ACCESS_REQUIRED")
    return user


def require_lawyer(user: CurrentUser) -> Me:
    return require_role(user, "lawyer")


def require_reviewer(user: CurrentUser) -> Me:
    return require_role(user, "reviewer")


def require_admin(user: CurrentUser) -> Me:
    return require_role(user, "admin")


def require_role(user: Me, role: str) -> Me:
    if role not in user.permissions.roles or user.permissions.restricted:
        raise HTTPException(403, "ROLE_REQUIRED")
    return user


def lock_identity_for_update(db: Session, user: Me) -> None:
    db.execute(text("SELECT id FROM wakeelnow.user_profiles WHERE id = :subject FOR UPDATE"), {"subject": user.id})
    read_identity(db, user.id)


@router.get("/me")
def me(user: CurrentUser) -> Me:
    return user


@router.get("/me/permissions")
def permissions(user: CurrentUser) -> Permissions:
    return user.permissions


@router.patch("/me/profile")
def profile(data: ProfileInput, user: CurrentUser, db: Db) -> Me:
    lock_identity_for_update(db, user)
    result = update_profile(db, user.id, data)
    db.commit()
    return result


@router.post("/me/consents")
def consents(data: ConsentInput, user: CurrentUser, db: Db) -> Consent:
    lock_identity_for_update(db, user)
    result = save_consent(db, user.id, data)
    db.commit()
    return result


@router.get("/client/dashboard")
def dashboard(user: Annotated[Me, Depends(require_client)], db: Db) -> Dashboard:
    params = {"owner": user.id}
    planned = db.execute(text("""
        SELECT id::text,state FROM wakeelnow.planned_requests WHERE client_id=:owner
        ORDER BY created_at DESC,id DESC LIMIT 51
    """), params).mappings().all()
    urgent = db.execute(text("""
        SELECT id::text,state FROM wakeelnow.urgent_requests WHERE client_id=:owner
        ORDER BY created_at DESC,id DESC LIMIT 51
    """), params).mappings().all()
    cases = db.execute(text("""
        SELECT id::text,status AS state FROM wakeelnow.cases WHERE client_id=:owner
        ORDER BY created_at DESC,id DESC LIMIT 51
    """), params).mappings().all()
    unread = db.scalar(text("""
        SELECT count(*) FROM wakeelnow.case_notifications WHERE owner_id=:owner AND read_at IS NULL
    """), params)
    return Dashboard(planned=planned, urgent=urgent, cases=cases, unread=unread)
