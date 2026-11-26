import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.core.config import Settings
from app.core.database import postgres_url
from app.main import create_app
from app.modules.catalog.taxonomy import AREAS


@pytest.mark.skipif(os.getenv("WAKEELNOW_TEST_DEV_RLS") != "1", reason="Requires approved dev PostgreSQL")
def test_live_catalog_search_and_private_schema():
    settings = Settings()
    target = postgres_url(settings.database_url.get_secret_value())
    assert (target.host, target.port or 5432, target.database, target.username) == (
        "aws-1-ap-southeast-1.pooler.supabase.com", 5432, "postgres", "postgres.pbvqgevojdidkrwtzxec",
    )
    with TestClient(create_app(settings)) as client:
        assert client.get("/api/v1/ready").status_code == 200
        result = client.get("/api/v1/practice-areas")
        assert result.status_code == 200
        assert [(row["slug"],row["name"]) for row in result.json()["items"]] == [area[:2] for area in AREAS]
        for alias in ("Civil Litigation", "دیوانی مقدمات", "deewani muqadmaat"):
            response = client.get("/api/v1/practice-areas", params={"q": alias})
            assert [row["slug"] for row in response.json()["items"]] == ["civil-litigation"]
        directory = client.get("/api/v1/lawyers")
        assert directory.status_code == 200
        search = client.get("/api/v1/lawyers", params={
            "city":"dev-no-matching-coverage", "mode":"PHONE", "area":"family-law",
            "maxFeeMinor":100000, "available":"true",
        })
        assert search.status_code == 200 and search.json() == {"items": [], "nextOffset": None}
        assert client.get("/api/v1/lawyers/11111111-1111-4111-8111-111111111111").status_code == 404
        with client.app.state.database.connect() as connection:
            connection.execute(text("SET TRANSACTION READ ONLY"))
            rows = connection.execute(text("""
                SELECT c.relname,c.relrowsecurity,has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE')
                FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
                WHERE n.nspname='wakeelnow' AND c.relkind='r'
                  AND c.relname IN ('practice_areas','service_offerings','service_fee_versions','planned_availability','legal_intakes')
            """)).all()
            assert len(rows) == 5 and all(enabled and not direct_access for _,enabled,direct_access in rows)
            for lawyer in directory.json()["items"]:
                assert "contactPhone" not in lawyer and "email" not in lawyer
                if lawyer["displayName"] == "DEMO / TEST ACCOUNT":
                    assert settings.allow_demo_lawyers
                    assert connection.scalar(text("""
                        SELECT count(*) FROM wakeelnow.demo_lawyers
                        WHERE user_id=:lawyer AND revoked_at IS NULL
                    """), {"lawyer":lawyer["id"]}) == 1
                else:
                    assert connection.scalar(text("""
                        SELECT count(*) FROM wakeelnow.verification_applications
                        WHERE lawyer_id=:lawyer AND state='APPROVED'
                    """), {"lawyer":lawyer["id"]}) == 1
                assert all(service["published"] for service in lawyer["services"])
