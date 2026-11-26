"""Add planned booking requests, capacity reservations and annotated history."""

from alembic import op

revision = "0005_planned_booking"
down_revision = "0004_catalog"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        CREATE TABLE wakeelnow.planned_requests (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id uuid NOT NULL REFERENCES wakeelnow.client_profiles(user_id),
            lawyer_id uuid NOT NULL REFERENCES wakeelnow.lawyer_profiles(user_id),
            intake_id uuid NOT NULL REFERENCES wakeelnow.legal_intakes(id),
            intake_version integer NOT NULL, brief text NOT NULL,
            area_id integer NOT NULL REFERENCES wakeelnow.practice_areas(id),
            service_id uuid NOT NULL REFERENCES wakeelnow.service_offerings(id),
            service_version integer NOT NULL,
            fee_version_id uuid NOT NULL REFERENCES wakeelnow.service_fee_versions(id),
            service_name text NOT NULL, scope text NOT NULL, amount_minor bigint NOT NULL CHECK(amount_minor>=0),
            currency text NOT NULL CHECK(currency='PKR'), duration_minutes integer NOT NULL CHECK(duration_minutes>0),
            window_id uuid NOT NULL REFERENCES wakeelnow.planned_availability(id),
            mode text NOT NULL CHECK(mode IN ('PHONE','VIDEO','ON_SITE')),
            starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL CHECK(ends_at>starts_at),
            state text NOT NULL DEFAULT 'DRAFT' CHECK(state IN (
                'DRAFT','REQUESTED','ACCEPTED','DECLINED','RESCHEDULE_PROPOSED','EXPIRED',
                'CONFIRMED','PAYMENT_REQUIRED','ACTIVE','COMPLETED','CANCELLED')),
            payment_required boolean NOT NULL,
            payment_status text NOT NULL CHECK(payment_status IN ('NOT_REQUIRED','UNPAID','VERIFIED')),
            terms_version text,
            expires_at timestamptz, version integer NOT NULL DEFAULT 1 CHECK(version>0),
            created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
            CHECK (client_id<>lawyer_id),
            CHECK ((payment_status='NOT_REQUIRED') = (NOT payment_required)),
            CHECK (state NOT IN ('ACTIVE','COMPLETED') OR payment_status IN ('NOT_REQUIRED','VERIFIED'))
        )
    """)
    op.execute("""
        CREATE UNIQUE INDEX planned_open_request ON wakeelnow.planned_requests (client_id,intake_id)
        WHERE state IN ('DRAFT','REQUESTED','RESCHEDULE_PROPOSED','PAYMENT_REQUIRED','ACTIVE')
    """)
    op.execute("CREATE INDEX planned_client_history ON wakeelnow.planned_requests (client_id,created_at DESC)")
    op.execute("CREATE INDEX planned_lawyer_history ON wakeelnow.planned_requests (lawyer_id,created_at DESC)")
    op.execute("""
        CREATE TABLE wakeelnow.planned_reservations (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            request_id uuid NOT NULL REFERENCES wakeelnow.planned_requests(id),
            kind text NOT NULL CHECK(kind IN ('ORIGINAL','PROPOSED')),
            window_id uuid NOT NULL REFERENCES wakeelnow.planned_availability(id),
            starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL CHECK(ends_at>starts_at),
            state text NOT NULL CHECK(state IN ('HELD','BOOKED','RELEASED')),
            expires_at timestamptz,
            CHECK (state <> 'HELD' OR expires_at IS NOT NULL)
        )
    """)
    op.execute("""
        CREATE UNIQUE INDEX planned_reservation_current
        ON wakeelnow.planned_reservations(request_id,kind) WHERE state<>'RELEASED'
    """)
    op.execute("CREATE INDEX planned_reservation_window ON wakeelnow.planned_reservations(window_id) WHERE state<>'RELEASED'")
    op.execute("""
        CREATE TABLE wakeelnow.planned_status_history (
            request_id uuid NOT NULL REFERENCES wakeelnow.planned_requests(id),
            version integer NOT NULL, state text NOT NULL,
            actor_id uuid REFERENCES wakeelnow.user_profiles(id),
            occurred_at timestamptz NOT NULL DEFAULT clock_timestamp(),
            PRIMARY KEY (request_id,version)
        )
    """)
    op.execute("""
        CREATE TABLE wakeelnow.planned_reschedules (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            request_id uuid NOT NULL REFERENCES wakeelnow.planned_requests(id),
            reservation_id uuid NOT NULL UNIQUE REFERENCES wakeelnow.planned_reservations(id),
            state text NOT NULL CHECK(state IN ('PROPOSED','ACCEPTED','REJECTED','EXPIRED','CANCELLED')),
            created_at timestamptz NOT NULL DEFAULT now(), decided_at timestamptz
        )
    """)
    op.execute("""
        CREATE UNIQUE INDEX planned_open_proposal ON wakeelnow.planned_reschedules(request_id) WHERE state='PROPOSED'
    """)
    op.execute("""
        CREATE TABLE wakeelnow.planned_cancellations (
            request_id uuid PRIMARY KEY REFERENCES wakeelnow.planned_requests(id),
            actor_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
            reason text NOT NULL, occurred_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    op.execute("""
        CREATE TABLE wakeelnow.planned_idempotency (
            actor_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
            operation text NOT NULL,key uuid NOT NULL, fingerprint text NOT NULL,
            request_id uuid REFERENCES wakeelnow.planned_requests(id),
            created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(actor_id,operation,key)
        )
    """)
    for table in ("planned_requests","planned_reservations","planned_status_history",
                  "planned_reschedules","planned_cancellations","planned_idempotency"):
        op.execute(f"ALTER TABLE wakeelnow.{table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"REVOKE ALL ON TABLE wakeelnow.{table} FROM PUBLIC, anon, authenticated")


def downgrade():
    raise RuntimeError("Use a forward migration to retain requests and audit history.")
