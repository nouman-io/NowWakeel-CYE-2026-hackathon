"""Seed the fixed sample accounts in the designated development project."""

import argparse
from getpass import getpass
import json
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from uuid import UUID

from configure_demo_lawyer import Settings, bootstrap_profile, configure, database_engine
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.modules.identity.service import TERMS_VERSION, finish_profile, read_identity


ACCOUNTS = {
    "client": "sampleemailclient@wn.com",
    "lawyer": "sampleemaillawyer@wn.com",
}
CLIENT_NAME = "Sample QA Client"
REASON = "Seed fixed development QA accounts"


def auth_account(db, origin, key, role, password):
    email = ACCOUNTS[role]
    existing = db.execute(text("""
        SELECT id, raw_app_meta_data->>'wakeelnow_sample_role' AS sample_role,
               email_confirmed_at IS NOT NULL AND deleted_at IS NULL
                   AND (banned_until IS NULL OR banned_until <= now()) AS active
        FROM auth.users WHERE lower(email)=:email
    """), {"email": email}).one_or_none()
    if existing:
        if existing.sample_role != role or not existing.active:
            raise SystemExit(f"Refusing to reuse existing account {email}.")
        return existing.id
    request = Request(
        f"{origin}/auth/v1/admin/users",
        data=json.dumps({
            "email": email,
            "password": password,
            "email_confirm": True,
            "app_metadata": {"wakeelnow_sample_role": role},
        }).encode(),
        headers={"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urlopen(request, timeout=15) as response:
            return UUID(json.load(response)["id"])
    except HTTPError as error:
        raise SystemExit(f"Supabase Auth could not create {email} (HTTP {error.code}).") from None


def approve_sample_client(db, user_id):
    params = {"id": user_id, "name": CLIENT_NAME, "reason": REASON, "version": TERMS_VERSION}
    db.execute(text("""
        UPDATE wakeelnow.user_profiles SET display_name=:name WHERE id=:id AND display_name IS NULL
    """), params)
    db.execute(text("""
        INSERT INTO wakeelnow.client_profiles (user_id,city,language)
        VALUES (:id,'Lahore','en') ON CONFLICT DO NOTHING
    """), params)
    db.execute(text("""
        INSERT INTO wakeelnow.user_consents (user_id,purpose,policy_version,granted)
        VALUES (:id,'TERMS',:version,true) ON CONFLICT DO NOTHING
    """), params)
    db.execute(text("""
        INSERT INTO wakeelnow.client_verifications
            (user_id,state,legal_name,front_key,front_mime,back_key,back_mime,reviewed_at,reason)
        VALUES (:id,'APPROVED',:name,'sample-fixture/no-front','image/png',
                'sample-fixture/no-back','image/png',now(),:reason)
        ON CONFLICT DO NOTHING
    """), params)
    if not finish_profile(db, user_id).profileComplete:
        raise SystemExit("Sample client failed the dashboard access check.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--operator", required=True)
    args = parser.parse_args()
    operator = args.operator.strip()
    if not 1 <= len(operator) <= 400:
        parser.error("Supply the development operator's name.")
    settings = Settings()
    if not settings.allow_demo_lawyers:
        raise SystemExit("The sample seed requires the designated development project with demo lawyers enabled.")
    key = getpass("Development Supabase service-role key: ").strip()
    password = getpass("Sample accounts password: ")
    if not key or not 8 <= len(password.encode()) <= 72:
        parser.error("Provide the service-role key and a password of 8 to 72 bytes.")
    engine = database_engine(settings.database_url.get_secret_value(), ca_file=settings.database_ca_file,
                             connect_timeout=5, statement_timeout_ms=5000)
    try:
        with Session(engine, info={"allow_demo_lawyers": True}) as db, db.begin():
            revision = db.scalar(text("SELECT version_num FROM public.wakeelnow_alembic_version"))
            if revision != "0022_urgent_radius_range":
                raise SystemExit("Apply the current development database migrations before seeding.")
            db.execute(text("SELECT pg_advisory_xact_lock(178642013)"))
            for role in ACCOUNTS:
                user_id = auth_account(db, settings.supabase_url, key, role, password)
                bootstrap_profile(db, user_id)
                db.execute(text("SELECT id FROM wakeelnow.user_profiles WHERE id=:id FOR UPDATE"),
                           {"id": user_id})
                if role == "client":
                    approve_sample_client(db, user_id)
                else:
                    configure(db, user_id, "enable", operator, REASON)
                    if "lawyer:demo" not in read_identity(db, user_id).permissions.capabilities:
                        raise SystemExit("Sample lawyer failed the demo access check.")
        print("Sample client and demo lawyer are ready in development.")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
