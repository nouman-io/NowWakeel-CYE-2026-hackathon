"""Isolate development lawyer eligibility from professional verification."""

from alembic import op

revision = "0015_demo_lawyer"
down_revision = "0014_demo_finance"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        CREATE TABLE wakeelnow.demo_lawyers (
            user_id uuid PRIMARY KEY REFERENCES wakeelnow.lawyer_profiles(user_id),
            granted_at timestamptz NOT NULL DEFAULT clock_timestamp(),
            revoked_at timestamptz
        );
        CREATE TABLE wakeelnow.demo_lawyer_audit (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            user_id uuid NOT NULL REFERENCES wakeelnow.demo_lawyers(user_id),
            action text NOT NULL CHECK (action IN ('ENABLED','REVOKED')),
            operator text NOT NULL,
            reason text NOT NULL,
            created_at timestamptz NOT NULL DEFAULT clock_timestamp()
        );
        ALTER TABLE wakeelnow.demo_lawyers ENABLE ROW LEVEL SECURITY;
        ALTER TABLE wakeelnow.demo_lawyer_audit ENABLE ROW LEVEL SECURITY;
        REVOKE ALL ON wakeelnow.demo_lawyers, wakeelnow.demo_lawyer_audit FROM PUBLIC, anon, authenticated;
    """)


def downgrade():
    raise RuntimeError("Revoke the demo grant to preserve audit and engagement history.")
