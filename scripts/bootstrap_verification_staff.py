"""Run explicitly as the approved WakeelNow development database operator."""

import argparse
from pathlib import Path
import sys

from sqlalchemy import text

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "services" / "api"))
from app.core.config import Settings
from app.core.database import database_engine, postgres_url


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", required=True, choices=["pbvqgevojdidkrwtzxec"])
    parser.add_argument("--email", required=True)
    parser.add_argument("--role", required=True, choices=["admin", "reviewer"])
    parser.add_argument("--operator", required=True)
    parser.add_argument("--reason", required=True)
    args = parser.parse_args()
    if not args.operator.strip() or not args.reason.strip() or len(args.operator + args.reason) > 450:
        parser.error("Supply a named operator and concise authorization reason.")

    s = Settings()
    dsn = s.database_url.get_secret_value()
    url = postgres_url(dsn)
    if (s.supabase_url != f"https://{args.project}.supabase.co" or
            (url.host, url.port or 5432, url.database, url.username) !=
            ("aws-1-ap-southeast-1.pooler.supabase.com", 5432, "postgres", f"postgres.{args.project}")):
        raise SystemExit("Unexpected database target.")
    engine = database_engine(dsn, ca_file=s.database_ca_file, connect_timeout=5, statement_timeout_ms=5000)
    try:
        with engine.begin() as db:
            if db.scalar(text("SELECT version_num FROM public.wakeelnow_alembic_version")) != "0003_verification":
                raise SystemExit("Verification revision must be current.")
            user = db.scalar(text("""
                SELECT id FROM auth.users
                WHERE lower(email)=:email AND email_confirmed_at IS NOT NULL
            """), {"email": args.email.strip().lower()})
            if user is None:
                raise SystemExit("Email does not identify a verified user.")
            db.execute(text("LOCK TABLE wakeelnow.user_roles IN SHARE ROW EXCLUSIVE MODE"))
            prior = db.execute(text("""
                SELECT revoked_at FROM wakeelnow.user_roles WHERE user_id=:id AND role=:role AND scope='global'
            """), {"id": user, "role": args.role}).all()
            if any(row.revoked_at is None for row in prior):
                print("The reviewed grant already exists.")
                return
            if prior:
                raise SystemExit("This role was previously revoked. Use a new reviewed authorization process.")
            db.execute(text("INSERT INTO wakeelnow.user_profiles (id) VALUES (:id) ON CONFLICT DO NOTHING"), {"id": user})
            blocked = db.scalar(text("""
                SELECT status <> 'ACTIVE' OR EXISTS (
                    SELECT 1 FROM wakeelnow.account_restrictions
                    WHERE user_id=:id AND scope='ACCOUNT' AND revoked_at IS NULL
                    AND starts_at<=now() AND (ends_at IS NULL OR ends_at>now())
                ) FROM wakeelnow.user_profiles WHERE id=:id
            """), {"id": user})
            if blocked:
                raise SystemExit("This account is restricted.")
            db.execute(text("""
                INSERT INTO wakeelnow.user_roles (user_id,role,scope,grant_source)
                VALUES (:id,:role,'global','OPERATOR_BOOTSTRAP')
            """), {"id": user, "role": args.role})
            db.execute(text("""
                INSERT INTO wakeelnow.verification_audit (subject_id,event,reason)
                VALUES (:id,'STAFF_BOOTSTRAP',:reason)
            """), {"id": user, "reason": f"{args.role}; operator {args.operator}; {args.reason}"})
        print(f"Committed audited {args.role} bootstrap.")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
