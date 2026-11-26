from importlib.util import module_from_spec, spec_from_file_location
import os
from pathlib import Path
from datetime import timedelta
from uuid import uuid4

import pytest
from alembic.migration import MigrationContext
from alembic.operations import Operations
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

from app.modules.identity.service import read_identity
from app.modules.non_emergency import booking_actions as actions, booking_service as store
from test_planned_database import draft, submission


@pytest.fixture(scope="session")
def sandbox():
    raw = os.getenv("WAKEELNOW_BOOKING_TEST_DSN")
    if not raw:
        pytest.skip("Requires a disposable loopback PostgreSQL test database")
    url = make_url(raw)
    assert url.host == "127.0.0.1" and url.database == "wakeelnow_booking_test"
    engine = create_engine(url, hide_parameters=True)
    revisions = [
        "0001_baseline", "0002_identity", "0003_verification", "0004_catalog",
        "0005_planned_booking", "0006_urgent", "0007_verification_size",
        "0008_verification_size", "0009_urgent_realtime", "0010_urgent_positions", "0011_live_gps",
        "0012_urgent_calls", "0013_cases", "0014_demo_finance", "0015_demo_lawyer",
        "0016_client_profile_details",
        "0017_lawyer_dossier",
        "0018_client_verification",
        "0019_manual_onboarding",
        "0020_urgent_indrive_dispatch",
    ]
    with engine.begin() as db:
        assert db.scalar(text("SELECT current_database()")) == "wakeelnow_booking_test"
        assert db.scalar(text("SELECT to_regnamespace('wakeelnow')")) is None, "Use an empty disposable test database"
        db.execute(text("CREATE ROLE anon"))
        db.execute(text("CREATE ROLE authenticated"))
        db.execute(text("CREATE SCHEMA auth"))
        db.execute(text("CREATE TABLE auth.users(id uuid PRIMARY KEY)"))
        db.execute(text("""
            CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql
            AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$
        """))
        db.execute(text("CREATE TABLE public.wakeelnow_alembic_version(version_num varchar(32) PRIMARY KEY)"))
        context = MigrationContext.configure(db)
        with Operations.context(context):
            for revision in revisions:
                path = Path(__file__).resolve().parents[1] / "alembic" / "versions" / f"{revision}.py"
                spec = spec_from_file_location(revision, path)
                migration = module_from_spec(spec)
                spec.loader.exec_module(migration)
                migration.upgrade()
        ids = {name: uuid4() for name in ("client","second","lawyer","other","reviewer","intake",
                                         "second_intake","race_intake","application","service","fee","window")}
        for name in ("client","second","lawyer","other","reviewer"):
            db.execute(text("INSERT INTO auth.users(id) VALUES (:id)"), {"id":ids[name]})
            db.execute(text("INSERT INTO wakeelnow.user_profiles(id,display_name) VALUES (:id,:name)"),
                       {"id":ids[name],"name":name})
        for name, intake in (("client","intake"),("second","second_intake")):
            db.execute(text("INSERT INTO wakeelnow.client_profiles(user_id,city,language) VALUES (:id,'Lahore','en')"), {"id":ids[name]})
            db.execute(text("INSERT INTO wakeelnow.user_roles(user_id,role) VALUES (:id,'client')"), {"id":ids[name]})
            db.execute(text("""
                INSERT INTO wakeelnow.client_verifications
                    (user_id,state,legal_name,front_key,front_mime,back_key,back_mime)
                VALUES (:id,'APPROVED',:name,'test-front','image/png','test-back','image/png')
            """), {"id":ids[name],"name":name})

            db.execute(text("""
                INSERT INTO wakeelnow.user_consents(user_id,purpose,policy_version,granted)
                VALUES (:id,'TERMS','v6-development-1',true)
            """), {"id":ids[name]})
            db.execute(text("""
                INSERT INTO wakeelnow.legal_intakes(id,client_id,area_id,summary,confirmed)
                VALUES (:intake,:client,38,'Synthetic confirmed brief',true)
            """), {"intake":ids[intake],"client":ids[name]})
        db.execute(text("""
            INSERT INTO wakeelnow.lawyer_profiles(user_id,full_name,city,jurisdiction,practice_areas,services_active)
            VALUES (:lawyer,'Local approved fixture','Lahore','Lahore',ARRAY['Family Law'],true),
                   (:other,'Local unapproved fixture','Lahore','Lahore',ARRAY['Family Law'],false)
        """), ids)
        db.execute(text("""
            INSERT INTO wakeelnow.verification_applications(id,lawyer_id,reviewer_id,state)
            VALUES (:application,:lawyer,:reviewer,'APPROVED')
        """), ids)
        db.execute(text("""
            INSERT INTO wakeelnow.professional_credentials(application_id,council,enrollment_number,enrollment_date,eligibility)
            VALUES (:application,'Local test council','LOCAL-1','2022-01-01','ACTIVE')
        """), ids)
        db.execute(text("""
            INSERT INTO wakeelnow.user_roles(user_id,role,scope,granted_by)
            VALUES (:lawyer,'lawyer','global',:reviewer)
        """), ids)
        db.execute(text("""
            INSERT INTO wakeelnow.service_offerings(id,lawyer_id,area_id,name,coverage,modes,duration_minutes,published)
            VALUES (:service,:lawyer,38,'Local consultation',ARRAY['Lahore'],ARRAY['PHONE'],30,true)
        """), ids)
        db.execute(text("""
            INSERT INTO wakeelnow.service_fee_versions(id,offering_id,revision,scope,amount_minor)
            VALUES (:fee,:service,1,'Local scope',85000)
        """), ids)
        start = store.now(db).replace(second=0,microsecond=0)+timedelta(days=2)
        db.execute(text("""
            INSERT INTO wakeelnow.planned_availability(id,lawyer_id,mode,starts_at,ends_at)
            VALUES (:window,:lawyer,'PHONE',:start,:end)
        """), {**ids,"start":start,"end":start+timedelta(hours=3)})
        db.execute(text("""
            INSERT INTO wakeelnow.legal_intakes(id,client_id,area_id,summary,confirmed)
            VALUES (:race_intake,:second,38,'Isolated accept/cancel fixture',true)
        """), ids)
        second = read_identity(db,ids["second"])
        race = store.create(db,second,draft(ids,start+timedelta(hours=2),"second",intakeId=ids["race_intake"]),False)
        race = actions.submit(db,race,second,submission(race))
        ids["race_request"] = race.id
    try:
        yield engine, ids, start
    finally:
        engine.dispose()


@pytest.fixture
def scenario(sandbox):
    engine,ids,start = sandbox
    with engine.connect() as connection, connection.begin() as transaction:
        with Session(bind=connection,join_transaction_mode="rollback_only") as db:
            yield db,ids,start
        transaction.rollback()
