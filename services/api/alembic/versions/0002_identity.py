"""Create private application identity tables.

Revision ID: 0002_identity
Revises: 0001_baseline
"""

from alembic import op

revision = "0002_identity"
down_revision = "0001_baseline"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        CREATE TABLE wakeelnow.user_profiles (
            id uuid PRIMARY KEY REFERENCES auth.users(id),
            display_name text CHECK (length(btrim(display_name)) BETWEEN 1 AND 100),
            contact_preferences text[] NOT NULL DEFAULT '{}',
            status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED')),
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    op.execute("""
        CREATE TABLE wakeelnow.client_profiles (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id uuid NOT NULL UNIQUE REFERENCES wakeelnow.user_profiles(id),
            city text NOT NULL CHECK (length(btrim(city)) BETWEEN 1 AND 100),
            language text NOT NULL CHECK (language IN ('en', 'ur')),
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    op.execute("""
        CREATE TABLE wakeelnow.user_roles (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
            role text NOT NULL CHECK (role IN ('client', 'lawyer', 'reviewer', 'admin')),
            scope text NOT NULL DEFAULT 'self',
            granted_by uuid REFERENCES wakeelnow.user_profiles(id),
            effective_at timestamptz NOT NULL DEFAULT now(),
            revoked_at timestamptz CHECK (revoked_at >= effective_at),
            CHECK (
                (role = 'client' AND scope = 'self') OR
                (role <> 'client' AND granted_by IS NOT NULL AND granted_by <> user_id)
            )
        )
    """)
    op.execute("""
        CREATE UNIQUE INDEX user_roles_active_grant
        ON wakeelnow.user_roles (user_id, role, scope) WHERE revoked_at IS NULL
    """)
    op.execute("CREATE INDEX user_roles_user_id ON wakeelnow.user_roles (user_id)")
    op.execute("CREATE INDEX user_roles_granted_by ON wakeelnow.user_roles (granted_by)")
    op.execute("""
        CREATE TABLE wakeelnow.user_consents (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
            purpose text NOT NULL CHECK (purpose IN ('TERMS')),
            policy_version text NOT NULL,
            granted boolean NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now(),
            version integer NOT NULL DEFAULT 1 CHECK (version > 0),
            UNIQUE (user_id, purpose, policy_version)
        )
    """)
    op.execute("""
        CREATE TABLE wakeelnow.account_restrictions (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
            actor_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
            scope text NOT NULL CHECK (scope IN ('ACCOUNT', 'BOOKINGS')),
            reason text NOT NULL CHECK (length(btrim(reason)) BETWEEN 1 AND 500),
            starts_at timestamptz NOT NULL DEFAULT now(),
            ends_at timestamptz CHECK (ends_at > starts_at),
            revoked_at timestamptz,
            created_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    op.execute("CREATE INDEX account_restrictions_active ON wakeelnow.account_restrictions (user_id, scope, starts_at) WHERE revoked_at IS NULL")
    op.execute("CREATE INDEX account_restrictions_actor_id ON wakeelnow.account_restrictions (actor_id)")
    for name in ("user_profiles", "client_profiles", "user_roles", "user_consents", "account_restrictions"):
        op.execute(f"ALTER TABLE wakeelnow.{name} ENABLE ROW LEVEL SECURITY")
        op.execute(f"REVOKE ALL ON TABLE wakeelnow.{name} FROM PUBLIC, anon, authenticated")


def downgrade():
    raise RuntimeError("Use a reviewed forward migration that preserves application identity data.")
