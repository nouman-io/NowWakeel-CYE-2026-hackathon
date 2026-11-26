"""Add demo-only payments, signed adjustments and engagement reviews."""
from alembic import op

revision = "0014_demo_finance"
down_revision = "0013_cases"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        CREATE TABLE wakeelnow.demo_payments (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            booking_id uuid REFERENCES wakeelnow.planned_requests(id),
            urgent_id uuid REFERENCES wakeelnow.urgent_requests(id),
            client_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
            lawyer_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
            attempt_id uuid NOT NULL,
            service_name text NOT NULL, scope text NOT NULL,
            amount_minor bigint NOT NULL CHECK(amount_minor>=0),
            commission_bps integer NOT NULL CHECK(commission_bps BETWEEN 0 AND 10000),
            commission_minor bigint NOT NULL CHECK(commission_minor BETWEEN 0 AND amount_minor),
            state text NOT NULL CHECK(state IN ('PENDING','SUCCESS','FAILED','CANCELLED')),
            created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
            resolved_at timestamptz,
            CHECK ((booking_id IS NULL) <> (urgent_id IS NULL)),
            UNIQUE(client_id,attempt_id)
        );
        CREATE UNIQUE INDEX demo_booking_payment ON wakeelnow.demo_payments(booking_id) WHERE state IN ('PENDING','SUCCESS');
        CREATE UNIQUE INDEX demo_urgent_payment ON wakeelnow.demo_payments(urgent_id) WHERE state IN ('PENDING','SUCCESS');
        CREATE INDEX demo_client_history ON wakeelnow.demo_payments(client_id,created_at DESC);
        CREATE INDEX demo_lawyer_history ON wakeelnow.demo_payments(lawyer_id,created_at DESC);
        CREATE TABLE wakeelnow.demo_refunds (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            payment_id uuid NOT NULL REFERENCES wakeelnow.demo_payments(id),
            attempt_id uuid NOT NULL, reason text NOT NULL,
            decision_reason text, decided_by uuid REFERENCES wakeelnow.user_profiles(id),
            amount_minor bigint NOT NULL CHECK(amount_minor>0),
            state text NOT NULL CHECK(state IN ('REQUESTED','REJECTED','COMPLETED')),
            created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
            resolved_at timestamptz,
            UNIQUE(payment_id,attempt_id)
        );
        CREATE UNIQUE INDEX demo_single_open_refund ON wakeelnow.demo_refunds(payment_id) WHERE state='REQUESTED';
        CREATE TABLE wakeelnow.demo_ledger (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            payment_id uuid NOT NULL REFERENCES wakeelnow.demo_payments(id),
            refund_id uuid UNIQUE REFERENCES wakeelnow.demo_refunds(id),
            platform_minor bigint NOT NULL,
            lawyer_minor bigint NOT NULL,
            created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
            CHECK ((refund_id IS NULL AND platform_minor>=0 AND lawyer_minor>=0)
                OR (refund_id IS NOT NULL AND platform_minor<=0 AND lawyer_minor<=0))
        );
        CREATE UNIQUE INDEX demo_charge_ledger ON wakeelnow.demo_ledger(payment_id) WHERE refund_id IS NULL;
        CREATE TABLE wakeelnow.demo_audit (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            actor_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
            subject_id uuid NOT NULL,
            action text NOT NULL, detail jsonb NOT NULL DEFAULT '{}',
            created_at timestamptz NOT NULL DEFAULT clock_timestamp()
        );
        CREATE TABLE wakeelnow.engagement_reviews (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            case_id uuid NOT NULL UNIQUE REFERENCES wakeelnow.cases(id),
            rating integer NOT NULL CHECK(rating BETWEEN 1 AND 5),
            body text NOT NULL CHECK(length(body) BETWEEN 1 AND 2000),
            hidden boolean NOT NULL DEFAULT false,
            created_at timestamptz NOT NULL DEFAULT clock_timestamp()
        );
        CREATE TABLE wakeelnow.review_reports (
            review_id uuid NOT NULL REFERENCES wakeelnow.engagement_reviews(id),
            reporter_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
            reason text NOT NULL,
            created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
            PRIMARY KEY(review_id,reporter_id)
        );
        CREATE TABLE wakeelnow.case_disputes (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            case_id uuid NOT NULL REFERENCES wakeelnow.cases(id),
            raised_by uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
            reason text NOT NULL, resolution text,
            created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
            resolved_at timestamptz
        );
        CREATE UNIQUE INDEX case_open_dispute ON wakeelnow.case_disputes(case_id,raised_by) WHERE resolved_at IS NULL;
        CREATE FUNCTION wakeelnow.reject_financial_rewrite() RETURNS trigger
        LANGUAGE plpgsql SET search_path='' AS $$
        BEGIN RAISE EXCEPTION 'Demo financial history is append-only'; END $$;
        CREATE TRIGGER demo_immutable_ledger BEFORE UPDATE OR DELETE ON wakeelnow.demo_ledger
            FOR EACH ROW EXECUTE FUNCTION wakeelnow.reject_financial_rewrite();
        CREATE TRIGGER demo_immutable_audit BEFORE UPDATE OR DELETE ON wakeelnow.demo_audit
            FOR EACH ROW EXECUTE FUNCTION wakeelnow.reject_financial_rewrite();
    """)
    for table in ("demo_payments","demo_refunds","demo_ledger","demo_audit","engagement_reviews","review_reports","case_disputes"):
        op.execute(f"ALTER TABLE wakeelnow.{table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"REVOKE ALL ON wakeelnow.{table} FROM PUBLIC,anon,authenticated")


def downgrade():
    raise RuntimeError("Use a reviewed forward migration to preserve demo audit history.")
