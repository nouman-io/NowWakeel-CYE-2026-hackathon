from collections.abc import Iterator
from contextlib import contextmanager

from fastapi import Request
from sqlalchemy import create_engine, make_url, text
from sqlalchemy.engine import Engine, URL
from sqlalchemy.orm import Session, sessionmaker


class DatabaseUnavailable(Exception):
    pass


def postgres_url(raw: str) -> URL:
    url = make_url(raw)
    if url.drivername not in {"postgresql", "postgresql+psycopg", "postgres"}:
        raise ValueError("Expected a PostgreSQL connection URL")
    if not url.host or not url.database or not url.username:
        raise ValueError("PostgreSQL host, database and user are required")
    if set(url.query) - {"sslmode"} or url.query.get("sslmode", "verify-full") != "verify-full":
        raise ValueError("Use verified TLS and configure connection options separately")
    return url.set(drivername="postgresql+psycopg").difference_update_query(["sslmode"])


def database_engine(raw: str, *, ca_file, connect_timeout: int, statement_timeout_ms: int, **options) -> Engine:
    return create_engine(
        postgres_url(raw),
        connect_args={
            "sslmode": "verify-full",
            "sslrootcert": str(ca_file) if ca_file else "system",
            "connect_timeout": connect_timeout,
            "options": f"-c statement_timeout={statement_timeout_ms}",
            "prepare_threshold": None,
        },
        pool_pre_ping=True,
        hide_parameters=True,
        **options,
    )


class Database:
    def __init__(self, engine: Engine | None):
        self.engine = engine
        self.sessions = sessionmaker(bind=engine) if engine is not None else None

    def connect(self):
        if self.engine is None:
            raise DatabaseUnavailable()
        return self.engine.connect()

    def probe(self) -> None:
        with self.connect() as connection:
            connection.execute(text("SELECT 1"))

    @contextmanager
    def session(self) -> Iterator[Session]:
        if self.sessions is None:
            raise DatabaseUnavailable()
        with self.sessions() as session:
            yield session

    def close(self) -> None:
        if self.engine is not None:
            self.engine.dispose()


def get_database(request: Request) -> Database:
    return request.app.state.database


def get_session(request: Request) -> Iterator[Session]:
    with get_database(request).session() as session:
        session.info["allow_demo_lawyers"] = request.app.state.allow_demo_lawyers
        yield session
