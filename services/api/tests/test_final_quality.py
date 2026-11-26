from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import text

from app.core.auth import Principal, require_principal
from app.core.config import Settings
from app.core.database import get_session
from app.main import create_app
from app.modules.identity.router import dashboard
from app.modules.identity.service import read_identity
from app.modules.non_emergency import booking_service
from test_planned_database import draft


def test_public_osrm_is_disabled_in_production():
    params = dict(_env_file=None, osrm_base_url="https://router.project-osrm.org")
    assert Settings(app_environment="development", **params).routing_base_url == params["osrm_base_url"]
    assert Settings(app_environment="production", **params).routing_base_url is None


def test_admin_operations_requires_session():
    with TestClient(create_app(Settings(_env_file=None))) as client:
        assert client.get("/api/v1/admin/operations").status_code == 401


def test_admin_operations_denies_client_and_redacts_records(scenario):
    db, ids, _ = scenario
    subject = ids["client"]
    app = create_app(Settings(_env_file=None))
    app.dependency_overrides[require_principal] = lambda: Principal(subject=subject)
    app.dependency_overrides[get_session] = lambda: db
    with TestClient(app) as client:
        assert client.get("/api/v1/admin/operations").status_code == 403
        subject = ids["reviewer"]
        db.execute(text("""
            INSERT INTO wakeelnow.user_roles(user_id,role,scope,grant_source)
            VALUES (:id,'admin','global','OPERATOR_BOOTSTRAP') ON CONFLICT DO NOTHING
        """), {"id": subject})
        response = client.get("/api/v1/admin/operations")
        assert response.status_code == 200
        assert response.headers["cache-control"] == "no-store"
        assert set(response.json()["planned"][0]) == {"id", "state", "starts_at"}


def test_dashboard_reads_only_owned_requests(scenario):
    db, ids, start = scenario
    client = read_identity(db, ids["client"])
    other = read_identity(db, ids["second"])
    before = dashboard(other, db)
    booking = booking_service.create(db, client, draft(ids, start), False)
    assert dashboard(client, db).planned == [{"id": str(booking.id), "state": "DRAFT"}]
    assert dashboard(other, db) == before


def test_client_profile_and_terms_alone_do_not_grant_portal_access(scenario):
    db, _, _ = scenario
    subject = uuid4()
    db.execute(text("INSERT INTO auth.users(id) VALUES (:id)"), {"id": subject})
    app = create_app(Settings(_env_file=None))
    app.dependency_overrides[require_principal] = lambda: Principal(subject=subject)
    app.dependency_overrides[get_session] = lambda: db
    with TestClient(app) as client:
        assert client.get("/api/v1/client/dashboard").status_code == 403
        profile = client.patch("/api/v1/me/profile", json={
            "displayName": "Test Client", "city": "Lahore", "language": "en",
        })
        assert profile.status_code == 200 and not profile.json()["profileComplete"]
        consent = client.post("/api/v1/me/consents", json={
            "purpose": "TERMS", "policyVersion": "v6-development-1", "granted": True,
        })
        assert consent.status_code == 200
        identity = client.get("/api/v1/me").json()
        assert not identity["profileComplete"] and identity["permissions"]["roles"] == []
        assert client.get("/api/v1/client/dashboard").status_code == 403
