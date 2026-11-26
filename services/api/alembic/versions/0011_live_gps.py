"""Add bounded GPS sharing sessions and position event versions."""
from alembic import op

revision = "0011_live_gps"
down_revision = "0010_urgent_positions"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("ALTER TABLE wakeelnow.urgent_meetings ADD COLUMN tracking_confirmed_at timestamptz")
    op.execute("CREATE SEQUENCE wakeelnow.urgent_position_versions AS bigint")
    op.execute("""
        ALTER TABLE wakeelnow.urgent_positions
          ALTER COLUMN latitude DROP NOT NULL,
          ALTER COLUMN longitude DROP NOT NULL,
          ADD COLUMN sharing_id uuid,
          ADD COLUMN observed_at timestamptz,
          ADD COLUMN accuracy_m integer CHECK (accuracy_m BETWEEN 0 AND 1000),
          ADD COLUMN version bigint NOT NULL DEFAULT nextval('wakeelnow.urgent_position_versions'),
          ADD CONSTRAINT urgent_position_gps_shape CHECK (
              (observed_at IS NULL AND accuracy_m IS NULL AND (latitude IS NULL) = (longitude IS NULL))
              OR (sharing_id IS NOT NULL AND observed_at IS NOT NULL AND accuracy_m IS NOT NULL
                  AND latitude IS NOT NULL AND longitude IS NOT NULL)
          )
    """)
    op.execute("REVOKE ALL ON SEQUENCE wakeelnow.urgent_position_versions FROM PUBLIC, anon, authenticated")


def downgrade():
    raise RuntimeError("Use a reviewed forward migration for active sharing sessions.")
