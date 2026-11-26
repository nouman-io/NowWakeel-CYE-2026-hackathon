"""Store one consented, short-lived lawyer position per accepted on-site request."""

from alembic import op

revision = "0010_urgent_positions"
down_revision = "0009_urgent_realtime"
branch_labels = None
depends_on = None


def upgrade():
    for table in ("urgent_intakes", "urgent_meetings"):
        op.execute(f"ALTER TABLE wakeelnow.{table} ADD COLUMN allow_routing boolean NOT NULL DEFAULT false")
    op.execute("""
        CREATE TABLE wakeelnow.urgent_positions (
            request_id uuid PRIMARY KEY REFERENCES wakeelnow.urgent_requests(id) ON DELETE CASCADE,
            latitude numeric(9,6) NOT NULL CHECK (latitude BETWEEN -90 AND 90),
            longitude numeric(9,6) NOT NULL CHECK (longitude BETWEEN -180 AND 180),
            allow_routing boolean NOT NULL DEFAULT false,
            captured_at timestamptz NOT NULL DEFAULT clock_timestamp()
        )
    """)
    op.execute("ALTER TABLE wakeelnow.urgent_positions ENABLE ROW LEVEL SECURITY")
    op.execute("REVOKE ALL ON wakeelnow.urgent_positions FROM PUBLIC, anon, authenticated")


def downgrade():
    op.execute("DROP TABLE wakeelnow.urgent_positions")
    for table in ("urgent_meetings", "urgent_intakes"):
        op.execute(f"ALTER TABLE wakeelnow.{table} DROP COLUMN allow_routing")
