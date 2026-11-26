"""Establish an empty private application schema."""

from alembic import op
from sqlalchemy.schema import CreateSchema

revision = "0001_baseline"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    op.execute(CreateSchema("wakeelnow"))
    op.execute("REVOKE ALL ON SCHEMA wakeelnow FROM PUBLIC")
    op.execute("REVOKE ALL ON TABLE public.wakeelnow_alembic_version FROM PUBLIC")
    op.execute("""
        DO $body$
        DECLARE browser_role text;
        BEGIN
          FOREACH browser_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
            IF EXISTS (SELECT FROM pg_roles WHERE rolname = browser_role) THEN
              EXECUTE 'REVOKE ALL ON TABLE public.wakeelnow_alembic_version FROM '
                || quote_ident(browser_role);
            END IF;
          END LOOP;
        END
        $body$
    """)


def downgrade():
    raise RuntimeError("The foundation baseline is retained. Use a reviewed forward migration.")
