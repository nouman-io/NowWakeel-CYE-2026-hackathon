"""Enable or revoke the designated WakeelNow development demo lawyer."""

import argparse
import os
from pathlib import Path
import sys

from sqlalchemy import text

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "services" / "api"))
from app.core.config import Settings
from app.core.database import database_engine
from app.modules.catalog.schemas import Offering
from app.modules.catalog.service import approved_owner, save_offering
from app.modules.identity.service import bootstrap_profile, read_identity
from sqlalchemy.orm import Session

LABEL = "DEMO / TEST ACCOUNT"


def configure(db, user_id, action, operator, reason):
    prior = db.execute(text("""
        SELECT revoked_at FROM wakeelnow.demo_lawyers WHERE user_id=:id
    """), {"id": user_id}).one_or_none()
    if (action == "enable" and prior and prior.revoked_at is None) or (
        action == "revoke" and (not prior or prior.revoked_at is not None)
    ):
        return False
    if action == "enable":
        if db.scalar(text("""
            SELECT EXISTS(SELECT 1 FROM wakeelnow.verification_applications WHERE lawyer_id=:id)
                OR EXISTS(SELECT 1 FROM wakeelnow.user_roles WHERE user_id=:id AND revoked_at IS NULL)
                OR EXISTS(SELECT 1 FROM wakeelnow.lawyer_profiles WHERE user_id=:id AND NOT :existing)
        """), {"id": user_id, "existing": prior is not None}):
            raise SystemExit("The account has existing roles or professional onboarding.")
        db.execute(text("""
            INSERT INTO wakeelnow.lawyer_profiles (user_id,full_name,city,jurisdiction,practice_areas)
            VALUES (:id,:label,'Lahore','Lahore',ARRAY['Family Law']) ON CONFLICT DO NOTHING
        """), {"id": user_id, "label": LABEL})
        db.execute(text("""
            INSERT INTO wakeelnow.demo_lawyers (user_id) VALUES (:id)
            ON CONFLICT (user_id) DO UPDATE SET granted_at=clock_timestamp(),revoked_at=NULL
        """), {"id": user_id})
        owner = approved_owner(db, read_identity(db, user_id))
        if not prior:
            save_offering(db, owner, Offering(
                name=f"{LABEL} · Family law consultation", areaSlug="family-law",
                scope="Synthetic consultation for development acceptance testing only.",
                coverage=["Lahore"], modes=["PHONE", "VIDEO", "ON_SITE"],
                durationMinutes=30, amountMinor=500000, published=True,
            ))
            db.execute(text("""
                INSERT INTO wakeelnow.planned_availability (lawyer_id,mode,starts_at,ends_at)
                SELECT :id, mode, (local_start+offset_hours) AT TIME ZONE 'Asia/Karachi',
                    (local_start+offset_hours+interval '2 hours') AT TIME ZONE 'Asia/Karachi'
                FROM generate_series(
                    date_trunc('day',now() AT TIME ZONE 'Asia/Karachi')+interval '1 day 10 hours',
                    date_trunc('day',now() AT TIME ZONE 'Asia/Karachi')+interval '30 days 10 hours',
                    interval '1 day'
                ) AS starts(local_start)
                CROSS JOIN (VALUES ('PHONE',interval '0 hours'), ('VIDEO',interval '2 hours'),
                    ('ON_SITE',interval '4 hours')) AS modes(mode,offset_hours)
            """), {"id": user_id})
        db.execute(text("""
            INSERT INTO wakeelnow.urgent_preferences(lawyer_id,categories,modes,accepting)
            VALUES (:id,ARRAY['family-safety-protection'],ARRAY['PHONE','VIDEO','ON_SITE'],true)
            ON CONFLICT (lawyer_id) DO UPDATE SET accepting=true,updated_at=clock_timestamp()
        """), {"id": user_id})
    else:
        db.execute(text("UPDATE wakeelnow.demo_lawyers SET revoked_at=clock_timestamp() WHERE user_id=:id"),
                   {"id": user_id})
        db.execute(text("UPDATE wakeelnow.urgent_preferences SET accepting=false WHERE lawyer_id=:id"),
                   {"id": user_id})
        db.execute(text("DELETE FROM wakeelnow.urgent_presence WHERE lawyer_id=:id"), {"id": user_id})
    db.execute(text("""
        INSERT INTO wakeelnow.demo_lawyer_audit(user_id,action,operator,reason)
        VALUES (:id,:action,:operator,:reason)
    """), {"id": user_id, "action": "ENABLED" if action == "enable" else "REVOKED",
            "operator": operator, "reason": reason})
    return True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["enable", "revoke"])
    parser.add_argument("--email", default=os.environ.get("DEMO_LAWYER_EMAIL", ""))
    parser.add_argument("--operator", required=True)
    parser.add_argument("--reason", required=True)
    args = parser.parse_args()
    email = args.email.strip().lower()
    if not email:
        parser.error("Supply --email or set DEMO_LAWYER_EMAIL.")
    if any(not 1 <= len(value.strip()) <= 400 for value in (args.operator, args.reason)):
        parser.error("Operator and reason must contain 1–400 characters.")
    settings = Settings()
    if not settings.allow_demo_lawyers:
        raise SystemExit("Demo lawyer operations require the pinned development project and enabled setting.")
    engine = database_engine(settings.database_url.get_secret_value(), ca_file=settings.database_ca_file,
                             connect_timeout=5, statement_timeout_ms=5000)
    try:
        with Session(engine, info={"allow_demo_lawyers": True}) as db, db.begin():
            revision = db.scalar(text("SELECT version_num FROM public.wakeelnow_alembic_version"))
            if revision != "0019_manual_onboarding":
                raise SystemExit("Unexpected Alembic revision.")
            user_id = db.scalar(text("""
                SELECT id FROM auth.users WHERE lower(email)=:email AND email_confirmed_at IS NOT NULL
                    AND deleted_at IS NULL AND (banned_until IS NULL OR banned_until<=now())
                FOR UPDATE
            """), {"email": email})
            if user_id is None:
                raise SystemExit("The designated, confirmed Auth account is unavailable.")
            bootstrap_profile(db, user_id)
            db.execute(text("SELECT id FROM wakeelnow.user_profiles WHERE id=:id FOR UPDATE"), {"id": user_id})
            changed = configure(db, user_id, args.action, args.operator.strip(), args.reason.strip())
        print("Committed audited demo lawyer change." if changed else "Demo lawyer already in requested state.")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
