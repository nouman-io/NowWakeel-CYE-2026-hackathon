from uuid import uuid4
from types import SimpleNamespace
import pytest
from fastapi import HTTPException
from sqlalchemy import text

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app
from app.modules.finance import router as finance
from app.modules.identity.service import read_identity
from app.modules.identity.router import current_user
from app.modules.non_emergency import booking_actions as actions, booking_service as planned
from app.modules.non_emergency.booking_types import Version
from app.modules.emergency import router as emergency
from app.modules.emergency.types import Version as UrgentVersion
from test_planned_database import draft, submission
from test_urgent_database import activate, in_scope, search, target


def test_demo_simulator_is_disabled_by_default():
    with TestClient(create_app(Settings(_env_file=None))) as client:
        response = client.post(f"/api/v1/demo-payments/{uuid4()}/simulate", json={"outcome":"SUCCESS"})
        assert response.status_code == 404


def test_demo_finance_requires_authentication():
    with TestClient(create_app(Settings(_env_file=None))) as client:
        assert client.get("/api/v1/demo-payments").status_code == 401


def test_commission_exact_and_half_up():
    assert finance.commission(500_000,500)==25_000
    assert finance.commission(9,500)==0 and finance.commission(10,500)==1
    assert finance.commission(19,500)==1


def demo_request():
    return SimpleNamespace(app=SimpleNamespace(state=SimpleNamespace(finance_settings=Settings(
        _env_file=None,app_environment="development",demo_payments_enabled=True))))


def test_planned_failure_retry_success_case_and_refund(scenario,monkeypatch):
    db,ids,start=scenario
    client=read_identity(db,ids["client"])
    lawyer=read_identity(db,ids["lawyer"])
    outsider=read_identity(db,ids["second"])
    staff=read_identity(db,ids["reviewer"])
    config=demo_request()
    draft_row=planned.create(db,client,draft(ids,start),True)
    with pytest.raises(HTTPException,match="DEMO_ENGAGEMENT_NOT_PAYABLE"):
        finance.initiate("planned",draft_row.id,finance.Attempt(attemptId=uuid4()),config,client,db)
    waiting=actions.accept(db,actions.submit(db,draft_row,client,submission(draft_row)),lawyer,Version(version=1))
    assert waiting.state=="PAYMENT_REQUIRED"
    attempt=finance.Attempt(attemptId=uuid4())
    first=finance.initiate("planned",waiting.id,attempt,config,client,db)
    assert first["amount_minor"]==waiting.amount_minor
    assert finance.initiate("planned",waiting.id,attempt,config,client,db)["id"]==first["id"]
    with pytest.raises(HTTPException,match="DEMO_PAYMENT_NOT_FOUND"):
        finance.simulate(first["id"],finance.Outcome(outcome="SUCCESS"),config,outsider,db)
    finance.simulate(first["id"],finance.Outcome(outcome="FAILED"),config,client,db)
    assert planned.booking(db,waiting.id,client.id).state=="PAYMENT_REQUIRED"
    assert not db.scalar(text("SELECT count(*) FROM wakeelnow.cases WHERE booking_id=:id"),{"id":waiting.id})
    second=finance.initiate("planned",waiting.id,finance.Attempt(attemptId=uuid4()),config,client,db)
    assert second["id"]!=first["id"]
    outcome=finance.Outcome(outcome="SUCCESS")
    assert finance.simulate(second["id"],outcome,config,client,db)["receipt"].startswith("DEMO-")
    assert finance.simulate(second["id"],outcome,config,client,db)["state"]=="SUCCESS"
    active=planned.booking(db,waiting.id,client.id)
    assert active.state=="ACTIVE" and active.payment_status=="VERIFIED"
    case=db.scalar(text("SELECT id FROM wakeelnow.cases WHERE booking_id=:id"),{"id":active.id})
    assert case is not None
    assert finance.earnings(lawyer,db)[0]["eligibility"]=="PENDING"
    with pytest.raises(HTTPException,match="DEMO_REFUND_INELIGIBLE"):
        finance.request_refund(second["id"],finance.Refund(attemptId=uuid4(),reason="Test",amountMinor=1),config,client,db)
    monkeypatch.setattr(planned,"now",lambda _db:active.ends_at)
    actions.complete(db,active,lawyer,None)
    assert finance.earnings(lawyer,db)[0]["eligibility"]=="ELIGIBLE"
    review=finance.Review(rating=5,body="A genuine local test of review persistence")
    review_id=finance.submit_review(case,review,client,db)["id"]
    with pytest.raises(HTTPException,match="REVIEW_ALREADY_EXISTS"):
        finance.submit_review(case,review,client,db)
    assert finance.reviews(lawyer.id,db)["count"]==1
    finance.moderate(review_id,finance.Decision(approve=False,reason="Local test"),staff,db)
    assert finance.reviews(lawyer.id,db)["count"]==0
    partial=finance.Refund(attemptId=uuid4(),reason="Partial service",amountMinor=17)
    with pytest.raises(HTTPException,match="DEMO_REFUND_INELIGIBLE"):
        finance.request_refund(second["id"],partial.model_copy(update={"amountMinor":second["amount_minor"]+1}),config,client,db)
    refund=finance.request_refund(second["id"],partial,config,client,db)
    assert finance.request_refund(second["id"],partial,config,client,db)["id"]==refund["id"]
    approval=finance.Decision(approve=True,reason="Verified demo adjustment")
    finance.decide_refund(refund["id"],approval,config,staff,db)
    finance.decide_refund(refund["id"],approval,config,staff,db)
    reversal=finance.earnings(lawyer,db)[0]
    assert reversal["platform_minor"]==-1 and reversal["lawyer_minor"]==-16
    assert not db.scalar(text("SELECT has_table_privilege('authenticated','wakeelnow.demo_ledger','SELECT')"))


