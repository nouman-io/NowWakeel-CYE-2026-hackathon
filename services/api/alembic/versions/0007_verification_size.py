"""Raise the private verification document size limit to 10 MiB."""

from alembic import op

revision = "0007_verification_size"
down_revision = "0006_urgent"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        ALTER TABLE wakeelnow.verification_documents
        DROP CONSTRAINT verification_documents_byte_count_check,
        ADD CONSTRAINT verification_documents_byte_count_check
            CHECK (byte_count BETWEEN 1 AND 10485760)
    """)


def downgrade():
    op.execute("""
        ALTER TABLE wakeelnow.verification_documents
        DROP CONSTRAINT verification_documents_byte_count_check,
        ADD CONSTRAINT verification_documents_byte_count_check
            CHECK (byte_count BETWEEN 1 AND 5242880)
    """)
