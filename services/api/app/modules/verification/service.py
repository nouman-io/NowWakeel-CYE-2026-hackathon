from hashlib import sha256

from fastapi import HTTPException
from sqlalchemy import text

from app.modules.verification.rules import EDITABLE, check_review, check_submit
from app.modules.verification.schemas import ApplicationPatch, UploadIntent, Decision


def audit(db, application, actor, event, reason=None):
    db.execute(text("""
        INSERT INTO wakeelnow.verification_audit (application_id,actor_id,subject_id,event,version,reason)
        VALUES (:id,:actor,:subject,:event,:version,:reason)
    """), dict(id=application.id, actor=actor, subject=application.lawyer_id,
              event=event, version=application.version, reason=reason))


def find(db, app_id=None, owner=None, lock=False):
    where = "id=:value" if app_id else "lawyer_id=:value"
    suffix = " FOR UPDATE" if lock else ""
    return db.execute(text(f"SELECT * FROM wakeelnow.verification_applications WHERE {where}{suffix}"),
                      {"value": app_id or owner}).mappings().one_or_none()


def owned(db, app_id, user_id):
    row = find(db, app_id=app_id, lock=True)
    if row is None or row.lawyer_id != user_id:
        raise HTTPException(404, "APPLICATION_NOT_FOUND")
    return row


def editable(row, version=None):
    if row.state not in EDITABLE:
        raise HTTPException(409, "APPLICATION_READ_ONLY")
    if version is not None and row.version != version:
        raise HTTPException(409, "APPLICATION_VERSION_CONFLICT")


def create(db, user_id):
    if db.scalar(text("SELECT EXISTS(SELECT 1 FROM wakeelnow.demo_lawyers WHERE user_id=:user)"),
                 {"user": user_id}):
        raise HTTPException(409, "DEMO_ACCOUNT_PROFESSIONAL_ONBOARDING_DISABLED")
    db.execute(text("""
        INSERT INTO wakeelnow.lawyer_profiles (user_id) VALUES (:user)
        ON CONFLICT (user_id) DO NOTHING
    """), {"user": user_id})
    row = db.execute(text("""
        INSERT INTO wakeelnow.verification_applications (lawyer_id) VALUES (:user)
        ON CONFLICT (lawyer_id) DO NOTHING RETURNING *
    """), {"user": user_id}).mappings().one_or_none()
    if row:
        audit(db, row, user_id, "CREATED")
    return row or find(db, owner=user_id)


def summary(row):
    return {"id": row.id, "state": row.state, "version": row.version, "submittedAt": row.submitted_at}


def review_history(db, application_id):
    rows = db.execute(text("""
        SELECT decision,reason,created_at AS "createdAt" FROM wakeelnow.verification_decisions
        WHERE application_id=:id ORDER BY application_version
    """), {"id": application_id}).mappings().all()
    return [dict(decision) for decision in rows]


def detail(db, row):
    profile = db.execute(text("""
        SELECT full_name AS "fullName", contact_phone AS "contactPhone", city, jurisdiction,
            professional_designation AS designation, chamber_address AS "chamberAddress",
            chamber_phone AS "chamberPhone", whatsapp, practice_languages AS languages,
            consultation_modes AS "consultationModes", experience_years AS "experienceYears", experience_details AS "experienceDetails",
            practice_areas AS "practiceAreas", services_active AS "servicesActive"
        FROM wakeelnow.lawyer_profiles WHERE user_id=:owner
    """), {"owner": row.lawyer_id}).mappings().one()
    credential = db.execute(text("""
        SELECT council, enrollment_number AS "enrollmentNumber", enrollment_date AS "enrollmentDate", eligibility,
            high_court_date AS "highCourtDate", supreme_court_date AS "supremeCourtDate",
            bar_membership AS "barMembership", ntn
        FROM wakeelnow.professional_credentials WHERE application_id=:id
    """), {"id": row.id}).mappings().one_or_none()
    docs = db.execute(text("""
        SELECT id,kind,mime,byte_count AS size,state FROM wakeelnow.verification_documents
        WHERE application_id=:id AND state='READY' ORDER BY kind
    """), {"id": row.id}).mappings().all()
    return {**summary(row), "profile": dict(profile), "credential": dict(credential) if credential else None,
            "documents": [dict(doc) for doc in docs], "history": review_history(db, row.id)}


def change(db, row, state, reviewer):
    return db.execute(text("""
        UPDATE wakeelnow.verification_applications
        SET state=:state, reviewer_id=:reviewer, version=version+1, updated_at=now(),
            submitted_at=CASE WHEN :state='SUBMITTED' THEN now() ELSE submitted_at END
        WHERE id=:id RETURNING *
    """), dict(state=state, reviewer=reviewer, id=row.id)).mappings().one()


