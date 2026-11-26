from uuid import UUID
from unittest.mock import Mock

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.modules.verification.rules import check_upload, check_submit, check_review
from app.modules.verification.schemas import ApplicationPatch
from app.core.config import Settings
from app.core.database import get_session
from app.main import create_app
from app.modules.identity.router import current_user
from app.modules.identity.schemas import Me, Permissions
from app.modules.verification import service

OWNER = UUID("11111111-1111-4111-8111-111111111111")
REVIEWER = UUID("22222222-2222-4222-8222-222222222222")


def test_updates_cannot_supply_status_or_owner():
    for name in ("status", "ownerId", "reviewerId"):
        with pytest.raises(ValidationError):
            ApplicationPatch.model_validate({"version": 1, name: "approved"})


@pytest.mark.parametrize("status", ["DRAFT", "CHANGES_REQUESTED"])
def test_ready_application_can_submit_or_resubmit(status):
    check_submit(status, True, {"CNIC_FRONT", "CNIC_BACK", "BAR_ENROLLMENT", "BAR_CARD", "PROFESSIONAL_PORTRAIT"})


@pytest.mark.parametrize("complete,documents", [(False, {"CNIC_FRONT", "CNIC_BACK", "BAR_ENROLLMENT", "BAR_CARD", "PROFESSIONAL_PORTRAIT"}), (True, {"IDENTITY"})])
def test_submission_requires_details_and_both_documents(complete, documents):
    with pytest.raises(HTTPException) as error:
        check_submit("DRAFT", complete, documents)
    assert error.value.status_code == 422


@pytest.mark.parametrize("current,owner,assigned,expected", [
    ("UNDER_REVIEW", OWNER, REVIEWER, None),
    ("UNDER_REVIEW", REVIEWER, REVIEWER, 403),
    ("UNDER_REVIEW", OWNER, OWNER, 403),
    ("REJECTED", OWNER, REVIEWER, 409),
])
def test_only_assigned_independent_reviewer_can_decide(current, owner, assigned, expected):
    if expected is None:
        check_review(current, owner, assigned, REVIEWER)
    else:
        with pytest.raises(HTTPException) as error:
            check_review(current, owner, assigned, REVIEWER)
        assert error.value.status_code == expected


def test_upload_matches_declared_bytes_and_magic():
    body = b"%PDF-1.7\nexample"
    check_upload(body, "application/pdf", len(body))
    for media, size in [("image/png", len(body)), ("application/pdf", 1)]:
        with pytest.raises(HTTPException):
            check_upload(body, media, size)


def test_guest_and_client_cannot_access_review_queue():
    app = create_app(Settings(_env_file=None))
    with TestClient(app) as client:
        assert client.get("/api/v1/admin/verifications").status_code == 401
        app.dependency_overrides[current_user] = lambda: Me(
            id=OWNER, verified=True, profileComplete=True, permissions=Permissions(roles=["client"]),
        )
        assert client.get("/api/v1/admin/verifications").status_code == 403


@pytest.fixture
def verification_client(monkeypatch):
    app = create_app(Settings(_env_file=None))
    app.dependency_overrides[current_user] = lambda: Me(
        id=OWNER, verified=True, profileComplete=True, permissions=Permissions(roles=["lawyer"]),
    )
    db = Mock()
    app.dependency_overrides[get_session] = lambda: db
    with TestClient(app) as client:
        monkeypatch.setattr(app.state, "evidence_storage", Mock(scanner=None))
        yield client


@pytest.mark.parametrize(("size", "status"), [(-1, 422), (0, 200), (20_971_519, 200), (20_971_520, 200), (20_971_521, 413)])
def test_upload_intent_size_boundary(verification_client, monkeypatch, size, status):
    start = Mock(return_value=OWNER)
    monkeypatch.setattr(service, "owned", Mock())
    monkeypatch.setattr(service, "editable", Mock())
    monkeypatch.setattr(service, "start_upload", start)
    response = verification_client.post("/api/v1/lawyer/documents/upload-intent", json={
        "applicationId": str(OWNER), "kind": "IDENTITY", "mime": "application/pdf", "size": size,
    })
    assert response.status_code == status
    if status == 200:
        assert start.call_args.args[2].size == size
    else:
        start.assert_not_called()
    if status == 413:
        assert response.json()["code"] == "DOCUMENT_TOO_LARGE"
        assert "20,971,520 bytes" in response.json()["title"]


@pytest.mark.parametrize(("size", "status"), [(0, 200), (20_971_520, 200), (20_971_521, 413)])
def test_streamed_upload_size_boundary(verification_client, monkeypatch, size, status):
    finish = Mock(return_value={"saved": True})
    monkeypatch.setattr(service, "finish_upload", finish)
    chunks = iter((b"A" * min(size, 20_971_519), b"B" * (size - 20_971_519)))
    response = verification_client.put(
        f"/api/v1/lawyer/documents/{OWNER}/content", content=chunks,
        headers={"Content-Type": "application/pdf"},
    )
    assert response.status_code == status
    if status == 200:
        assert len(finish.call_args.args[3]) == size
    else:
        finish.assert_not_called()
        assert response.json()["code"] == "DOCUMENT_TOO_LARGE"
        assert "20,971,520 bytes" in response.json()["title"]
