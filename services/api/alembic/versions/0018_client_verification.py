from alembic import op

revision = "0018_client_verification"
down_revision = "0017_lawyer_dossier"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        CREATE TABLE wakeelnow.client_verifications (
            user_id uuid PRIMARY KEY REFERENCES wakeelnow.user_profiles(id),
            state text NOT NULL CHECK (state IN ('SUBMITTED','APPROVED','REJECTED','CHANGES_REQUESTED')),
            version integer NOT NULL DEFAULT 1,
            legal_name text NOT NULL,
            cnic text CHECK (cnic ~ '^[0-9]{13}$'),
            front_key text NOT NULL, front_mime text NOT NULL,
            back_key text NOT NULL, back_mime text NOT NULL,
            submitted_at timestamptz NOT NULL DEFAULT now(),
            reviewed_at timestamptz,
            reviewer_id uuid REFERENCES wakeelnow.user_profiles(id),
            reason text,
            CHECK ((state = 'SUBMITTED') = (cnic IS NOT NULL))
        );
        ALTER TABLE wakeelnow.client_verifications ENABLE ROW LEVEL SECURITY;
        REVOKE ALL ON wakeelnow.client_verifications FROM PUBLIC, anon, authenticated;
        CREATE INDEX client_verifications_queue ON wakeelnow.client_verifications (state, submitted_at, user_id)
    """)


def downgrade():
    raise RuntimeError("Downgrade would discard client verification decisions.")
