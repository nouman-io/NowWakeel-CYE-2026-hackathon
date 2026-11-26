from types import SimpleNamespace
from uuid import UUID

from fastapi.testclient import TestClient
from pydantic import ValidationError
import pytest

from app.core.config import Settings
from app.main import create_app
from app.modules.identity.schemas import ProfileInput
from app.modules.identity.service import bootstrap_profile, read_identity
from app.modules.identity.router import current_user, require_admin
from app.modules.identity.schemas import Me, Permissions


SUBJECT = UUID("ac93bf34-d78d-4a1d-aa72-e3ad76a3283e")


@pytest.mark.parametrize("path", ["/me", "/me/permissions", "/client/dashboard"])
def test_protected_endpoints_require_authentication(path):
    with TestClient(create_app(Settings(_env_file=None))) as client:
        assert client.get("/api/v1" + path).status_code == 401


@pytest.mark.parametrize("field", ["role", "roles", "userId", "id", "status"])
def test_profile_rejects_untrusted_identity_fields(field):
    with pytest.raises(ValidationError):
        ProfileInput.model_validate({field: "admin"})


def test_wrong_role_cannot_access_client_dashboard():
    app = create_app(Settings(_env_file=None))
    app.dependency_overrides[current_user] = lambda: Me(
        id=SUBJECT, verified=True, permissions=Permissions(roles=["reviewer"])
    )
    with TestClient(app) as client:
        assert client.get("/api/v1/client/dashboard").status_code == 403


def test_admin_check_does_not_accept_client_role():
    from fastapi import HTTPException

    with pytest.raises(HTTPException) as failure:
        require_admin(Me(id=SUBJECT, verified=True, permissions=Permissions(roles=["client"])))
    assert failure.value.status_code == 403


def test_bootstrap_is_idempotent_at_database_boundary():
    statements = []

    class DatabaseSession:
        def execute(self, statement, values):
            statements.append((str(statement), values))

    bootstrap_profile(DatabaseSession(), SUBJECT)
    statement, values = statements[0]
    assert "ON CONFLICT (id) DO NOTHING" in statement
    assert values == {"subject": SUBJECT}


def test_account_restriction_is_checked_before_exposing_profile():
    from fastapi import HTTPException

    class DatabaseSession:
        info = {}

        def execute(self, _statement, values):
            assert values["subject"] == SUBJECT
            return SimpleNamespace(one=lambda: SimpleNamespace(restricted=True))

    with pytest.raises(HTTPException) as failure:
        read_identity(DatabaseSession(), SUBJECT)
    assert failure.value.status_code == 403
    assert failure.value.detail == "ACCOUNT_RESTRICTED"


def test_booking_restriction_preserves_dashboard_and_denies_intake_capability():
    class DatabaseSession:
        info = {}

        def execute(self, _statement, _values):
            row = SimpleNamespace(
                id=SUBJECT, display_name="Sample Client", city="Lahore", language="en",
                roles=["client"], restricted=False, bookings_restricted=True, accepted_terms=True, client_verification="APPROVED",
                lawyer_application=False, demo_lawyer=False,
                mobile_number=None, district=None, province=None, street_address=None,
                postal_code=None, cnic_last4=None,
            )
            return SimpleNamespace(one=lambda: row)

    identity = read_identity(DatabaseSession(), SUBJECT)
    assert identity.profileComplete
    assert identity.permissions.bookingsRestricted
    assert "client:dashboard" in identity.permissions.capabilities
    assert "client:intake" not in identity.permissions.capabilities
