"""Expand the advocate registration dossier."""

from alembic import op

revision = "0017_lawyer_dossier"
down_revision = "0016_client_profile_details"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        ALTER TABLE wakeelnow.verification_documents
            DROP CONSTRAINT verification_documents_kind_check,
            ADD CHECK (kind IN ('IDENTITY', 'BAR_CARD', 'CNIC_FRONT', 'CNIC_BACK', 'BAR_ENROLLMENT', 'PROFESSIONAL_PORTRAIT', 'SUPERIOR_COURT_SANAD', 'CHAMBER_ADDRESS_PROOF', 'TAXPAYER_CERTIFICATE'));
        ALTER TABLE wakeelnow.verification_applications ADD COLUMN attested_at timestamptz;
        ALTER TABLE wakeelnow.lawyer_profiles
            ADD COLUMN professional_designation text,
            ADD COLUMN chamber_address text,
            ADD COLUMN chamber_phone text,
            ADD COLUMN whatsapp text,
            ADD COLUMN practice_languages text[],
            ADD COLUMN consultation_modes text[];
        ALTER TABLE wakeelnow.professional_credentials
            ADD COLUMN high_court_date date,
            ADD COLUMN supreme_court_date date,
            ADD COLUMN bar_membership text,
            ADD COLUMN ntn text;
    """)


def downgrade():
    raise RuntimeError("Downgrade would discard advocate dossiers and uploaded evidence.")
