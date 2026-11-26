"""Add private targeted urgent assistance and durable participant events."""

from alembic import op

revision = "0006_urgent"
down_revision = "0005_planned_booking"
branch_labels = None
depends_on = None

CATEGORY_ROWS = (
    ("police-arrest", "Police & Arrest", ("criminal-law", "human-rights", "juvenile-justice", "anti-narcotics", "anti-terrorism")),
    ("property-eviction", "Property & Eviction", ("property-and-real-estate", "rent-and-tenancy-disputes", "civil-litigation")),
    ("family-safety-protection", "Family Safety & Protection", ("family-law", "domestic-violence", "child-custody-and-guardianship", "human-rights")),
    ("court-deadlines", "Court & Deadlines", ("civil-litigation", "criminal-law", "constitutional-law", "service-matters")),
    ("accident-liability", "Accident & Liability", ("motor-vehicle-accident-claims", "insurance-claims", "civil-litigation", "medical-negligence")),
    ("business-regulatory", "Business & Regulatory", ("corporate-law", "tax-law", "banking-and-finance", "customs-and-trade-law", "competition-law", "employment-and-labour")),
    ("cybercrime-digital-threats", "Cybercrime & Digital Threats", ("cyber-law", "media-and-defamation", "intellectual-property", "criminal-law")),
    ("other-urgent", "Other Urgent Matters", ("civil-litigation", "human-rights", "consumer-protection", "arbitration-and-mediation")),
)


