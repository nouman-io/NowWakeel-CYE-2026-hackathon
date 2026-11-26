import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from app.core.config import Settings
from app.main import create_app
from app.modules.catalog.schemas import Offering, Window
from app.modules.catalog.taxonomy import AREAS

def test_blueprint_contains_exactly_38_unique_areas():
    assert len(AREAS) == len({area[0] for area in AREAS}) == 38
    assert "all-practice-areas" not in {area[0] for area in AREAS}

def test_invalid_fee_and_browser_owner_are_rejected():
    with pytest.raises(ValidationError):
        Offering(name="Consultation",scope="Legal consultation",areaSlug="family-law",
                 coverage=["Lahore"],modes=["PHONE"],durationMinutes=30,amountMinor=-1,lawyerId="fake")

def test_schedule_rejects_inverted_range():
    with pytest.raises(ValidationError):
        Window(mode="PHONE", startsAt="2027-01-01T13:00:00+05:00",endsAt="2027-01-01T12:00:00+05:00")


def test_catalog_mutations_and_planned_search_require_identity():
    with TestClient(create_app(Settings(_env_file=None))) as client:
        assert client.get("/api/v1/lawyer/services").status_code == 401
        assert client.get("/api/v1/non-emergency/availability").status_code == 401
        assert client.get("/api/v1/search/lawyers?intakeId=11111111-1111-4111-8111-111111111111").status_code == 401
