from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy import text

from app.core.config import Settings
from app.modules.catalog.service import public_lawyers
from app.modules.emergency import router as emergency
from app.modules.emergency.types import Version as UrgentVersion
from app.modules.emergency.types import Progress
from app.modules.finance import router as finance
from app.modules.identity.service import bootstrap_profile, read_identity
from app.modules.non_emergency import booking_actions as actions, booking_service as planned
from app.modules.non_emergency.booking_types import Version
from app.modules.verification.service import create as create_application
from scripts.configure_demo_lawyer import configure
from test_demo_finance import demo_request
from test_planned_database import draft, submission
from test_urgent_database import activate, in_scope, search, target


def test_production_cannot_enable_demo_lawyers():
    params = {
        "supabase_url": "https://pbvqgevojdidkrwtzxec.supabase.co",
        "supabase_publishable_key": "sb_publishable_example",
        "database_url": "postgresql://postgres.pbvqgevojdidkrwtzxec@aws-1-ap-southeast-1.pooler.supabase.com/postgres",
        "demo_lawyers_enabled": True,
    }
    assert Settings(_env_file=None, app_environment="development", **params).allow_demo_lawyers
    assert not Settings(_env_file=None, app_environment="production", **params).allow_demo_lawyers
    params["database_url"] = "postgresql://postgres@127.0.0.1/postgres"
    assert not Settings(_env_file=None, app_environment="development", **params).allow_demo_lawyers


def test_demo_lawyer_engagements_and_revocation(scenario):
    db, ids, _ = scenario
    demo_id = uuid4()
    db.execute(text("INSERT INTO auth.users(id) VALUES (:id)"), {"id": demo_id})
    bootstrap_profile(db, demo_id)
    db.info["allow_demo_lawyers"] = True
    assert configure(db, demo_id, "enable", "Automated test", "Exercise the demo workflows")
    assert not configure(db, demo_id, "enable", "Automated test", "Ensure retries are idempotent")
    lawyer = read_identity(db, demo_id)
    client = read_identity(db, ids["client"])
    staff = read_identity(db, ids["reviewer"])
    assert lawyer.permissions.roles == ["lawyer"]
    assert "lawyer:demo" in lawyer.permissions.capabilities
    assert client.permissions.roles == ["client"]
    assert "lawyer" not in staff.permissions.roles
    with pytest.raises(HTTPException, match="DEMO_ACCOUNT_PROFESSIONAL_ONBOARDING_DISABLED"):
        create_application(db, demo_id)
    assert not db.scalar(text("SELECT EXISTS(SELECT 1 FROM wakeelnow.verification_applications WHERE lawyer_id=:id)"),
                         {"id": demo_id})
    item = public_lawyers(db, lawyer=demo_id, available=True)["items"][0]
    assert item["displayName"] == "DEMO / TEST ACCOUNT"
    service = item["services"][0]
    assert service["amountMinor"] == 500000
    window = db.execute(text("""
        SELECT id,starts_at FROM wakeelnow.planned_availability
        WHERE lawyer_id=:id AND mode='PHONE' ORDER BY starts_at LIMIT 1
    """), {"id": demo_id}).one()
    target_ids = {**ids, "lawyer": demo_id, "service": service["id"], "fee": service["feeVersionId"],
                  "window": window.id}

    booking = planned.create(db, client, draft(target_ids, window.starts_at), True)
    requested = actions.submit(db, booking, client, submission(booking))
    accepted = actions.accept(db, requested, lawyer, Version(version=requested.version))
    assert accepted.state == "PAYMENT_REQUIRED"
    config = demo_request()
    payment = finance.initiate("planned", booking.id, finance.Attempt(attemptId=uuid4()), config, client, db)
    finance.simulate(payment["id"], finance.Outcome(outcome="SUCCESS"), config, client, db)
    assert db.scalar(text("SELECT id FROM wakeelnow.cases WHERE booking_id=:id"), {"id": booking.id})

    intake = in_scope(db, target_ids)
    assert not search(db, intake, client)[0]
    activate(db, lawyer, "PHONE")
    candidates, intake = search(db, intake, client)
    assert candidates[0]["displayName"] == "DEMO / TEST ACCOUNT"
    pending = emergency.create_request(target(intake, target_ids), client, db, uuid4())
    assert emergency.decline(pending.id, UrgentVersion(version=pending.version), lawyer, db).state == "DECLINED"
    pending = emergency.create_request(target(intake, target_ids), client, db, uuid4())
    assert emergency.accept(pending.id, UrgentVersion(version=pending.version), lawyer, db).state == "ACTIVE"
    assert db.scalar(text("SELECT id FROM wakeelnow.cases WHERE urgent_id=:id"), {"id": pending.id})
    assert finance.initiate("urgent", pending.id, finance.Attempt(attemptId=uuid4()),
                            config, client, db)["state"] == "PENDING"
    active = emergency.read_request(pending.id, lawyer, db)
    emergency.progress(active.id, Progress(version=active.version, step="COMPLETED"), lawyer, db)
    case_id = db.scalar(text("SELECT id FROM wakeelnow.cases WHERE urgent_id=:id"), {"id": pending.id})
    finance.submit_review(case_id, finance.Review(rating=5, body="Disposable demo review"), client, db)
    assert finance.reviews(demo_id, db)["count"] == 1

    db.info["allow_demo_lawyers"] = False
    assert not read_identity(db, demo_id).permissions.roles
    assert not public_lawyers(db, lawyer=demo_id)["items"]
    assert finance.reviews(demo_id, db) == {"items": [], "count": 0, "average": None}
    db.info["allow_demo_lawyers"] = True
    assert configure(db, demo_id, "revoke", "Automated test", "Verify revocation")
    assert not public_lawyers(db, lawyer=demo_id)["items"]
    assert not read_identity(db, demo_id).permissions.roles
    assert db.execute(text("SELECT action FROM wakeelnow.demo_lawyer_audit ORDER BY id")).scalars().all() == [
        "ENABLED", "REVOKED",
    ]