def update(db, row, data: ApplicationPatch):
    editable(row, data.version)
    values = data.model_dump(exclude_none=True)
    mapping = {
        "fullName": "full_name", "contactPhone": "contact_phone", "city": "city", "jurisdiction": "jurisdiction",
        "designation": "professional_designation", "chamberAddress": "chamber_address",
        "chamberPhone": "chamber_phone", "whatsapp": "whatsapp",
        "languages": "practice_languages", "consultationModes": "consultation_modes",
        "experienceYears": "experience_years", "experienceDetails": "experience_details", "practiceAreas": "practice_areas",
    }
    fields = [key for key in mapping if key in values]
    if not fields and data.credential is None:
        raise HTTPException(422, "APPLICATION_FIELDS_REQUIRED")
    if fields:
        assignments = ", ".join(f"{mapping[key]}=:{key}" for key in fields)
        db.execute(text(f"UPDATE wakeelnow.lawyer_profiles SET {assignments}, updated_at=now() WHERE user_id=:owner"),
                   {**{key: values[key] for key in fields}, "owner": row.lawyer_id})
    if data.credential:
        db.execute(text("""
            INSERT INTO wakeelnow.professional_credentials
                (application_id,council,enrollment_number,enrollment_date,eligibility,high_court_date,supreme_court_date,bar_membership,ntn)
            VALUES (:id,:council,:enrollmentNumber,:enrollmentDate,:eligibility,:highCourtDate,:supremeCourtDate,:barMembership,:ntn)
            ON CONFLICT (application_id) DO UPDATE SET council=EXCLUDED.council,
                enrollment_number=EXCLUDED.enrollment_number, enrollment_date=EXCLUDED.enrollment_date,
                eligibility=EXCLUDED.eligibility, high_court_date=EXCLUDED.high_court_date,
                supreme_court_date=EXCLUDED.supreme_court_date, bar_membership=EXCLUDED.bar_membership,
                ntn=EXCLUDED.ntn, updated_at=now()
        """), {"id": row.id, **data.credential.model_dump()})
    modified = change(db, row, row.state, row.reviewer_id)
    audit(db, modified, row.lawyer_id, "UPDATED")
    return modified


def submit(db, row, version, attested=False):
    if row.version != version:
        raise HTTPException(409, "APPLICATION_VERSION_CONFLICT")
    data = detail(db, row)
    profile = data["profile"]
    complete = bool(data["credential"]) and profile["experienceYears"] is not None and all(
        profile[key] for key in ("fullName","contactPhone","city","jurisdiction","experienceDetails","practiceAreas")
    )
    designation = profile["designation"]
    superior = designation in {"HIGH_COURT", "SUPREME_COURT"}
    credential = data["credential"] or {}
    dates = [credential.get(key) for key in ("enrollmentDate", "highCourtDate", "supremeCourtDate")]
    recorded_dates = [item for item in dates if item is not None]
    admission_complete = (not superior or dates[1] is not None) and (
        designation != "SUPREME_COURT" or dates[2] is not None
    ) and recorded_dates == sorted(recorded_dates)
    complete = complete and attested and admission_complete and all(
        profile[key] for key in ("designation", "chamberAddress", "chamberPhone", "whatsapp", "languages", "consultationModes")
    )
    check_submit(row.state, complete, {item["kind"] for item in data["documents"]}, superior)
    if data["credential"]["eligibility"] != "ACTIVE":
        raise HTTPException(422, "PROFESSIONAL_ELIGIBILITY_REQUIRED")
    db.execute(text("UPDATE wakeelnow.verification_applications SET attested_at=now() WHERE id=:id"), {"id": row.id})
    changed = change(db, row, "SUBMITTED", None)
    audit(db, changed, row.lawyer_id, "SUBMITTED")
    return changed


def claim(db, row, reviewer, version):
    if row.lawyer_id == reviewer:
        raise HTTPException(403, "REVIEW_NOT_AUTHORIZED")
    if row.state != "SUBMITTED" or row.version != version:
        raise HTTPException(409, "APPLICATION_VERSION_CONFLICT")
    changed = change(db, row, "UNDER_REVIEW", reviewer)
    audit(db, changed, reviewer, "CLAIMED")
    return changed