def test_urgent_demo_never_accepts_request_and_cancelled_full_refund(scenario):
    db,ids,_=scenario
    client=read_identity(db,ids["client"])
    lawyer=read_identity(db,ids["lawyer"])
    staff=read_identity(db,ids["reviewer"])
    config=demo_request()
    activate(db,lawyer,"PHONE")
    _,row=search(db,in_scope(db,ids),client)
    pending=emergency.create_request(target(row,ids),client,db,uuid4())
    attempt=finance.Attempt(attemptId=uuid4())
    with pytest.raises(HTTPException,match="DEMO_ENGAGEMENT_NOT_PAYABLE"):
        finance.initiate("urgent",pending.id,attempt,config,client,db)
    active=emergency.accept(pending.id,UrgentVersion(version=pending.version),lawyer,db)
    pay=finance.initiate("urgent",active.id,attempt,config,client,db)
    finance.simulate(pay["id"],finance.Outcome(outcome="SUCCESS"),config,client,db)
    assert emergency.read_request(active.id,client,db).version==active.version
    emergency.cancel(active.id,UrgentVersion(version=active.version),client,db)
    refund=finance.request_refund(pay["id"],finance.Refund(attemptId=uuid4(),reason="Cancelled",amountMinor=pay["amount_minor"]),config,client,db)
    finance.decide_refund(refund["id"],finance.Decision(approve=True,reason="Cancelled"),config,staff,db)
    rows=finance.earnings(lawyer,db)
    assert sum(row["platform_minor"] for row in rows)==sum(row["lawyer_minor"] for row in rows)==0


def test_non_admin_cannot_open_admin_finance():
    from app.modules.identity.schemas import Me,Permissions

    app=create_app(Settings(_env_file=None))
    app.dependency_overrides[current_user]=lambda: Me(id=uuid4(),verified=True,profileComplete=True,
                                                       permissions=Permissions(roles=["client"]))
    with TestClient(app) as client:
        assert client.get("/api/v1/admin/demo-finance").status_code==403
