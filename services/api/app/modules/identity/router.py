import logging
from time import perf_counter
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from starlette.concurrency import run_in_threadpool
from sqlalchemy import text
from sqlalchemy.exc import NoResultFound
from sqlalchemy.orm import Session

from app.core.auth import Principal, require_principal
from app.core.database import get_session
from app.modules.identity.pictures import normalize_picture, read_picture
from app.modules.identity.schemas import Consent, ConsentInput, Dashboard, Me, Permissions, ProfileInput
from app.modules.identity.service import bootstrap_profile, read_identity, save_consent, update_profile

router = APIRouter(prefix="/api/v1", tags=["identity"])
logger = logging.getLogger("uvicorn.error")
Db = Annotated[Session, Depends(get_session)]


def current_user(principal: Annotated[Principal, Depends(require_principal)], db: Db, request: Request = None) -> Me:
    measure = request is not None and request.url.path == "/api/v1/me"
    if measure:
        started = perf_counter()
        db.connection()
        connected = perf_counter()
    try:
        identity = read_identity(db, principal.subject)
    except NoResultFound:
        bootstrap_profile(db, principal.subject)
        identity = read_identity(db, principal.subject)
        db.commit()
    if measure:
        logger.info(
            "identity_db connection_ms=%.1f lookup_commit_ms=%.1f",
            (connected - started) * 1000,
            (perf_counter() - connected) * 1000,
        )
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


def require_picture_owner(user: CurrentUser) -> Me:
    if not {"client", "lawyer"}.intersection(user.permissions.roles):
        raise HTTPException(403, "PICTURE_ACCESS_REQUIRED")
    return user


PictureOwner = Annotated[Me, Depends(require_picture_owner)]
PICTURE_HEADERS = {"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"}


@router.get("/me/profile-picture")
def get_picture(user: PictureOwner, db: Db) -> Response:
    image = db.scalar(text("SELECT image FROM wakeelnow.profile_pictures WHERE user_id=:owner"), {"owner": user.id})
    if image is None:
        return Response(status_code=204, headers=PICTURE_HEADERS)
    return Response(bytes(image), media_type="image/jpeg", headers=PICTURE_HEADERS)


def save_picture(db: Session, user: Me, image: bytes) -> None:
    lock_identity_for_update(db, user)
    db.execute(text("""
        INSERT INTO wakeelnow.profile_pictures (user_id, image) VALUES (:owner, :image)
        ON CONFLICT (user_id) DO UPDATE SET image=EXCLUDED.image
    """), {"owner": user.id, "image": image})
    db.commit()


@router.put("/me/profile-picture", status_code=204)
async def upload_picture(request: Request, user: PictureOwner, db: Db) -> Response:
    body = await read_picture(request)
    mime = request.headers.get("content-type", "").split(";", 1)[0].strip().lower()
    image = await run_in_threadpool(normalize_picture, body, mime)
    await run_in_threadpool(save_picture, db, user, image)
    return Response(status_code=204, headers=PICTURE_HEADERS)


@router.delete("/me/profile-picture", status_code=204)
def delete_picture(user: PictureOwner, db: Db) -> Response:
    lock_identity_for_update(db, user)
    db.execute(text("DELETE FROM wakeelnow.profile_pictures WHERE user_id=:owner"), {"owner": user.id})
    db.commit()
    return Response(status_code=204, headers=PICTURE_HEADERS)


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
