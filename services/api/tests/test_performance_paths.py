import asyncio
from concurrent.futures import Future, ThreadPoolExecutor
from datetime import datetime, timezone
from threading import Event
from types import SimpleNamespace
from unittest.mock import Mock
from uuid import uuid4

import pytest
import httpx
from sqlalchemy.exc import NoResultFound

from app.core import auth
from app.core.config import Settings
from app.main import create_app
from app.modules.emergency import service as emergency
from app.modules.emergency import router as emergency_routes
from app.modules.finance import router as finance
from app.modules.identity import router as identity
from app.modules.verification import router as verification


def test_existing_identity_skips_profile_insert(monkeypatch):
    user = object()
    read = Mock(return_value=user)
    bootstrap = Mock()
    monkeypatch.setattr(identity, "read_identity", read)
    monkeypatch.setattr(identity, "bootstrap_profile", bootstrap)
    session = Mock()

    assert identity.current_user(SimpleNamespace(subject="existing"), session) is user
    read.assert_called_once_with(session, "existing")
    bootstrap.assert_not_called()


def test_missing_identity_still_bootstraps(monkeypatch):
    user = object()
    read = Mock(side_effect=[NoResultFound, user])
    bootstrap = Mock()
    monkeypatch.setattr(identity, "read_identity", read)
    monkeypatch.setattr(identity, "bootstrap_profile", bootstrap)
    session = Mock()

    assert identity.current_user(SimpleNamespace(subject="new"), session) is user
    bootstrap.assert_called_once_with(session, "new")
    session.commit.assert_called_once()


def test_verification_summary_skips_full_dossier(monkeypatch):
    row = SimpleNamespace(id="application")
    monkeypatch.setattr(verification.service, "find", Mock(return_value=row))
    monkeypatch.setattr(verification.service, "summary", Mock(return_value={"state": "APPROVED"}))
    history = Mock(return_value=[{"decision": "APPROVED"}])
    monkeypatch.setattr(verification.service, "review_history", history)
    full = Mock(return_value={"profile": {}, "documents": []})
    monkeypatch.setattr(verification.service, "detail", full)
    user, session = SimpleNamespace(id="lawyer"), object()

    assert verification.verification_status(user, session, summary_only=True) == {
        "state": "APPROVED", "history": [{"decision": "APPROVED"}],
    }
    history.assert_called_once_with(session, "application")
    full.assert_not_called()
    assert verification.verification_status(user, session) == {"profile": {}, "documents": []}
    full.assert_called_once_with(session, row)


@pytest.mark.parametrize(("view", "fields"), [
    ("payments", {"payments", "refunds", "ledger", "totals", "lawyers"}),
    ("reviews", {"reviews"}),
    ("disputes", {"disputes"}),
    ("accounts", {"accounts", "restrictions"}),
    ("audit", {"audit"}),
    (None, {"payments", "refunds", "ledger", "totals", "lawyers", "reviews", "disputes", "accounts", "restrictions", "audit"}),
])
def test_finance_queries_are_scoped_to_view(monkeypatch, view, fields):
    query = Mock(return_value=[{}])
    monkeypatch.setattr(finance, "query", query)

    assert set(finance.admin_overview(object(), object(), view=view)) == fields
    assert query.call_count == len(fields)


@pytest.mark.parametrize(("state", "viewer", "consented", "visible"), [
    ("PENDING_ACCEPTANCE", "client", True, True),
    ("PENDING_ACCEPTANCE", "lawyer", True, False),
    ("ACTIVE", "lawyer", True, True),
    ("ACTIVE", "lawyer", False, False),
])
def test_emergency_detail_uses_one_read_and_enforces_meeting_privacy(state, viewer, consented, visible):
    now = datetime.now(timezone.utc)
    row = SimpleNamespace(
        id=uuid4(), intake_id=uuid4(), client_id=uuid4(), lawyer_id=uuid4(), state=state,
        version=2, mode="ON_SITE", category="police-arrest", city="Lahore", district=None,
        situation="Fixture", expires_at=now, service_id=uuid4(), fee_version_id=uuid4(),
        service_name="Consultation", scope="Fixture scope", amount_minor=50000,
        currency="PKR", duration_minutes=30,
    )
    db = Mock()
    db.execute.return_value.mappings.return_value.one.return_value = SimpleNamespace(
        has_meeting=True, address="Fixture address", latitude=31.5, longitude=74.3,
        revoked_at=None if consented else now, lawyer_name="Fixture advocate", progress=None,
        history=[{"event": "CREATED", "occurredAt": now.isoformat()}],
    )

    result = emergency.detail(db, row, row.client_id if viewer == "client" else row.lawyer_id)

    assert (result.meeting is not None) == visible
    assert result.history[0].occurredAt == now
    assert result.quote.displayName == "Fixture advocate"
    db.execute.assert_called_once()
    db.scalar.assert_not_called()


