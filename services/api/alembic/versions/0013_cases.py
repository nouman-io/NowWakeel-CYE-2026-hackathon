"""Shared case workspace for eligible planned and urgent engagements."""
from alembic import op

revision = "0013_cases"
down_revision = "0012_urgent_calls"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        CREATE TABLE wakeelnow.cases (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          booking_id uuid UNIQUE REFERENCES wakeelnow.planned_requests(id),
          urgent_id uuid UNIQUE REFERENCES wakeelnow.urgent_requests(id),
          client_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
          lawyer_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
          summary text NOT NULL,
          status text NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE','COMPLETED','CANCELLED')),
          created_at timestamptz NOT NULL DEFAULT now(),
          CHECK ((booking_id IS NULL) <> (urgent_id IS NULL)),
          CHECK (client_id<>lawyer_id)
        );
        CREATE INDEX cases_client ON wakeelnow.cases(client_id,created_at DESC,id);
        CREATE INDEX cases_lawyer ON wakeelnow.cases(lawyer_id,created_at DESC,id);
        CREATE TABLE wakeelnow.case_activity (
          id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          case_id uuid NOT NULL REFERENCES wakeelnow.cases(id),
          actor_id uuid REFERENCES wakeelnow.user_profiles(id),
          kind text NOT NULL,
          created_at timestamptz NOT NULL DEFAULT clock_timestamp()
        );
        CREATE INDEX case_activity_case ON wakeelnow.case_activity(case_id,id DESC);
        CREATE TABLE wakeelnow.case_messages (
          id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          case_id uuid NOT NULL REFERENCES wakeelnow.cases(id),
          sender_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
          operation_id uuid NOT NULL,
          body text NOT NULL CHECK(length(body) BETWEEN 1 AND 4000),
          created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
          read_at timestamptz,
          UNIQUE(case_id,sender_id,operation_id)
        );
        CREATE INDEX case_messages_case ON wakeelnow.case_messages(case_id,id DESC);
        CREATE TABLE wakeelnow.case_documents (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          case_id uuid NOT NULL REFERENCES wakeelnow.cases(id),
          owner_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
          filename text NOT NULL CHECK(length(filename) BETWEEN 1 AND 180),
          mime text NOT NULL CHECK(mime IN ('application/pdf','image/jpeg','image/png')),
          byte_count integer NOT NULL CHECK(byte_count BETWEEN 1 AND 20971520),
          sha256 text NOT NULL CHECK(sha256 ~ '^[0-9a-f]{64}$'),
          created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
          removed_at timestamptz
        );
        CREATE INDEX case_documents_case ON wakeelnow.case_documents(case_id,created_at DESC);
        CREATE TABLE wakeelnow.case_notifications (
          id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          owner_id uuid NOT NULL REFERENCES wakeelnow.user_profiles(id),
          activity_id bigint NOT NULL REFERENCES wakeelnow.case_activity(id),
          read_at timestamptz,
          UNIQUE(owner_id,activity_id)
        );
        CREATE INDEX case_notifications_owner ON wakeelnow.case_notifications(owner_id,id DESC);
    """)
    for table in ("cases", "case_activity", "case_messages", "case_documents", "case_notifications"):
        op.execute(f"ALTER TABLE wakeelnow.{table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"REVOKE ALL ON wakeelnow.{table} FROM PUBLIC, anon, authenticated")
    op.execute("""
        CREATE FUNCTION wakeelnow.case_event(key uuid, event_kind text, actor uuid DEFAULT NULL)
        RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
        DECLARE entry bigint;
        BEGIN
          INSERT INTO wakeelnow.case_activity(case_id,actor_id,kind)
            VALUES(key,actor,event_kind) RETURNING id INTO entry;
          INSERT INTO wakeelnow.case_notifications(owner_id,activity_id)
            SELECT participant,entry FROM wakeelnow.cases c,
              LATERAL unnest(ARRAY[c.client_id,c.lawyer_id]) AS participant
            WHERE c.id=key AND participant IS DISTINCT FROM actor;
          IF to_regprocedure('realtime.send(jsonb,text,text,boolean)') IS NOT NULL THEN
            BEGIN
              PERFORM realtime.send(jsonb_build_object('requestId',key,'version',entry),'case',
                'wakeelnow:urgent:' || participant::text,true)
              FROM wakeelnow.cases c, LATERAL unnest(ARRAY[c.client_id,c.lawyer_id]) AS participant
              WHERE c.id=key AND wakeelnow.urgent_realtime_allowed(participant);
            EXCEPTION WHEN OTHERS THEN
              NULL;
            END;
          END IF;
        END $$;
        REVOKE ALL ON FUNCTION wakeelnow.case_event(uuid,text,uuid) FROM PUBLIC,anon,authenticated;
        CREATE FUNCTION wakeelnow.case_status_event() RETURNS trigger
        LANGUAGE plpgsql SET search_path='' AS $$
        BEGIN
          IF TG_OP='INSERT' THEN
            PERFORM wakeelnow.case_event(NEW.id,'CASE_CREATED');
          ELSIF NEW.status<>OLD.status THEN
            PERFORM wakeelnow.case_event(NEW.id,'CASE_'||NEW.status);
          END IF;
          RETURN NEW;
        END $$;
        CREATE TRIGGER case_status_event AFTER INSERT OR UPDATE OF status ON wakeelnow.cases
          FOR EACH ROW EXECUTE FUNCTION wakeelnow.case_status_event();
        CREATE FUNCTION wakeelnow.sync_engagement_case() RETURNS trigger
        LANGUAGE plpgsql SET search_path='' AS $$
        DECLARE case_key uuid;
        BEGIN
          IF TG_TABLE_NAME='planned_requests' THEN
            IF NEW.state IN ('ACTIVE','COMPLETED') AND NEW.payment_status IN ('NOT_REQUIRED','VERIFIED') THEN
              INSERT INTO wakeelnow.cases(booking_id,client_id,lawyer_id,summary,status)
              VALUES(NEW.id,NEW.client_id,NEW.lawyer_id,NEW.brief,NEW.state)
              ON CONFLICT(booking_id) DO NOTHING;
            END IF;
            SELECT id INTO case_key FROM wakeelnow.cases WHERE booking_id=NEW.id;
            IF case_key IS NOT NULL AND TG_OP='UPDATE' THEN
              IF (NEW.starts_at,NEW.ends_at,NEW.state) IS DISTINCT FROM (OLD.starts_at,OLD.ends_at,OLD.state)
                AND (NEW.starts_at<>OLD.starts_at OR NEW.ends_at<>OLD.ends_at OR NEW.state IN ('CANCELLED','COMPLETED')) THEN
                PERFORM wakeelnow.case_event(case_key,'APPOINTMENT_UPDATED');
              END IF;
            END IF;
          ELSE
            IF NEW.state IN ('ACTIVE','COMPLETED') THEN
              INSERT INTO wakeelnow.cases(urgent_id,client_id,lawyer_id,summary,status)
              VALUES(NEW.id,NEW.client_id,NEW.lawyer_id,NEW.situation,NEW.state)
              ON CONFLICT(urgent_id) DO NOTHING;
            END IF;
            SELECT id INTO case_key FROM wakeelnow.cases WHERE urgent_id=NEW.id;
          END IF;
          IF NEW.state IN ('CANCELLED','COMPLETED') THEN
            UPDATE wakeelnow.cases SET status=NEW.state WHERE id=case_key
              AND (status='ACTIVE' OR NEW.state='CANCELLED');
          END IF;
          RETURN NEW;
        END $$;
        CREATE TRIGGER planned_case_sync AFTER INSERT OR UPDATE OF state,payment_status,starts_at,ends_at
          ON wakeelnow.planned_requests FOR EACH ROW EXECUTE FUNCTION wakeelnow.sync_engagement_case();
        CREATE TRIGGER urgent_case_sync AFTER INSERT OR UPDATE OF state ON wakeelnow.urgent_requests
          FOR EACH ROW EXECUTE FUNCTION wakeelnow.sync_engagement_case();
        INSERT INTO wakeelnow.cases(booking_id,client_id,lawyer_id,summary,status)
          SELECT id,client_id,lawyer_id,brief,state FROM wakeelnow.planned_requests
           WHERE state IN ('ACTIVE','COMPLETED') AND payment_status IN ('NOT_REQUIRED','VERIFIED');
        INSERT INTO wakeelnow.cases(urgent_id,client_id,lawyer_id,summary,status)
          SELECT id,client_id,lawyer_id,situation,state FROM wakeelnow.urgent_requests
           WHERE state IN ('ACTIVE','COMPLETED');
    """)


def downgrade():
    raise RuntimeError("Use a reviewed forward migration to preserve case records.")
