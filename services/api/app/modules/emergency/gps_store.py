from datetime import timedelta
from uuid import uuid4

from fastapi import HTTPException
from sqlalchemy import text

from app.modules.emergency import service
from app.modules.emergency.gps_types import GpsPosition


def require_consent(db, key):
    if not db.scalar(text("""
        SELECT tracking_confirmed_at IS NOT NULL FROM wakeelnow.urgent_meetings WHERE request_id=:id
    """), {"id": key}):
        raise HTTPException(409, "GPS_CLIENT_CONSENT_REQUIRED")


def announce(db, row, version=None):
    if version is None:
        version = db.scalar(text("SELECT nextval('wakeelnow.urgent_position_versions')"))
    service.publish(db, row, event="position", version=version)


def current(db, key):
    data = db.execute(text("""
        SELECT latitude,longitude,observed_at AS "observedAt",accuracy_m AS "accuracyM",
               observed_at+interval '5 minutes' AS "expiresAt",allow_routing AS "allowRouting",version
        FROM wakeelnow.urgent_positions
        WHERE request_id=:id AND observed_at>clock_timestamp()-interval '5 minutes'
    """), {"id": key}).mappings().one_or_none()
    return GpsPosition(**data) if data else None


def confirm(db, row):
    changed = db.execute(text("""
        UPDATE wakeelnow.urgent_meetings SET tracking_confirmed_at=clock_timestamp()
        WHERE request_id=:id AND tracking_confirmed_at IS NULL
    """), {"id": row.id})
    if changed.rowcount:
        service.seed_trip_position(db, row)
        announce(db, row)


def clear_stale(db, key):
    db.execute(text("""
        DELETE FROM wakeelnow.urgent_positions
        WHERE request_id=:id AND captured_at<=clock_timestamp()-interval '15 minutes'
    """), {"id": key})
    db.execute(text("""
        UPDATE wakeelnow.urgent_positions SET latitude=NULL,longitude=NULL,accuracy_m=NULL,observed_at=NULL
        WHERE request_id=:id AND observed_at<=clock_timestamp()-interval '5 minutes'
    """), {"id": key})


def purge_stale_positions(db):
    db.execute(text("""
        DELETE FROM wakeelnow.urgent_positions
        WHERE captured_at<=clock_timestamp()-interval '15 minutes'
    """))
    db.execute(text("""
        UPDATE wakeelnow.urgent_positions SET latitude=NULL,longitude=NULL,accuracy_m=NULL,observed_at=NULL
        WHERE observed_at<=clock_timestamp()-interval '5 minutes'
    """))
    db.commit()


def start(db, row, routing):
    sharing = uuid4()
    version = db.scalar(text("""
        INSERT INTO wakeelnow.urgent_positions(request_id,sharing_id,allow_routing,version)
        VALUES (:id,:sharing,:routing,nextval('wakeelnow.urgent_position_versions'))
        ON CONFLICT (request_id) DO UPDATE SET sharing_id=excluded.sharing_id,
          allow_routing=excluded.allow_routing,
          captured_at=CASE
            WHEN wakeelnow.urgent_positions.observed_at IS NULL THEN clock_timestamp()
            ELSE clock_timestamp() - interval '5 seconds'
          END,
          latitude=COALESCE(wakeelnow.urgent_positions.latitude, excluded.latitude),
          longitude=COALESCE(wakeelnow.urgent_positions.longitude, excluded.longitude),
          observed_at=COALESCE(wakeelnow.urgent_positions.observed_at, excluded.observed_at),
          accuracy_m=COALESCE(wakeelnow.urgent_positions.accuracy_m, excluded.accuracy_m),
          version=excluded.version
        RETURNING version
    """), {"id": row.id, "sharing": sharing, "routing": routing})
    announce(db, row, version)
    return sharing


def sample(db, row, data):
    now = service.clock(db)
    if not now-timedelta(seconds=60) <= data.observedAt <= now+timedelta(seconds=15):
        raise HTTPException(422, "GPS_SAMPLE_STALE")
    last = db.execute(text("""
        SELECT observed_at,captured_at FROM wakeelnow.urgent_positions
        WHERE request_id=:id AND sharing_id=:sharing
    """), {"id": row.id, "sharing": data.sharingId}).one_or_none()
    if last is None or now-last.captured_at >= timedelta(minutes=15):
        raise HTTPException(409, "GPS_SHARING_ENDED")
    if last.observed_at is not None and (
        data.observedAt <= last.observed_at or now-last.captured_at < timedelta(seconds=3)
    ):
        return
    version = db.scalar(text("""
        UPDATE wakeelnow.urgent_positions SET latitude=:lat,longitude=:lon,accuracy_m=:accuracy,
          observed_at=:observed,captured_at=clock_timestamp(),version=nextval('wakeelnow.urgent_position_versions')
        WHERE request_id=:id RETURNING version
    """), {"id": row.id, "lat": round(data.latitude, 5), "lon": round(data.longitude, 5),
           "accuracy": round(data.accuracyM), "observed": min(data.observedAt,now)})
    announce(db, row, version)


def stop(db, row, sharing):
    result = db.execute(text("""
        DELETE FROM wakeelnow.urgent_positions WHERE request_id=:id AND sharing_id=:sharing
    """), {"id": row.id, "sharing": sharing})
    if result.rowcount:
        announce(db, row)


def stop_actor(db, actor):
    service.lock(db, actor)
    rows = db.execute(text("""
        DELETE FROM wakeelnow.urgent_positions p USING wakeelnow.urgent_requests r
        WHERE p.request_id=r.id AND r.lawyer_id=:actor
        RETURNING r.id,r.client_id,r.lawyer_id
    """), {"actor": actor}).all()
    for row in rows:
        announce(db, row)
