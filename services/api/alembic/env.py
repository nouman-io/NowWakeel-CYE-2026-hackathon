from alembic import context
from sqlalchemy import text
from sqlalchemy.pool import NullPool

from app.core.config import Settings
from app.core.database import database_engine, postgres_url

VERSION_TABLE = "wakeelnow_alembic_version"


def run_offline():
    context.configure(
        dialect_name="postgresql",
        version_table=VERSION_TABLE,
        version_table_schema="public",
        transactional_ddl=True,
    )
    with context.begin_transaction():
        context.run_migrations()


def run_online():
    settings = Settings()
    if not settings.database_url:
        raise SystemExit("DATABASE_URL is required for online migrations.")

    raw = settings.database_url.get_secret_value()
    target = postgres_url(raw)
    expected = f"{target.host}:{target.port or 5432}/{target.database}"
    if context.get_x_argument(as_dictionary=True).get("approved_target") != expected:
        raise SystemExit("Pass -x approved_target=host:port/database for the approved development target.")

    engine = database_engine(
        raw,
        ca_file=settings.database_ca_file,
        connect_timeout=settings.database_connect_timeout,
        statement_timeout_ms=settings.database_statement_timeout_ms,
        poolclass=NullPool,
    )
    try:
        with engine.connect() as connection:
            actual = connection.scalar(text("SELECT current_database()"))
            if actual != target.database:
                raise SystemExit("The connected database differs from the approved target.")
            schemas = connection.scalars(text(
                "SELECT schema_name FROM information_schema.schemata ORDER BY schema_name"
            )).all()
            print(f"Visible schemas: {', '.join(schemas)}")
            connection.rollback()
            context.configure(
                connection=connection,
                version_table=VERSION_TABLE,
                version_table_schema="public",
            )
            with context.begin_transaction():
                context.run_migrations()
    finally:
        engine.dispose()


if context.is_offline_mode():
    run_offline()
else:
    run_online()
