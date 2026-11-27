"""Upgrade the release database to the current Alembic head."""

from argparse import Namespace
import sys
import time

from alembic import command
from alembic.config import Config
from sqlalchemy.exc import OperationalError

from app.core.config import Settings
from app.core.database import postgres_url


def main() -> None:
    database_url = Settings().database_url
    if database_url is None:
        raise SystemExit("DATABASE_URL is required for an API release.")

    target = postgres_url(database_url.get_secret_value())
    approved_target = f"{target.host}:{target.port or 5432}/{target.database}"
    config = Config("alembic.ini", cmd_opts=Namespace(x=[f"approved_target={approved_target}"]))
    for attempt in range(12):
        try:
            command.upgrade(config, "head")
            return
        except OperationalError as exc:
            exhausted = "MaxClientsInSessionMode" in str(exc.orig) or "max clients reached" in str(exc.orig)
            if not exhausted or attempt == 11:
                raise
            print("Database session pool is full. Retrying migration in 10 seconds.", file=sys.stderr)
            time.sleep(10)


if __name__ == "__main__":
    main()
