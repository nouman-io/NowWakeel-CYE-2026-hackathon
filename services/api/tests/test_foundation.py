import logging
from contextlib import contextmanager

from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy.exc import OperationalError
import pytest

from app.core.config import Settings
from app.core.database import Database, postgres_url
from app.main import create_app


def test_startup_and_liveness_without_db():
    with TestClient(create_app(Settings(_env_file=None))) as client:
        response = client.get("/api/v1/health")
        assert response.status_code == 200
        assert response.json() == {"status": "OK"}
        assert response.headers["x-request-id"]


def test_readiness_requires_configuration():
    with TestClient(create_app(Settings(_env_file=None))) as client:
        assert client.get("/api/v1/ready").status_code == 503


def test_readiness_executes_select(monkeypatch):
    statements = []

    class Connection:
        def execute(self, statement):
            statements.append(str(statement))

    @contextmanager
    def connect():
        yield Connection()

    db = Database(None)
    monkeypatch.setattr(db, "connect", connect)
    with TestClient(create_app(Settings(_env_file=None), db)) as client:
        response = client.get("/api/v1/ready")
        assert response.status_code == 200
        assert response.json() == {"status": "OK"}
        assert statements == ["SELECT 1"]


def test_connection_error_is_sanitized(monkeypatch, caplog):
    db = Database(None)

    def fail():
        raise OperationalError("SELECT 1", None, Exception("private connection details"))

    monkeypatch.setattr(db, "connect", fail)
    with caplog.at_level(logging.INFO):
        with TestClient(create_app(Settings(_env_file=None), db)) as client:
            response = client.get("/api/v1/ready")
            assert response.status_code == 503
            assert response.json()["code"] == "DATABASE_UNAVAILABLE"
            assert response.json()["requestId"] == response.headers["x-request-id"]
    assert "private connection details" not in response.text
    assert "private connection details" not in caplog.text


def test_partial_supabase_config_rejected():
    with pytest.raises(ValidationError):
        Settings(_env_file=None, supabase_url="https://example.supabase.co")


def test_insecure_database_query_options_rejected():
    with pytest.raises(ValueError):
        postgres_url("postgresql://dev:pass@example.test/db?sslmode=disable")


@pytest.mark.parametrize("origin,allowed", [
    ("http://localhost:3000", True),
    ("https://other.example", False),
])
def test_cors_is_restricted(origin, allowed):
    app = create_app(Settings(_env_file=None, cors_origins=["http://localhost:3000"]))
    with TestClient(app) as client:
        response = client.options("/api/v1/health", headers={
            "Origin": origin, "Access-Control-Request-Method": "GET",
        })
        assert response.headers.get("access-control-allow-origin") == (origin if allowed else None)

