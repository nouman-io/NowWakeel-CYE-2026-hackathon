import os

import pytest
from sqlalchemy import text
from sqlalchemy.exc import ProgrammingError

from app.core.config import Settings
from app.core.database import database_engine, postgres_url


@pytest.fixture
def dev_engine():
    if os.getenv("WAKEELNOW_TEST_DEV_RLS") != "1":
        pytest.skip("Requires the approved Supabase development database")
    settings = Settings()
    raw = settings.database_url.get_secret_value()
    target = postgres_url(raw)
    assert (target.host, target.port or 5432, target.database, target.username) == (
        "aws-1-ap-southeast-1.pooler.supabase.com", 5432, "postgres", "postgres.pbvqgevojdidkrwtzxec",
    )
    engine = database_engine(raw, ca_file=settings.database_ca_file, connect_timeout=5, statement_timeout_ms=5000)
    try:
        yield engine
    finally:
        engine.dispose()


TABLES = {"user_profiles", "client_profiles", "user_roles", "user_consents", "account_restrictions"}


def test_development_revision_and_application_schema_isolation(dev_engine):
    with dev_engine.begin() as db:
        db.execute(text("SET TRANSACTION READ ONLY"))
        assert db.scalar(text("SELECT version_num FROM public.wakeelnow_alembic_version")) == "0018_client_verification"
        tables = db.execute(text("""
            SELECT relname, relrowsecurity,
                has_table_privilege('anon',oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER'),
                has_table_privilege('authenticated',oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
            FROM pg_class WHERE relnamespace='wakeelnow'::regnamespace AND relkind IN ('r','p')
        """)).all()
        assert tables
        assert [name for name, rls, anon, authenticated in tables if not rls or anon or authenticated] == []


def test_identity_tables_enable_rls_and_reference_supabase_auth(dev_engine):
    with dev_engine.connect() as conn:
        conn.execute(text("SET TRANSACTION READ ONLY"))
        tables = dict(conn.execute(text("""
            SELECT relname, relrowsecurity FROM pg_class
            WHERE relnamespace = 'wakeelnow'::regnamespace AND relkind = 'r'
        """)).all())
        assert all(tables.get(table) for table in TABLES)
        assert conn.scalar(text("""
            SELECT EXISTS (
                SELECT 1 FROM pg_constraint
                WHERE conrelid = 'wakeelnow.user_profiles'::regclass
                    AND confrelid = 'auth.users'::regclass AND contype = 'f'
            )
        """))
        assert conn.scalar(text("""
            SELECT EXISTS (
                SELECT 1 FROM pg_constraint WHERE conrelid = 'wakeelnow.client_profiles'::regclass
                AND contype = 'u' AND pg_get_constraintdef(oid) = 'UNIQUE (user_id)'
            )
        """))


@pytest.mark.parametrize("role", ["anon", "authenticated"])
def test_browser_roles_cannot_read_identity_or_assign_roles(dev_engine, role):
    with dev_engine.connect() as conn:
        conn.execute(text("SET TRANSACTION READ ONLY"))
        for table in TABLES:
            assert not conn.scalar(text(
                "SELECT has_table_privilege(:role, :table, 'SELECT,INSERT,UPDATE,DELETE')"
            ), {"role": role, "table": f"wakeelnow.{table}"})
        conn.execute(text(f"SET LOCAL ROLE {role}"))
        with pytest.raises(ProgrammingError, match="permission denied"):
            conn.execute(text("SELECT id FROM wakeelnow.user_profiles LIMIT 1"))
