"""Upgrade the release database to the current Alembic head."""

from argparse import Namespace

from alembic import command
from alembic.config import Config

from app.core.config import Settings
from app.core.database import postgres_url


def main() -> None:
    database_url = Settings().database_url
    if database_url is None:
        raise SystemExit("DATABASE_URL is required for an API release.")

    target = postgres_url(database_url.get_secret_value())
    approved_target = f"{target.host}:{target.port or 5432}/{target.database}"
    config = Config("alembic.ini", cmd_opts=Namespace(x=[f"approved_target={approved_target}"]))
    command.upgrade(config, "head")


if __name__ == "__main__":
    main()
