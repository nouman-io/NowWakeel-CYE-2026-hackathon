"""Authorize and deliver urgent invalidations only while the participant has access."""

from alembic import op

revision = "0009_urgent_realtime"
down_revision = "0008_verification_size"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        CREATE FUNCTION wakeelnow.urgent_realtime_allowed(actor uuid)
        RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
        AS $fn$
            SELECT EXISTS (
                SELECT 1 FROM wakeelnow.user_profiles p
                WHERE p.id = actor AND p.status <> 'SUSPENDED'
                  AND NOT EXISTS (
                      SELECT 1 FROM wakeelnow.account_restrictions r
                      WHERE r.user_id = p.id AND r.scope = 'ACCOUNT'
                        AND r.revoked_at IS NULL AND r.starts_at <= now()
                        AND (r.ends_at IS NULL OR r.ends_at > now())
                  )
            )
        $fn$;
        REVOKE ALL ON FUNCTION wakeelnow.urgent_realtime_allowed(uuid) FROM PUBLIC, anon, authenticated;
    """)
    op.execute("""
        CREATE FUNCTION wakeelnow.urgent_realtime_self()
        RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
        AS $fn$ SELECT wakeelnow.urgent_realtime_allowed(auth.uid()) $fn$;
        REVOKE ALL ON FUNCTION wakeelnow.urgent_realtime_self() FROM PUBLIC, anon, authenticated;
        GRANT EXECUTE ON FUNCTION wakeelnow.urgent_realtime_self() TO authenticated;
    """)
    op.execute("""
        DO $policy$ BEGIN
          IF to_regclass('realtime.messages') IS NOT NULL THEN
            EXECUTE 'ALTER POLICY wakeelnow_urgent_participant_receive ON realtime.messages USING (
              extension = ''broadcast'' AND (SELECT realtime.topic()) =
                ''wakeelnow:urgent:'' || (SELECT auth.uid())::text
              AND (SELECT wakeelnow.urgent_realtime_self())
            )';
          END IF;
        END $policy$
    """)


def downgrade():
    raise RuntimeError("Use a reviewed forward migration to preserve private channel authorization.")