def upgrade():
    op.execute("""
        CREATE TABLE wakeelnow.urgent_categories (
          slug text PRIMARY KEY, label text NOT NULL UNIQUE
        )
    """)
    op.execute("""
        CREATE TABLE wakeelnow.urgent_category_areas (
          category text REFERENCES wakeelnow.urgent_categories(slug),
          area_id integer REFERENCES wakeelnow.practice_areas(id), PRIMARY KEY(category,area_id)
        )
    """)
    for slug,label,areas in CATEGORY_ROWS:
        op.execute(f"INSERT INTO wakeelnow.urgent_categories VALUES ('{slug}','{label}')")
        for area in areas:
            op.execute(
                "INSERT INTO wakeelnow.urgent_category_areas VALUES "
                f"('{slug}',(SELECT id FROM wakeelnow.practice_areas WHERE slug='{area}'))"
            )
    op.execute("""
        CREATE TABLE wakeelnow.urgent_intakes (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          client_id uuid NOT NULL REFERENCES wakeelnow.client_profiles(user_id),
          category text NOT NULL REFERENCES wakeelnow.urgent_categories(slug),
          situation text NOT NULL, mode text NOT NULL CHECK(mode IN ('PHONE','VIDEO','ON_SITE')),
          city text NOT NULL, district text, address text,
          latitude numeric CHECK(latitude BETWEEN -90 AND 90),
          longitude numeric CHECK(longitude BETWEEN -180 AND 180),
          share_location boolean NOT NULL DEFAULT false,
          state text NOT NULL DEFAULT 'DRAFT' CHECK(state IN ('DRAFT','SEARCHING','LAWYER_SELECTED')),
          version integer NOT NULL DEFAULT 1, created_at timestamptz NOT NULL DEFAULT now(),
          CHECK ((latitude IS NULL) = (longitude IS NULL)),
          CHECK ((mode='ON_SITE' AND district IS NOT NULL AND address IS NOT NULL AND share_location)
            OR (mode<>'ON_SITE' AND address IS NULL AND latitude IS NULL AND NOT share_location))
        )
    """)
    op.execute("CREATE INDEX urgent_intake_owner ON wakeelnow.urgent_intakes(client_id,created_at DESC)")
    op.execute("""
        CREATE TABLE wakeelnow.urgent_preferences (
          lawyer_id uuid PRIMARY KEY REFERENCES wakeelnow.lawyer_profiles(user_id),
          categories text[] NOT NULL, modes text[] NOT NULL, accepting boolean NOT NULL,
          updated_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    op.execute("""
        CREATE TABLE wakeelnow.urgent_presence (
          lawyer_id uuid PRIMARY KEY REFERENCES wakeelnow.urgent_preferences(lawyer_id),
          heartbeat_at timestamptz NOT NULL
        )
    """)
    op.execute("""
        CREATE TABLE wakeelnow.urgent_requests (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          client_id uuid NOT NULL REFERENCES wakeelnow.client_profiles(user_id),
          lawyer_id uuid NOT NULL REFERENCES wakeelnow.lawyer_profiles(user_id),
          intake_id uuid NOT NULL REFERENCES wakeelnow.urgent_intakes(id),
          service_id uuid NOT NULL REFERENCES wakeelnow.service_offerings(id),
          fee_version_id uuid NOT NULL REFERENCES wakeelnow.service_fee_versions(id),
          service_name text NOT NULL, scope text NOT NULL, amount_minor bigint NOT NULL CHECK(amount_minor>=0),
          currency text NOT NULL CHECK(currency='PKR'),
          duration_minutes integer NOT NULL CHECK(duration_minutes BETWEEN 15 AND 240),
          category text NOT NULL REFERENCES wakeelnow.urgent_categories(slug),
          mode text NOT NULL CHECK(mode IN ('PHONE','VIDEO','ON_SITE')),
          city text NOT NULL, district text, situation text NOT NULL,
          state text NOT NULL CHECK(state IN ('DRAFT','SEARCHING','LAWYER_SELECTED','PENDING_ACCEPTANCE',
            'ACCEPTED','DECLINED','EXPIRED','CANCELLED','CONFIRMED','ACTIVE','COMPLETED')),
          version integer NOT NULL, expires_at timestamptz NOT NULL, accepted_at timestamptz,
          capacity_ends_at timestamptz,
          created_at timestamptz NOT NULL DEFAULT now(), CHECK(client_id<>lawyer_id)
        )
    """)
    op.execute("""
        CREATE UNIQUE INDEX urgent_open_intake ON wakeelnow.urgent_requests(intake_id)
        WHERE state IN ('PENDING_ACCEPTANCE','ACCEPTED','CONFIRMED','ACTIVE')
    """)
    op.execute("CREATE INDEX urgent_client_history ON wakeelnow.urgent_requests(client_id,created_at DESC)")
    op.execute("CREATE INDEX urgent_lawyer_capacity ON wakeelnow.urgent_requests(lawyer_id,state,expires_at)")
    op.execute("""
        CREATE TABLE wakeelnow.urgent_attempts (
          request_id uuid PRIMARY KEY REFERENCES wakeelnow.urgent_requests(id),
          client_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
          idempotency_key uuid NOT NULL, fingerprint text NOT NULL,
          created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(client_id,idempotency_key)
        )
    """)
    op.execute("""
        CREATE TABLE wakeelnow.urgent_history (
          id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          request_id uuid NOT NULL REFERENCES wakeelnow.urgent_requests(id),
          version integer NOT NULL, event text NOT NULL,
          actor_id uuid REFERENCES wakeelnow.user_profiles(id),
          occurred_at timestamptz NOT NULL DEFAULT clock_timestamp(),
          UNIQUE(request_id,version,event)
        )
    """)
    op.execute("""
        CREATE TABLE wakeelnow.urgent_progress (
          request_id uuid REFERENCES wakeelnow.urgent_requests(id),
          step text CHECK(step IN ('PREPARING','EN_ROUTE','ARRIVED','IN_SESSION')),
          lawyer_id uuid NOT NULL REFERENCES wakeelnow.lawyer_profiles(user_id),
          occurred_at timestamptz NOT NULL DEFAULT clock_timestamp(), PRIMARY KEY(request_id,step)
        )
    """)
    op.execute("""
        CREATE TABLE wakeelnow.urgent_meetings (
          request_id uuid PRIMARY KEY REFERENCES wakeelnow.urgent_requests(id),
          address text NOT NULL, latitude numeric, longitude numeric,
          consented_at timestamptz NOT NULL DEFAULT now(), revoked_at timestamptz,
          CHECK ((latitude IS NULL) = (longitude IS NULL))
        )
    """)
    for name in ("urgent_categories","urgent_category_areas","urgent_intakes","urgent_preferences",
                 "urgent_presence","urgent_requests","urgent_attempts","urgent_history","urgent_progress","urgent_meetings"):
        op.execute(f"ALTER TABLE wakeelnow.{name} ENABLE ROW LEVEL SECURITY")
        op.execute(f"REVOKE ALL ON TABLE wakeelnow.{name} FROM PUBLIC, anon, authenticated")
    op.execute("""
        DO $body$ BEGIN
          IF to_regclass('realtime.messages') IS NOT NULL THEN
            EXECUTE 'CREATE POLICY wakeelnow_urgent_participant_receive ON realtime.messages
              FOR SELECT TO authenticated USING (
                extension = ''broadcast'' AND (SELECT realtime.topic()) =
                  ''wakeelnow:urgent:'' || (SELECT auth.uid())::text
              )';
          END IF;
        END $body$
    """)


def downgrade():
    raise RuntimeError("Use a reviewed forward migration to retain urgent and consent history.")
