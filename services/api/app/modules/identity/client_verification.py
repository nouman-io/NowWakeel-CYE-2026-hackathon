from base64 import b64decode
from binascii import Error as EncodingError
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, StringConstraints, ValidationError
from sqlalchemy import text
from starlette.concurrency import run_in_threadpool

from app.modules.identity.router import CurrentUser, Db, lock_identity_for_update, require_admin
from app.modules.identity.schemas import Me, ProfileText, TERMS_VERSION
from app.modules.identity.service import finish_profile
from app.modules.verification.schemas import Decision, Mime

router = APIRouter(prefix="/api/v1", tags=["client verification"])
Admin = Annotated[Me, Depends(require_admin)]
FILE_LIMIT = 5 * 1024 * 1024
REQUEST_LIMIT = 2 * (4 * ((FILE_LIMIT + 2) // 3)) + 4096


class Evidence(BaseModel):
    mime: Mime
    content: str

    def bytes(self):
        try:
            data = b64decode(self.content, validate=True)
        except (EncodingError, ValueError):
            raise HTTPException(422, "INVALID_CLIENT_EVIDENCE") from None
        if len(data) > FILE_LIMIT:
            raise HTTPException(422, "INVALID_CLIENT_EVIDENCE")
        return data


class Submission(BaseModel):
    legalName: ProfileText
    cnic: Annotated[str, StringConstraints(pattern=r"^(?:[0-9]{13}|[0-9]{5}-[0-9]{7}-[0-9])$")]
    front: Evidence
    back: Evidence


def find(db, user_id):
    return db.execute(text("""
        SELECT * FROM wakeelnow.client_verifications WHERE user_id=:id
    """), {"id": user_id}).mappings().one_or_none()


def summary(row):
    return dict(id=row.user_id, state=row.state, version=row.version,
                legalName=row.legal_name, submittedAt=row.submitted_at, reason=row.reason)


@router.get("/me/client-verification")
def own_status(user: CurrentUser, db: Db):
    row = find(db, user.id)
    return summary(row) if row else None


def submit(db, user, data, storage):
    lock_identity_for_update(db, user)
    row = find(db, user.id)
    if row and row.state not in {"CHANGES_REQUESTED", "REJECTED"}:
        raise HTTPException(409, "CLIENT_VERIFICATION_LOCKED")
    present = db.scalar(text("""
        SELECT EXISTS (
            SELECT 1 FROM wakeelnow.user_profiles p
            JOIN wakeelnow.client_profiles c ON c.user_id=p.id
            JOIN wakeelnow.user_consents t ON t.user_id=p.id
            WHERE p.id=:id AND p.display_name=:name AND t.purpose='TERMS'
                AND t.policy_version=:terms AND t.granted
        )
    """), {"id": user.id, "terms": TERMS_VERSION, "name": data.legalName})
    if not present:
        raise HTTPException(422, "PROFILE_FIELDS_REQUIRED")

    front, back = data.front.bytes(), data.back.bytes()
    next_version = row.version + 1 if row else 1
    prefix = f"clients/{user.id}/{next_version}"
    storage.upload_onboarding(f"{prefix}/front", data.front.mime, front)
    storage.upload_onboarding(f"{prefix}/back", data.back.mime, back)
    cnic = data.cnic.replace("-", "")
    row = db.execute(text("""
        INSERT INTO wakeelnow.client_verifications
            (user_id,state,legal_name,cnic,front_key,front_mime,back_key,back_mime)
        SELECT id,'SUBMITTED',display_name,:cnic,:front,:front_mime,:back,:back_mime
        FROM wakeelnow.user_profiles WHERE id=:id
        ON CONFLICT (user_id) DO UPDATE SET state='SUBMITTED',
            version=client_verifications.version+1, legal_name=EXCLUDED.legal_name, cnic=EXCLUDED.cnic,
            front_key=EXCLUDED.front_key, front_mime=EXCLUDED.front_mime, back_key=EXCLUDED.back_key,
            back_mime=EXCLUDED.back_mime, submitted_at=now(), reviewed_at=NULL, reviewer_id=NULL, reason=NULL
        RETURNING *
    """), {"id": user.id, "cnic": cnic, "front": f"{prefix}/front", "back": f"{prefix}/back",
            "front_mime": data.front.mime, "back_mime": data.back.mime}).mappings().one()
    db.execute(text("UPDATE wakeelnow.client_profiles SET cnic_last4=:last WHERE user_id=:id"),
               {"id": user.id, "last": cnic[-4:]})
    db.commit()
    return summary(row)


@router.put("/me/client-verification")
async def submit_verification(user: CurrentUser, db: Db, request: Request):
    body = bytearray()
    async for chunk in request.stream():
        if len(body) + len(chunk) > REQUEST_LIMIT:
            raise HTTPException(413, "DOCUMENT_TOO_LARGE")
        body.extend(chunk)
    try:
        data = Submission.model_validate_json(body)
    except ValidationError:
        raise HTTPException(422, "INVALID_CLIENT_VERIFICATION") from None
    return await run_in_threadpool(submit, db, user, data, request.app.state.evidence_storage)


@router.get("/admin/client-verifications")
def queue(user: Admin, db: Db, view: Literal["pending", "approved"] = "pending"):
    if view == "approved":
        rows = db.execute(text("""
            SELECT user_id,state,version,legal_name,submitted_at,reason,reviewed_at
            FROM wakeelnow.client_verifications
            WHERE state='APPROVED' AND user_id<>:actor
            ORDER BY reviewed_at DESC NULLS LAST, user_id LIMIT 50
        """), {"actor": user.id}).mappings()
        return [{**summary(row), "approvedAt": row.reviewed_at} for row in rows]
    rows = db.execute(text("""
        SELECT user_id,state,version,legal_name,submitted_at,reason FROM wakeelnow.client_verifications
        WHERE state='SUBMITTED' AND user_id<>:actor ORDER BY submitted_at, user_id LIMIT 50
    """), {"actor": user.id}).mappings()
    return [summary(row) for row in rows]


def review_row(db, client_id, user):
    if client_id == user.id:
        raise HTTPException(403, "REVIEW_NOT_AUTHORIZED")
    row = find(db, client_id)
    if not row:
        raise HTTPException(404, "CLIENT_VERIFICATION_NOT_FOUND")
    return row


@router.get("/admin/client-verifications/{client_id}")
def details(client_id: UUID, user: Admin, db: Db):
    row = review_row(db, client_id, user)
    profile = db.execute(text("""
        SELECT city, district, province, street_address AS "streetAddress",
               postal_code AS "postalCode", mobile_number AS "mobileNumber", language, cnic_last4 AS "cnicLast4"
        FROM wakeelnow.client_profiles WHERE user_id=:client_id
    """), {"client_id": client_id}).mappings().one_or_none()
    return {**summary(row), "cnic": row.cnic, "reviewedAt": row.reviewed_at,
            "profile": dict(profile) if profile else None}


@router.get("/admin/client-verifications/{client_id}/documents/{side}")
def download(client_id: UUID, side: Literal["front", "back"], user: Admin, db: Db, request: Request):
    row = review_row(db, client_id, user)
    if row.state not in {"SUBMITTED", "APPROVED"} or not row[f"{side}_key"] or not row[f"{side}_mime"]:
        raise HTTPException(404, "CLIENT_EVIDENCE_UNAVAILABLE")
    mime = row[f"{side}_mime"]
    suffix = {"application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png"}[mime]
    data = request.app.state.evidence_storage.download(row[f"{side}_key"])
    return Response(data, media_type=mime, headers={
        "Content-Disposition": f'attachment; filename="cnic-{side}.{suffix}"',
        "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    })


@router.post("/admin/client-verifications/{client_id}/decision")
def decide(client_id: UUID, data: Decision, user: Admin, db: Db):
    review_row(db, client_id, user)
    db.execute(text("SELECT id FROM wakeelnow.user_profiles WHERE id=:id FOR UPDATE"), {"id": client_id})
    row = db.execute(text("""
        UPDATE wakeelnow.client_verifications SET state=:state,version=version+1,cnic=NULL,
            reviewed_at=now(),reviewer_id=:reviewer,reason=:reason
        WHERE user_id=:id AND version=:version AND state='SUBMITTED' RETURNING *
    """), {"id": client_id, "version": data.version, "state": data.decision,
           "reviewer": user.id, "reason": data.reason}).mappings().one_or_none()
    if not row:
        raise HTTPException(409, "CLIENT_VERIFICATION_CHANGED")
    if data.decision == "APPROVED":
        finish_profile(db, client_id)
    db.commit()
    return summary(row)