def decide(db, row, reviewer, data: Decision):
    check_review(row.state, row.lawyer_id, row.reviewer_id, reviewer)
    if row.version != data.version:
        raise HTTPException(409, "APPLICATION_VERSION_CONFLICT")
    if data.decision == "APPROVED":
        from app.modules.identity.service import read_identity
        read_identity(db, row.lawyer_id)
        db.execute(text("""
            INSERT INTO wakeelnow.user_roles (user_id,role,scope,granted_by)
            VALUES (:owner,'lawyer','global',:reviewer) ON CONFLICT DO NOTHING
        """), {"owner": row.lawyer_id, "reviewer": reviewer})
    else:
        db.execute(text("UPDATE wakeelnow.lawyer_profiles SET services_active=false WHERE user_id=:owner"),
                   {"owner": row.lawyer_id})
    changed = change(db, row, data.decision, reviewer)
    db.execute(text("""
        INSERT INTO wakeelnow.verification_decisions (application_id,reviewer_id,application_version,decision,reason)
        VALUES (:id,:reviewer,:version,:decision,:reason)
    """), dict(id=row.id, reviewer=reviewer, version=changed.version, decision=data.decision, reason=data.reason))
    audit(db, changed, reviewer, data.decision, data.reason)
    return changed


def start_upload(db, row, data: UploadIntent):
    if data.kind == "PROFESSIONAL_PORTRAIT" and (data.mime == "application/pdf" or data.size > 5 * 1024 * 1024):
        raise HTTPException(422, "INVALID_PORTRAIT")
    editable(row)
    previous = db.execute(text("""
        SELECT id,mime,byte_count FROM wakeelnow.verification_documents
        WHERE application_id=:id AND kind=:kind AND state='PENDING'
    """), {"id": row.id, "kind": data.kind}).mappings().one_or_none()
    if previous and previous.mime == data.mime and previous.byte_count == data.size:
        return previous.id
    if previous:
        db.execute(text("UPDATE wakeelnow.verification_documents SET state='REPLACED' WHERE id=:id"),
                   {"id": previous.id})
    doc_id = db.execute(text("""
        INSERT INTO wakeelnow.verification_documents (application_id,kind,mime,byte_count)
        VALUES (:id,:kind,:mime,:size) RETURNING id
    """), dict(id=row.id, kind=data.kind, mime=data.mime, size=data.size)).scalar_one()
    audit(db, row, row.lawyer_id, "UPLOAD_INTENT")
    return doc_id


def document(db, doc_id):
    found = db.execute(text("SELECT * FROM wakeelnow.verification_documents WHERE id=:id"),
                       {"id": doc_id}).mappings().one_or_none()
    if found is None:
        raise HTTPException(404, "DOCUMENT_NOT_FOUND")
    return found


def finish_upload(db, doc_id, owner, body, content_type, storage):
    doc = document(db, doc_id)
    row = owned(db, doc.application_id, owner)
    editable(row)
    doc = document(db, doc_id)
    if doc.mime != content_type or len(body) != doc.byte_count:
        raise HTTPException(422, "DOCUMENT_UPLOAD_MISMATCH")
    digest = sha256(body).hexdigest()
    if doc.state == "READY" and doc.sha256 == digest:
        return detail(db, row)
    if doc.state != "PENDING":
        raise HTTPException(409, "DOCUMENT_UPLOAD_NOT_PENDING")
    storage.upload_onboarding(f"{row.id}/{doc.id}", doc.mime, body)
    db.execute(text("""
        UPDATE wakeelnow.verification_documents SET state='REPLACED'
        WHERE application_id=:app AND kind=:kind AND state='READY'
    """), {"app": row.id, "kind": doc.kind})
    db.execute(text("""
        UPDATE wakeelnow.verification_documents
        SET state='READY',sha256=:digest,uploaded_at=now() WHERE id=:id
    """), {"id": doc.id, "digest": digest})
    changed = change(db, row, row.state, row.reviewer_id)
    audit(db, changed, owner, "DOCUMENT_UPLOADED")
    return detail(db, changed)


def read_document(db, doc_id, user, storage):
    doc = document(db, doc_id)
    row = find(db, app_id=doc.application_id, lock=True)
    doc = document(db, doc_id)
    staff = set(user.permissions.roles).intersection({"admin", "reviewer"})
    can_review = bool(staff) and row.reviewer_id == user.id and row.state == "UNDER_REVIEW"
    can_view_approved = "admin" in staff and row.state == "APPROVED"
    if doc.state != "READY" or (row.lawyer_id != user.id and not (can_review or can_view_approved)):
        raise HTTPException(404, "DOCUMENT_NOT_FOUND")
    data = storage.download(f"{row.id}/{doc.id}")
    if len(data) != doc.byte_count or sha256(data).hexdigest() != doc.sha256:
        raise HTTPException(503, "DOCUMENT_INTEGRITY_FAILURE")
    audit(db, row, user.id, "DOCUMENT_VIEWED")
    return doc, data
