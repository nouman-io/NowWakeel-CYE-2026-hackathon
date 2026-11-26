"""Add private lawyer applications, evidence and verification audit."""

from alembic import op

revision = "0003_verification"
down_revision = "0002_identity"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("ALTER TABLE wakeelnow.user_roles ADD COLUMN grant_source text NOT NULL DEFAULT 'APPLICATION'")
    op.execute("ALTER TABLE wakeelnow.user_roles DROP CONSTRAINT user_roles_check1")
    op.execute("""
        ALTER TABLE wakeelnow.user_roles ADD CONSTRAINT user_roles_grant_provenance CHECK (
            (grant_source = 'APPLICATION' AND (
                (role = 'client' AND scope = 'self') OR
                (role <> 'client' AND granted_by IS NOT NULL AND granted_by <> user_id)
            )) OR
            (grant_source = 'OPERATOR_BOOTSTRAP' AND role IN ('admin','reviewer')
                AND scope = 'global' AND granted_by IS NULL)
        )
    """)
    op.execute("""
        CREATE TABLE wakeelnow.lawyer_profiles (
            user_id uuid PRIMARY KEY REFERENCES wakeelnow.user_profiles(id),
            full_name text, contact_phone text, city text, jurisdiction text,
            experience_years integer CHECK (experience_years BETWEEN 0 AND 80),
            experience_details text,
            practice_areas text[] NOT NULL DEFAULT '{}',
            services_active boolean NOT NULL DEFAULT false,
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    op.execute("""
        CREATE TABLE wakeelnow.verification_applications (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            lawyer_id uuid NOT NULL UNIQUE REFERENCES wakeelnow.lawyer_profiles(user_id),
            reviewer_id uuid REFERENCES wakeelnow.user_profiles(id),
            state text NOT NULL DEFAULT 'DRAFT' CHECK (state IN
                ('DRAFT','SUBMITTED','UNDER_REVIEW','APPROVED','REJECTED','CHANGES_REQUESTED')),
            version integer NOT NULL DEFAULT 1 CHECK (version > 0),
            submitted_at timestamptz,
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now(),
            CHECK (reviewer_id IS NULL OR reviewer_id <> lawyer_id),
            CHECK ((state IN ('DRAFT','SUBMITTED')) = (reviewer_id IS NULL))
        )
    """)
    op.execute("CREATE INDEX verification_queue ON wakeelnow.verification_applications (state,submitted_at,id)")
    op.execute("CREATE INDEX verification_reviewer ON wakeelnow.verification_applications (reviewer_id)")
    op.execute("""
        CREATE TABLE wakeelnow.professional_credentials (
            application_id uuid PRIMARY KEY REFERENCES wakeelnow.verification_applications(id),
            council text NOT NULL, enrollment_number text NOT NULL, enrollment_date date NOT NULL,
            eligibility text NOT NULL CHECK (eligibility IN ('ACTIVE','INACTIVE','RESTRICTED')),
            updated_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    op.execute("""
        CREATE TABLE wakeelnow.verification_documents (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            application_id uuid NOT NULL REFERENCES wakeelnow.verification_applications(id),
            kind text NOT NULL CHECK (kind IN ('IDENTITY','BAR_CARD')),
            mime text NOT NULL CHECK (mime IN ('application/pdf','image/jpeg','image/png')),
            byte_count integer NOT NULL CHECK (byte_count BETWEEN 1 AND 5242880),
            sha256 text CHECK (sha256 ~ '^[0-9a-f]{64}$'),
            state text NOT NULL DEFAULT 'PENDING' CHECK (state IN ('PENDING','READY','REPLACED')),
            created_at timestamptz NOT NULL DEFAULT now(),
            uploaded_at timestamptz,
            CHECK (state <> 'READY' OR (sha256 IS NOT NULL AND uploaded_at IS NOT NULL))
        )
    """)
    op.execute("CREATE UNIQUE INDEX verification_document_slot ON wakeelnow.verification_documents (application_id, kind, state) WHERE state IN ('PENDING','READY')")
    op.execute("""
        CREATE TABLE wakeelnow.verification_decisions (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            application_id uuid NOT NULL REFERENCES wakeelnow.verification_applications(id),
            reviewer_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
            application_version integer NOT NULL,
            decision text NOT NULL CHECK (decision IN ('APPROVED','REJECTED','CHANGES_REQUESTED')),
            reason text NOT NULL CHECK (length(btrim(reason)) BETWEEN 1 AND 500),
            created_at timestamptz NOT NULL DEFAULT now(),
            UNIQUE(application_id, application_version)
        )
    """)
    op.execute("CREATE INDEX verification_decision_reviewer ON wakeelnow.verification_decisions (reviewer_id)")
    op.execute("""
        CREATE TABLE wakeelnow.verification_audit (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            application_id uuid REFERENCES wakeelnow.verification_applications(id),
            actor_id uuid REFERENCES wakeelnow.user_profiles(id),
            subject_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
            event text NOT NULL, version integer, reason text,
            created_at timestamptz NOT NULL DEFAULT now(),
            CHECK (actor_id IS NOT NULL OR event = 'STAFF_BOOTSTRAP')
        )
    """)
    op.execute("CREATE INDEX verification_audit_history ON wakeelnow.verification_audit (application_id,created_at)")
    op.execute("CREATE INDEX verification_audit_subject ON wakeelnow.verification_audit (subject_id,created_at)")
    op.execute("CREATE INDEX verification_audit_actor ON wakeelnow.verification_audit (actor_id)")
    for table in ("lawyer_profiles","verification_applications","professional_credentials",
                  "verification_documents","verification_decisions","verification_audit"):
        op.execute(f"ALTER TABLE wakeelnow.{table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"REVOKE ALL ON TABLE wakeelnow.{table} FROM PUBLIC, anon, authenticated")


def downgrade():
    raise RuntimeError("Use a reviewed forward migration to retain evidence and audit history.")
