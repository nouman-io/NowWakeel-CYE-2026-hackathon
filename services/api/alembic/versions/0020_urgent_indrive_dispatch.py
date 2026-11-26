"""Add inDrive-style live lawyer proximity, broadcast offers, and 5-10 km radar."""

from alembic import op

revision = "0020_urgent_indrive_dispatch"
down_revision = "0019_manual_onboarding"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        ALTER TABLE wakeelnow.urgent_presence
          ADD COLUMN latitude numeric CHECK (latitude BETWEEN -90 AND 90),
          ADD COLUMN longitude numeric CHECK (longitude BETWEEN -180 AND 180),
          ADD COLUMN accuracy_m integer CHECK (accuracy_m BETWEEN 0 AND 1000),
          ADD COLUMN location_updated_at timestamptz,
          ADD CONSTRAINT urgent_presence_coords_pair CHECK ((latitude IS NULL) = (longitude IS NULL))
    """)
    op.execute("""
        ALTER TABLE wakeelnow.urgent_intakes
          ADD COLUMN search_latitude numeric CHECK (search_latitude BETWEEN -90 AND 90),
          ADD COLUMN search_longitude numeric CHECK (search_longitude BETWEEN -180 AND 180),
          ADD COLUMN radius_km integer NOT NULL DEFAULT 10 CHECK (radius_km IN (5, 10)),
          ADD COLUMN offered_amount_minor bigint CHECK (offered_amount_minor IS NULL OR offered_amount_minor >= 0),
          ADD COLUMN broadcast_state text NOT NULL DEFAULT 'IDLE'
            CHECK (broadcast_state IN ('IDLE', 'BROADCASTING', 'CHOSEN', 'EXPIRED', 'CANCELLED')),
          ADD COLUMN broadcast_expires_at timestamptz,
          ADD CONSTRAINT urgent_intake_search_coords_pair CHECK ((search_latitude IS NULL) = (search_longitude IS NULL))
    """)
    op.execute("""
        CREATE INDEX urgent_intakes_broadcasting
          ON wakeelnow.urgent_intakes(broadcast_state, broadcast_expires_at)
          WHERE broadcast_state = 'BROADCASTING'
    """)
    op.execute("""
        CREATE TABLE wakeelnow.urgent_broadcast_offers (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          intake_id uuid NOT NULL REFERENCES wakeelnow.urgent_intakes(id),
          client_id uuid NOT NULL REFERENCES wakeelnow.client_profiles(user_id),
          lawyer_id uuid NOT NULL REFERENCES wakeelnow.lawyer_profiles(user_id),
          service_id uuid NOT NULL REFERENCES wakeelnow.service_offerings(id),
          fee_version_id uuid NOT NULL REFERENCES wakeelnow.service_fee_versions(id),
          service_name text NOT NULL,
          scope text NOT NULL,
          published_amount_minor bigint NOT NULL CHECK (published_amount_minor >= 0),
          duration_minutes integer NOT NULL CHECK (duration_minutes BETWEEN 15 AND 240),
          kind text NOT NULL CHECK (kind IN ('ACCEPT', 'COUNTER', 'DECLINED')),
          offered_amount_minor bigint NOT NULL CHECK (offered_amount_minor >= 0),
          currency text NOT NULL DEFAULT 'PKR' CHECK (currency = 'PKR'),
          note text CHECK (note IS NULL OR length(note) <= 300),
          distance_km numeric(6, 2) CHECK (distance_km IS NULL OR distance_km >= 0),
          state text NOT NULL DEFAULT 'PENDING'
            CHECK (state IN ('PENDING', 'CHOSEN', 'DECLINED', 'WITHDRAWN', 'EXPIRED', 'CLOSED')),
          version integer NOT NULL DEFAULT 1,
          expires_at timestamptz NOT NULL,
          created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
          updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
          UNIQUE (intake_id, lawyer_id),
          CHECK (client_id <> lawyer_id)
        )
    """)
    op.execute("""
        CREATE INDEX urgent_broadcast_offers_intake
          ON wakeelnow.urgent_broadcast_offers(intake_id, state, created_at DESC)
    """)
    op.execute("""
        CREATE INDEX urgent_broadcast_offers_lawyer
          ON wakeelnow.urgent_broadcast_offers(lawyer_id, state, updated_at DESC)
    """)
    op.execute("ALTER TABLE wakeelnow.urgent_broadcast_offers ENABLE ROW LEVEL SECURITY")
    op.execute("REVOKE ALL ON TABLE wakeelnow.urgent_broadcast_offers FROM PUBLIC, anon, authenticated")
    op.execute("""
        ALTER TABLE wakeelnow.urgent_requests
          ADD COLUMN broadcast_offer_id uuid UNIQUE REFERENCES wakeelnow.urgent_broadcast_offers(id)
    """)


def downgrade():
    raise RuntimeError("Use a reviewed forward migration to preserve urgent dispatch history.")
