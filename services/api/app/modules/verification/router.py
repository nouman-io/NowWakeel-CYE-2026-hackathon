from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from sqlalchemy import text
from starlette.concurrency import run_in_threadpool

from app.modules.identity.router import CurrentUser, Db, lock_identity_for_update
from app.modules.identity.schemas import Me
from app.modules.verification import service
from app.modules.verification.schemas import Submission
from app.modules.verification.schemas import MAX_BYTES, ApplicationPatch, Decision, UploadIntent, Version

router = APIRouter(prefix="/api/v1", tags=["lawyer verification"])


def reviewer(user: CurrentUser) -> Me:
    if user.permissions.restricted or not {"admin", "reviewer"}.intersection(user.permissions.roles):
        raise HTTPException(403, "REVIEWER_REQUIRED")
    return user


Staff = Annotated[Me, Depends(reviewer)]


def visible_application(db, app_id, user, lock=False):
    row = service.find(db, app_id=app_id, lock=lock)
    if not row or (row.state != "SUBMITTED" and row.reviewer_id != user.id):
        raise HTTPException(404, "APPLICATION_NOT_FOUND")
    return row


@router.post("/lawyer/applications")
def create(user: CurrentUser, db: Db):
    lock_identity_for_update(db, user)
    result = service.detail(db, service.create(db, user.id))
    db.commit()
    return result


@router.get("/lawyer/applications/me")
def mine(user: CurrentUser, db: Db):
    row = service.find(db, owner=user.id)
    return service.detail(db, row) if row else None


@router.get("/lawyer/verification-status")
def verification_status(user: CurrentUser, db: Db, summary_only: bool = False):
    row = service.find(db, owner=user.id)
    if row is None:
        return None
    if summary_only:
        return {**service.summary(row), "history": service.review_history(db, row.id)}
    return service.detail(db, row)


@router.patch("/lawyer/applications/{app_id}")
def update(app_id: UUID, data: ApplicationPatch, user: CurrentUser, db: Db):
    row = service.owned(db, app_id, user.id)
    result = service.detail(db, service.update(db, row, data))
    db.commit()
    return result


@router.post("/lawyer/applications/{app_id}/submit")
def submit(app_id: UUID, data: Submission, user: CurrentUser, db: Db):
    row = service.owned(db, app_id, user.id)
    result = service.detail(db, service.submit(db, row, data.version, data.attested))
    db.commit()
    return result


@router.post("/lawyer/documents/upload-intent")
def upload_intent(data: UploadIntent, user: CurrentUser, db: Db, request: Request):
    row = service.owned(db, data.applicationId, user.id)
    service.editable(row)
    storage = request.app.state.evidence_storage
    storage.ensure_private()
    doc_id = service.start_upload(db, row, data)
    db.commit()
    return {"documentId": doc_id}


@router.put("/lawyer/documents/{doc_id}/content")
async def upload(doc_id: UUID, user: CurrentUser, db: Db, request: Request):
    body = bytearray()
    async for chunk in request.stream():
        if len(body) + len(chunk) > MAX_BYTES:
            raise HTTPException(413, "DOCUMENT_TOO_LARGE")
        body.extend(chunk)

    def save():
        result = service.finish_upload(db, doc_id, user.id, bytes(body), request.headers.get("content-type"),
                                       request.app.state.evidence_storage)
        db.commit()
        return result

    return await run_in_threadpool(save)


@router.get("/verification/documents/{doc_id}")
def download(doc_id: UUID, user: CurrentUser, db: Db, request: Request):
    doc, data = service.read_document(db, doc_id, user, request.app.state.evidence_storage)
    db.commit()
    extension = {"application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png"}[doc.mime]
    return Response(data, media_type=doc.mime, headers={
        "Content-Disposition": f'attachment; filename="{doc.kind.lower()}.{extension}"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
    })


@router.get("/admin/verifications")
def queue(user: Staff, db: Db, limit: Annotated[int, Query(ge=1, le=50)] = 25,
          offset: Annotated[int, Query(ge=0, le=10000)] = 0):
    rows = db.execute(text("""
        SELECT * FROM wakeelnow.verification_applications
        WHERE (state='SUBMITTED' AND lawyer_id<>:user) OR reviewer_id=:user
        ORDER BY CASE state WHEN 'SUBMITTED' THEN 0 WHEN 'UNDER_REVIEW' THEN 1 ELSE 2 END,
            submitted_at DESC NULLS LAST, id
        LIMIT :limit OFFSET :offset
    """), {"user": user.id, "limit": limit + 1, "offset": offset}).mappings().all()
    return {"items": [service.summary(row) for row in rows[:limit]],
            "nextOffset": offset + limit if len(rows) > limit else None}


@router.get("/admin/verifications/{app_id}")
def review_details(app_id: UUID, user: Staff, db: Db):
    row = visible_application(db, app_id, user)
    if row.lawyer_id == user.id:
        raise HTTPException(403, "REVIEW_NOT_AUTHORIZED")
    return service.detail(db, row) if row.reviewer_id == user.id else service.summary(row)


@router.post("/admin/verifications/{app_id}/claim")
def claim(app_id: UUID, data: Version, user: Staff, db: Db):
    row = visible_application(db, app_id, user, lock=True)
    result = service.detail(db, service.claim(db, row, user.id, data.version))
    db.commit()
    return result


@router.post("/admin/verifications/{app_id}/decision")
def decision(app_id: UUID, data: Decision, user: Staff, db: Db):
    row = visible_application(db, app_id, user, lock=True)
    result = service.detail(db, service.decide(db, row, user.id, data))
    db.commit()
    return result


@router.post("/lawyer/profile/activate")
def activate(user: CurrentUser, db: Db):
    lock_identity_for_update(db, user)
    row = service.find(db, owner=user.id, lock=True)
    if not row or row.state != "APPROVED" or "lawyer" not in user.permissions.roles or user.permissions.bookingsRestricted:
        raise HTTPException(403, "LAWYER_NOT_ELIGIBLE")
    changed = db.execute(text("""
        UPDATE wakeelnow.lawyer_profiles SET services_active=true,updated_at=now()
        WHERE user_id=:user AND NOT services_active
    """), {"user": user.id}).rowcount
    if changed:
        service.audit(db, row, user.id, "PROFESSIONAL_ACCESS_ACTIVATED")
    result = service.detail(db, row)
    db.commit()
    return result
