from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy import text
from test_identity_database import dev_engine
from app.modules.identity.schemas import Me, Permissions
from app.modules.identity.service import bootstrap_profile
from app.modules.identity.service import read_identity
from app.modules.verification import service
from app.modules.verification.router import activate
from app.modules.verification.schemas import ApplicationPatch, Credential, Decision, UploadIntent


class EvidenceDouble:
    def __init__(self):
        self.objects = {}

    def upload_onboarding(self, key, _mime, body):
        self.objects[key] = body

    def download(self, key):
        return self.objects[key]


@pytest.mark.parametrize("final", ["APPROVED", "REJECTED"])
def test_review_lifecycle_uses_database_and_rolled_back_state(scenario, final):
    db, ids, _ = scenario
    owner, reviewer = uuid4(), ids["reviewer"]
    db.execute(text("INSERT INTO auth.users(id) VALUES (:id)"), {"id": owner})
    bootstrap_profile(db, owner)
    bootstrap_profile(db, reviewer)

    app = service.create(db, owner)
    assert service.create(db, owner).id == app.id
    with pytest.raises(HTTPException, match="LAWYER_NOT_ELIGIBLE"):
        activate(read_identity(db, owner), db)
    with pytest.raises(HTTPException, match="APPLICATION_INCOMPLETE"):
        service.submit(db, app, app.version)

    app = service.update(db, app, ApplicationPatch(
        version=app.version, fullName="Example Counsel", contactPhone="+920001234567",
        city="Test City", jurisdiction="Test District", experienceYears=2,
        experienceDetails="Synthetic test data", practiceAreas=["Civil litigation"], designation="HIGH_COURT", chamberAddress="Test Chamber",
        chamberPhone="+92420001234", whatsapp="+923000001234", languages=["Urdu"], consultationModes=["VIDEO"],
        credential=Credential(council="Example Council", enrollmentNumber="TEST-0001",
                              enrollmentDate="2022-01-01", highCourtDate="2024-01-01", eligibility="ACTIVE"),
    ))
    assert service.detail(db, app)["profile"]["fullName"] == "Example Counsel"
    with pytest.raises(HTTPException, match="APPLICATION_VERSION_CONFLICT"):
        service.update(db, app, ApplicationPatch(version=1, city="Stale City"))
    with pytest.raises(HTTPException, match="APPLICATION_INCOMPLETE"):
        service.submit(db, app, app.version)

    files = EvidenceDouble()
    for kind in ("CNIC_FRONT", "CNIC_BACK", "BAR_ENROLLMENT", "PROFESSIONAL_PORTRAIT", "BAR_CARD", "SUPERIOR_COURT_SANAD"):
        if kind == "SUPERIOR_COURT_SANAD":
            with pytest.raises(HTTPException, match="APPLICATION_INCOMPLETE"):
                service.submit(db, app, app.version, attested=True)
        portrait = kind == "PROFESSIONAL_PORTRAIT"
        mime = "image/png" if portrait else "application/pdf"
        body = b"" if portrait else b"%PDF-1.7\nsynthetic fixture"
        doc_id = service.start_upload(db, app, UploadIntent(
            applicationId=app.id, kind=kind, mime=mime, size=len(body),
        ))
        service.finish_upload(db, doc_id, owner, body, mime, files)
        app = service.find(db, owner=owner)

    with pytest.raises(HTTPException, match="APPLICATION_INCOMPLETE"):
        service.submit(db, app, app.version)
    with pytest.raises(HTTPException, match="DOCUMENT_NOT_FOUND"):
        service.read_document(db, doc_id,
                              Me(id=reviewer, verified=True, permissions=Permissions(roles=["admin"])), files)
    app = service.submit(db, app, app.version, attested=True)
    assert app.state == "SUBMITTED"
    assert app.attested_at is not None
    with pytest.raises(HTTPException, match="REVIEW_NOT_AUTHORIZED"):
        service.claim(db, app, owner, app.version)
    app = service.claim(db, app, reviewer, app.version)
    assert service.read_document(db, doc_id,
                                 Me(id=reviewer, verified=True, permissions=Permissions(roles=["admin"])), files)[1] == body
    admin = Me(id=reviewer, verified=True, permissions=Permissions(roles=["admin"]))
    attachments = {doc["kind"]: doc for doc in service.detail(db, app)["documents"]}
    front, back = (attachments[kind]["id"] for kind in ("CNIC_FRONT", "CNIC_BACK"))
    assert front != back
    assert service.read_document(db, front, admin, files)[1] == service.read_document(db, back, admin, files)[1]
    portrait = attachments["PROFESSIONAL_PORTRAIT"]
    assert portrait["size"] == 0
    assert service.read_document(db, portrait["id"], admin, files)[1] == b""
    app = service.decide(db, app, reviewer, Decision(version=app.version, decision="CHANGES_REQUESTED", reason="Replace the empty portrait and attach the correct CNIC sides."))
    replaced = next(item["id"] for item in service.detail(db, app)["documents"] if item["kind"] == "BAR_CARD")
    replacement = b""
    doc_id = service.start_upload(db, app, UploadIntent(
        applicationId=app.id, kind="BAR_CARD", mime="application/pdf", size=len(replacement),
    ))
    service.finish_upload(db, doc_id, owner, replacement, "application/pdf", files)
    app = service.find(db, owner=owner)
    with pytest.raises(HTTPException, match="DOCUMENT_NOT_FOUND"):
        service.read_document(db, replaced, read_identity(db, owner), files)
    app = service.update(db, app, ApplicationPatch(version=app.version, jurisdiction="Updated district"))
    app = service.submit(db, app, app.version, attested=True)
    app = service.claim(db, app, reviewer, app.version)
    app = service.decide(db, app, reviewer, Decision(version=app.version, decision=final, reason="Synthetic final review."))
    assert app.state == final
    assert db.scalar(text("""
        SELECT EXISTS(SELECT 1 FROM wakeelnow.user_roles WHERE user_id=:owner AND role='lawyer' AND revoked_at IS NULL)
    """), {"owner": owner}) == (final == "APPROVED")
    assert [entry["decision"] for entry in service.detail(db, app)["history"]] == ["CHANGES_REQUESTED", final]
    assert not service.detail(db, app)["profile"]["servicesActive"]
    if final == "APPROVED":
        assert activate(read_identity(db, owner), db)["profile"]["servicesActive"]
        db.execute(text("UPDATE wakeelnow.user_profiles SET status='SUSPENDED' WHERE id=:owner"), {"owner": owner})
        with pytest.raises(HTTPException, match="ACCOUNT_RESTRICTED"):
            read_identity(db, owner)
    else:
        with pytest.raises(HTTPException, match="LAWYER_NOT_ELIGIBLE"):
            activate(read_identity(db, owner), db)


def test_verification_tables_are_private(dev_engine):
    with dev_engine.begin() as db:
        db.execute(text("SET TRANSACTION READ ONLY"))
        tables = db.execute(text("""
        SELECT c.relname,c.relrowsecurity,
          has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE'),
          has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE')
        FROM pg_class c JOIN pg_namespace n ON c.relnamespace=n.oid
        WHERE n.nspname='wakeelnow' AND c.relkind='r'
          AND (c.relname LIKE 'verification_%' OR c.relname IN ('lawyer_profiles','professional_credentials'))
        """)).all()
    assert len(tables) == 6
    assert all(rls and not anon and not auth for _, rls, anon, auth in tables)