def test_broadcast_reuses_match_snapshot_in_response(monkeypatch):
    intake = SimpleNamespace(
        id=uuid4(), version=1, broadcast_state="IDLE", offered_amount_minor=None, radius_km=5,
    )
    updated = SimpleNamespace(id=intake.id, version=2)
    lawyer_id = uuid4()
    matches = [{"lawyerId": lawyer_id}]
    monkeypatch.setattr(emergency, "intake", Mock(return_value=intake))
    monkeypatch.setattr(emergency, "reconcile_broadcast", lambda db, row: row)
    candidates = Mock(return_value=matches)
    notify = Mock()
    monkeypatch.setattr(emergency, "candidates", candidates)
    monkeypatch.setattr(emergency, "notify_users", notify)
    monkeypatch.setattr(emergency, "intake_view", lambda row: {"id": row.id})
    monkeypatch.setattr(emergency, "_offers_for_intake", lambda db, key: [])
    db = Mock()
    db.scalar.return_value = None
    db.execute.return_value.mappings.return_value.one.return_value = updated
    command = SimpleNamespace(intakeVersion=1, offeredAmountMinor=None, radiusKm=None)

    result = emergency.start_broadcast(db, SimpleNamespace(id=uuid4()), intake.id, command)

    assert result["candidates"] == matches
    candidates.assert_called_once_with(db, updated)
    notify.assert_called_once_with(db, [lawyer_id], intake.id, updated.version)


@pytest.mark.parametrize("fails", [False, True])
def test_auth_shares_only_concurrent_user_requests(monkeypatch, fails):
    started = Event()
    joined = Event()
    release = Event()

    class ObservableFuture(Future):
        def result(self, timeout=None):
            joined.set()
            return super().result(timeout)

    monkeypatch.setattr(auth, "Future", ObservableFuture)
    response = httpx.Response(200, json={"id": "fixture"})

    def fetch(*args, **kwargs):
        started.set()
        assert release.wait(3)
        if fails:
            raise httpx.ReadTimeout("fixture timeout")
        return response

    client = Mock()
    client.get.side_effect = fetch
    verifier = auth.SupabaseTokenVerifier("https://fixture.invalid", "fixture", client)
    with ThreadPoolExecutor(max_workers=2) as workers:
        first = workers.submit(verifier._fetch_user, "same-token")
        assert started.wait(3)
        second = workers.submit(verifier._fetch_user, "same-token")
        try:
            assert joined.wait(3)
        finally:
            release.set()
        for result in (first, second):
            if fails:
                with pytest.raises(httpx.ReadTimeout):
                    result.result(timeout=3)
            else:
                assert result.result(timeout=3) is response

    client.get.assert_called_once()
    client.get.side_effect = None
    client.get.return_value = response
    assert verifier._fetch_user("same-token") is response
    assert client.get.call_count == 2


@pytest.mark.parametrize("matches", [[], [{"lawyerId": "selected"}]])
def test_selected_lawyer_reuses_owned_intake_and_current_matching(monkeypatch, matches):
    owner, intake_id, lawyer_id, service_id = (uuid4() for _ in range(4))
    row = SimpleNamespace(id=intake_id, state="DRAFT")
    intake = Mock(return_value=row)
    candidates = Mock(return_value=matches)
    view = Mock(state="DRAFT")
    monkeypatch.setattr(emergency, "intake", intake)
    monkeypatch.setattr(emergency, "candidates", candidates)
    monkeypatch.setattr(emergency, "intake_view", Mock(return_value=view))
    db = Mock()

    result = emergency_routes.selected_lawyer(intake_id, lawyer_id, service_id, SimpleNamespace(id=owner), db)

    intake.assert_called_once_with(db, owner, intake_id, True)
    candidates.assert_called_once_with(db, row, lawyer_id, service_id)
    db.execute.assert_called_once()
    db.commit.assert_called_once()
    view.model_copy.assert_called_once_with(update={"state": "SEARCHING"})
    assert result["quote"] == (matches[0] if matches else None)


def test_selected_lawyer_requires_authentication():
    async def request():
        app = create_app(Settings(_env_file=None))
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://fixture") as client:
            response = await client.get(
                f"/api/v1/emergency/intakes/{uuid4()}/selected-lawyer",
                params={"lawyerId": uuid4(), "serviceId": uuid4()},
            )
        return response.status_code

    assert asyncio.run(request()) == 401
