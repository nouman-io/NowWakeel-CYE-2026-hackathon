"""Add optional client-owned contact and address details."""

from alembic import op

revision = "0016_client_profile_details"
down_revision = "0015_demo_lawyer"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        ALTER TABLE wakeelnow.client_profiles
          ADD COLUMN mobile_number text CHECK (mobile_number ~ '^[+][1-9][0-9]{7,14}$'),
          ADD COLUMN district varchar(100),
          ADD COLUMN province varchar(100),
          ADD COLUMN street_address varchar(220),
          ADD COLUMN postal_code text CHECK (postal_code ~ '^[0-9]{5}$'),
          ADD COLUMN cnic_last4 text CHECK (cnic_last4 ~ '^[0-9]{4}$')
    """)


def downgrade():
    raise RuntimeError("Removing client profile columns requires a reviewed data migration.")
