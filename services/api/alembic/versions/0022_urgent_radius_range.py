"""Allow urgent search radius from 10 km up to 400 km."""

from alembic import op

revision = "0022_urgent_radius_range"
down_revision = "0021_profile_pictures"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        ALTER TABLE wakeelnow.urgent_intakes
          DROP CONSTRAINT IF EXISTS urgent_intakes_radius_km_check,
          ADD CONSTRAINT urgent_intakes_radius_km_check CHECK (radius_km BETWEEN 5 AND 400)
    """)


def downgrade():
    raise RuntimeError("Use a reviewed forward migration to preserve urgent dispatch history.")
