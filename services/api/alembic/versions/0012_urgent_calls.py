"""Add participant-only emergency call sessions and short-lived signaling."""
from alembic import op

revision = "0012_urgent_calls"
down_revision = "0011_live_gps"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        CREATE TABLE wakeelnow.urgent_calls (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            request_id uuid NOT NULL REFERENCES wakeelnow.urgent_requests(id),
            caller_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
            recipient_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
            attempt_id uuid NOT NULL,
            mode text NOT NULL CHECK (mode IN ('voice','video')),
            state text NOT NULL CHECK (state IN ('ringing','connecting','connected','reconnecting','rejected','missed','failed','ended')),
            version integer NOT NULL DEFAULT 1,
            created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
            accepted_at timestamptz,
            ended_at timestamptz,
            expires_at timestamptz NOT NULL,
            caller_connected boolean NOT NULL DEFAULT false,
            recipient_connected boolean NOT NULL DEFAULT false,
            CHECK (caller_id<>recipient_id),
            UNIQUE(request_id,caller_id,attempt_id)
        );
        CREATE UNIQUE INDEX urgent_active_call ON wakeelnow.urgent_calls(request_id)
          WHERE ended_at IS NULL;
        CREATE INDEX urgent_call_history ON wakeelnow.urgent_calls(request_id,created_at DESC);
        CREATE TABLE wakeelnow.urgent_call_signals (
            cursor bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            call_id uuid NOT NULL REFERENCES wakeelnow.urgent_calls(id) ON DELETE CASCADE,
            sender_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
            message_id uuid NOT NULL,
            kind text NOT NULL CHECK (kind IN ('offer','answer','ice')),
            payload text NOT NULL CHECK (octet_length(payload)<=32768),
            created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
            UNIQUE(call_id,sender_id,message_id)
        );
        CREATE INDEX urgent_call_signal_cursor ON wakeelnow.urgent_call_signals(call_id,cursor);
        ALTER TABLE wakeelnow.urgent_calls ENABLE ROW LEVEL SECURITY;
        ALTER TABLE wakeelnow.urgent_call_signals ENABLE ROW LEVEL SECURITY;
        REVOKE ALL ON wakeelnow.urgent_calls,wakeelnow.urgent_call_signals FROM PUBLIC,anon,authenticated;
        REVOKE ALL ON SEQUENCE wakeelnow.urgent_call_signals_cursor_seq FROM PUBLIC,anon,authenticated
    """)


def downgrade():
    raise RuntimeError("Use a reviewed forward migration to retain call history.")
