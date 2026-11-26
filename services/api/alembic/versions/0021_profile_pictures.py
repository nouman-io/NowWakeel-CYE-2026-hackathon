"""Store one private, normalized profile picture per account."""

from alembic import op

revision = "0021_profile_pictures"
down_revision = "0020_urgent_indrive_dispatch"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        CREATE TABLE wakeelnow.profile_pictures (
            user_id uuid PRIMARY KEY REFERENCES wakeelnow.user_profiles(id) ON DELETE CASCADE,
            image bytea NOT NULL CHECK (octet_length(image) BETWEEN 1 AND 524288)
        );
        ALTER TABLE wakeelnow.profile_pictures ENABLE ROW LEVEL SECURITY;
        REVOKE ALL ON wakeelnow.profile_pictures FROM PUBLIC, anon, authenticated;
    """)


def downgrade():
    op.execute("DROP TABLE wakeelnow.profile_pictures")
