from datetime import timedelta
from hashlib import sha256

from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.modules.catalog.service import DISPLAY_NAME, OFFERING_FIELDS, approved_owner, eligibility_sql
from app.modules.emergency import rules
from app.modules.emergency.types import IntakeView, RequestView

REQUEST = "SELECT * FROM wakeelnow.urgent_requests"
RADAR_LIMIT = 50


def clock(db):
    return db.scalar(text("SELECT clock_timestamp()"))


def lock(db, lawyer):
    db.execute(text("SELECT id FROM wakeelnow.user_profiles WHERE id=:id FOR UPDATE"), {"id":lawyer})


def intake(db, owner, key, lock_row=False):
    row = db.execute(text(
        "SELECT * FROM wakeelnow.urgent_intakes WHERE id=:id AND client_id=:owner"
        + (" FOR UPDATE" if lock_row else "")
    ), {"id":key,"owner":owner}).mappings().one_or_none()
    if not row:
        raise HTTPException(404,"URGENT_INTAKE_NOT_FOUND")
    return row


def intake_view(row):
    return IntakeView(
        id=row.id,category=row.category,situation=row.situation,mode=row.mode,city=row.city,
        district=row.district,address=row.address,
        latitude=float(row.latitude) if row.latitude is not None else None,
        longitude=float(row.longitude) if row.longitude is not None else None,
        searchLatitude=float(row.search_latitude) if getattr(row, "search_latitude", None) is not None else None,
        searchLongitude=float(row.search_longitude) if getattr(row, "search_longitude", None) is not None else None,
        radiusKm=getattr(row, "radius_km", 10) or 10,
        offeredAmountMinor=getattr(row, "offered_amount_minor", None),
        shareLocation=row.share_location,allowRouting=row.allow_routing,version=row.version,state=row.state,
        broadcastState=getattr(row, "broadcast_state", "IDLE") or "IDLE",
        broadcastExpiresAt=getattr(row, "broadcast_expires_at", None),
    )


def save_intake(db, owner, data, key=None):
    params = {"owner":owner,"id":key,**data.model_dump()}
    if key is None:
        limited = db.scalar(text("""
            SELECT count(*)>=12 FROM wakeelnow.urgent_intakes
            WHERE client_id=:owner AND created_at>clock_timestamp()-interval '1 minute'
        """), params)
        if limited:
            raise HTTPException(429,"URGENT_RATE_LIMIT")
        row = db.execute(text("""
            INSERT INTO wakeelnow.urgent_intakes
                (client_id,category,situation,mode,city,district,address,latitude,longitude,
                 search_latitude,search_longitude,radius_km,offered_amount_minor,share_location,allow_routing,
                 state,broadcast_state,broadcast_expires_at)
            VALUES (:owner,:category,:situation,:mode,:city,:district,:address,:latitude,:longitude,
                    :searchLatitude,:searchLongitude,:radiusKm,:offeredAmountMinor,:shareLocation,:allowRouting,
                    'SEARCHING','BROADCASTING',clock_timestamp()+interval '5 minutes')
            RETURNING *
        """), params).mappings().one()
    else:
        row = intake(db,owner,key,True)
        if row.version != data.version or db.scalar(text("""
            SELECT EXISTS(SELECT 1 FROM wakeelnow.urgent_requests WHERE intake_id=:id
                AND (state='ACTIVE' OR (state='PENDING_ACCEPTANCE' AND expires_at>clock_timestamp())))
        """), params):
            raise HTTPException(409,"URGENT_INTAKE_CONFLICT")
        db.execute(text("""
            UPDATE wakeelnow.urgent_broadcast_offers SET state='CLOSED',version=version+1,updated_at=clock_timestamp()
            WHERE intake_id=:id AND state='PENDING'
        """), {"id": key})
        row = db.execute(text("""
            UPDATE wakeelnow.urgent_intakes SET category=:category,situation=:situation,mode=:mode,city=:city,
                district=:district,address=:address,latitude=:latitude,longitude=:longitude,
                search_latitude=:searchLatitude,search_longitude=:searchLongitude,radius_km=:radiusKm,
                offered_amount_minor=:offeredAmountMinor,share_location=:shareLocation,allow_routing=:allowRouting,
                state='SEARCHING',broadcast_state='BROADCASTING',
                broadcast_expires_at=clock_timestamp()+interval '5 minutes',version=version+1
            WHERE id=:id RETURNING *
        """), params).mappings().one()
    matched = candidates(db, row)
    lawyer_ids = list({item["lawyerId"] for item in matched})
    if lawyer_ids:
        notify_users(db, lawyer_ids, row.id, row.version)
    return row


def notify_users(db, users, request_id, version, *, event="refresh"):
    try:
        with db.begin_nested():
            if db.scalar(text("SELECT to_regprocedure('realtime.send(jsonb,text,text,boolean)') IS NOT NULL")):
                for user in users:
                    db.execute(text("""
                        SELECT realtime.send(
                            jsonb_build_object('requestId', CAST(:request AS text), 'version', CAST(:version AS bigint)),
                            :event, :topic, true
                        )
                        WHERE wakeelnow.urgent_realtime_allowed(:user)
                    """), {"topic":f"wakeelnow:urgent:{user}", "request":request_id,
                           "version":version, "user":user, "event":event})
    except SQLAlchemyError:
        # Persisted history is authoritative when Realtime is unavailable.
        pass


def publish(db, row, *, event="refresh", version=None):
    try:
        with db.begin_nested():
            if db.scalar(text("SELECT to_regprocedure('realtime.send(jsonb,text,text,boolean)') IS NOT NULL")):
                for user in (row.client_id,row.lawyer_id):
                    db.execute(text("""
                        SELECT realtime.send(
                            jsonb_build_object('requestId', CAST(:request AS text), 'version', CAST(:version AS bigint)),
                            :event, :topic, true
                        )
                        WHERE wakeelnow.urgent_realtime_allowed(:user)
                    """), {"topic":f"wakeelnow:urgent:{user}", "request":row.id,
                           "version":row.version if version is None else version, "user":user, "event":event})
    except SQLAlchemyError:
        # Persisted history is authoritative when Realtime is unavailable.
        pass


def record(db, row, event, actor, version=None):
    db.execute(text("""
        INSERT INTO wakeelnow.urgent_history(request_id,version,event,actor_id)
        VALUES (:id,:version,:event,:actor)
    """), {"id":row.id,"version":version if version is not None else row.version,"event":event,"actor":actor})


def clear_position(db, key):
    db.execute(text("DELETE FROM wakeelnow.urgent_positions WHERE request_id=:id"), {"id": key})


def jump(db, row, state, actor, emit=True):
    rules.transition(row.state,state)
    row = db.execute(text("""
        UPDATE wakeelnow.urgent_requests SET state=:state,version=version+1
        WHERE id=:id RETURNING *
    """), {"id":row.id,"state":state}).mappings().one()
    record(db,row,state,actor)
    if row.mode == "ON_SITE" and state in {"COMPLETED", "CANCELLED"}:
        clear_position(db, row.id)
    if emit:
        publish(db,row)
    return row


def request_row(db,key,owner,write=False):
    row = db.execute(text(REQUEST+" WHERE id=:id AND (client_id=:owner OR lawyer_id=:owner)"),
                     {"id":key,"owner":owner}).mappings().one_or_none()
    if not row:
        raise HTTPException(404,"URGENT_REQUEST_NOT_FOUND")
    if not write:
        return row
    lock(db,row.lawyer_id)
    return db.execute(text(REQUEST+" WHERE id=:id FOR UPDATE"), {"id":key}).mappings().one()


def expire(db,row):
    if row.state=="PENDING_ACCEPTANCE" and row.expires_at <= clock(db):
        return jump(db,row,"EXPIRED",None)
    return row


HAVERSINE_KM = """
    round((6371.0 * acos(LEAST(1.0, GREATEST(-1.0,
        cos(radians(:searchLat)) * cos(radians(h.latitude::double precision)) *
        cos(radians(h.longitude::double precision) - radians(:searchLon)) +
        sin(radians(:searchLat)) * sin(radians(h.latitude::double precision))
    ))))::numeric, 2)::double precision
"""


def candidates(db, intake_row, lawyer=None, service=None, exclude=None):
    s_lat = getattr(intake_row, "search_latitude", None)
    s_lon = getattr(intake_row, "search_longitude", None)
    radius_km = getattr(intake_row, "radius_km", None) or 10
    use_geo = s_lat is not None and s_lon is not None
    area_match = (
        "(EXISTS(SELECT 1 FROM unnest(o.coverage) x WHERE lower(x) IN (lower(:city), lower(COALESCE(:district, :city)))) "
        "OR lower(p.jurisdiction) IN (lower(:city), lower(COALESCE(:district, :city))) "
        "OR lower(p.city) IN (lower(:city), lower(COALESCE(:district, :city))))"
    )
    geo_filter = (
        f"AND ("
        f"(h.latitude IS NOT NULL AND h.longitude IS NOT NULL "
        f"AND h.location_updated_at>clock_timestamp()-interval '5 minutes' "
        f"AND {HAVERSINE_KM} <= :radiusKm) "
        f"OR ((h.latitude IS NULL OR h.location_updated_at IS NULL OR h.location_updated_at<=clock_timestamp()-interval '5 minutes') "
        f"AND {area_match})"
        f")"
        if use_geo else
        f"AND {area_match}"
    )
    distance_col = (
        f"CASE WHEN h.latitude IS NOT NULL AND h.longitude IS NOT NULL "
        f"AND h.location_updated_at>clock_timestamp()-interval '5 minutes' "
        f"THEN {HAVERSINE_KM} ELSE NULL END"
        if use_geo else "CAST(NULL AS double precision)"
    )
    rows = db.execute(text(f"""
        WITH eligible AS (SELECT p.user_id,{DISPLAY_NAME} AS full_name,p.city,p.jurisdiction,p.practice_areas
    """ + eligibility_sql(db) + f"""), offerings AS (
    """ + OFFERING_FIELDS + f"""
          JOIN eligible p ON p.user_id=o.lawyer_id
          LEFT JOIN wakeelnow.urgent_category_areas c ON c.area_id=a.id AND c.category=:category
          JOIN wakeelnow.urgent_preferences u ON u.lawyer_id=p.user_id AND u.accepting
          JOIN wakeelnow.urgent_presence h ON h.lawyer_id=p.user_id
          WHERE o.published AND p.user_id<>:client
          AND p.user_id=COALESCE(CAST(:lawyer AS uuid),p.user_id)
          AND o.id=COALESCE(CAST(:service AS uuid),o.id)
          AND :mode=ANY(u.modes) AND :category=ANY(u.categories)
          AND h.heartbeat_at>clock_timestamp()-interval '5 minutes'
          {geo_filter}
          AND NOT EXISTS (
              SELECT 1 FROM wakeelnow.urgent_requests r WHERE r.lawyer_id=p.user_id
               AND r.id IS DISTINCT FROM CAST(:exclude AS uuid)
               AND (r.state='ACTIVE' OR (r.state='PENDING_ACCEPTANCE' AND r.expires_at>clock_timestamp()))
          )
          AND NOT EXISTS (
              SELECT 1 FROM wakeelnow.planned_reservations v JOIN wakeelnow.planned_requests r ON r.id=v.request_id
               WHERE r.lawyer_id=p.user_id AND v.ends_at>clock_timestamp()
                 AND v.starts_at<clock_timestamp()+make_interval(mins=>o.duration_minutes)
                 AND (v.state='BOOKED' OR (v.state='HELD' AND v.expires_at>clock_timestamp()))
          )
        )
        SELECT DISTINCT ON (s.lawyer_id)
               o.id AS "serviceId",s.lawyer_id AS "lawyerId",p.full_name AS "displayName",
               o.name AS "serviceName",o."feeVersionId",o.scope,o."amountMinor",o.currency,o."durationMinutes",
               {distance_col} AS "distanceKm",
               CASE WHEN h.location_updated_at>clock_timestamp()-interval '5 minutes' THEN round(h.latitude, 4)::double precision ELSE NULL END AS "latitude",
               CASE WHEN h.location_updated_at>clock_timestamp()-interval '5 minutes' THEN round(h.longitude, 4)::double precision ELSE NULL END AS "longitude",
               COALESCE(h.location_updated_at>clock_timestamp()-interval '5 minutes' AND h.latitude IS NOT NULL, false) AS "locationFresh"
        FROM offerings o JOIN wakeelnow.service_offerings s ON s.id=o.id
        JOIN eligible p ON p.user_id=s.lawyer_id
        JOIN wakeelnow.urgent_presence h ON h.lawyer_id=s.lawyer_id
        LEFT JOIN wakeelnow.urgent_category_areas cat ON cat.area_id=s.area_id AND cat.category=:category
        ORDER BY s.lawyer_id, (cat.area_id IS NOT NULL) DESC, (:mode=ANY(o.modes)) DESC, o."amountMinor" ASC, o.id
    """), {"category":intake_row.category,"client":intake_row.client_id,"mode":intake_row.mode,
           "city":intake_row.city,"district":intake_row.district,"lawyer":lawyer,"service":service,
           "exclude":exclude,"searchLat":float(s_lat) if s_lat is not None else None,
           "searchLon":float(s_lon) if s_lon is not None else None,"radiusKm":radius_km}).mappings().all()
    items = [dict(row) for row in rows]
    items.sort(key=lambda item: (item["distanceKm"] is None, item["distanceKm"] or 0.0, item["amountMinor"], str(item["lawyerId"])))
    return items[:50]


def online_lawyers(db, client_id, *, latitude=None, longitude=None, radius_km=10, category=None, mode=None):
    use_geo = latitude is not None and longitude is not None
    distance_col = (
        f"CASE WHEN h.latitude IS NOT NULL AND h.longitude IS NOT NULL "
        f"AND h.location_updated_at>clock_timestamp()-interval '5 minutes' "
        f"THEN {HAVERSINE_KM} ELSE NULL END"
        if use_geo else "CAST(NULL AS double precision)"
    )
    geo_filter = (
        f"AND ((h.latitude IS NULL OR h.location_updated_at IS NULL OR h.location_updated_at<=clock_timestamp()-interval '5 minutes') "
        f"OR ({HAVERSINE_KM} <= :radiusKm))"
        if use_geo else ""
    )
    rows = db.execute(text(f"""
        WITH eligible AS (SELECT p.user_id,{DISPLAY_NAME} AS full_name,p.practice_areas
        """ + eligibility_sql(db) + f"""), offerings AS (
        """ + OFFERING_FIELDS + f"""
          JOIN eligible p ON p.user_id=o.lawyer_id
          JOIN wakeelnow.urgent_preferences u ON u.lawyer_id=p.user_id AND u.accepting
          JOIN wakeelnow.urgent_presence h ON h.lawyer_id=p.user_id
          WHERE o.published AND p.user_id<>:client
            AND h.heartbeat_at>clock_timestamp()-interval '5 minutes'
            AND h.latitude IS NOT NULL AND h.longitude IS NOT NULL
            AND h.location_updated_at>clock_timestamp()-interval '5 minutes'
            AND (CAST(:mode AS text) IS NULL OR :mode=ANY(u.modes))
            AND (CAST(:category AS text) IS NULL OR :category=ANY(u.categories))
            {geo_filter}
            AND NOT EXISTS (
                SELECT 1 FROM wakeelnow.urgent_requests r WHERE r.lawyer_id=p.user_id
                 AND (r.state='ACTIVE' OR (r.state='PENDING_ACCEPTANCE' AND r.expires_at>clock_timestamp()))
            )
        )
        SELECT DISTINCT ON (s.lawyer_id)
               s.lawyer_id AS "lawyerId",
               p.full_name AS "displayName",
               round(h.latitude, 4)::double precision AS "latitude",
               round(h.longitude, 4)::double precision AS "longitude",
               {distance_col} AS "distanceKm",
               true AS "locationFresh",
               o."amountMinor",
               o.name AS "serviceName"
        FROM offerings o
        JOIN wakeelnow.service_offerings s ON s.id=o.id
        JOIN eligible p ON p.user_id=s.lawyer_id
        JOIN wakeelnow.urgent_presence h ON h.lawyer_id=s.lawyer_id
        ORDER BY s.lawyer_id, o."amountMinor" ASC
        LIMIT 50
    """), {
        "client": client_id,
        "searchLat": float(latitude) if latitude is not None else None,
        "searchLon": float(longitude) if longitude is not None else None,
        "radiusKm": radius_km,
        "category": category,
        "mode": mode,
    }).mappings().all()
    items = [dict(r) for r in rows]
    items.sort(key=lambda item: (item["distanceKm"] is None, item["distanceKm"] or 0.0, str(item["lawyerId"])))
    return items


def create_request(db,user,key,data):
    row = intake(db,user.id,data.intakeId,True)
    digest = sha256(data.model_dump_json().encode()).hexdigest()
    prior = db.execute(text("""
        SELECT request_id,fingerprint FROM wakeelnow.urgent_attempts WHERE client_id=:client AND idempotency_key=:key
    """), {"client":user.id,"key":key}).mappings().one_or_none()
    if prior:
        if prior.fingerprint != digest:
            raise HTTPException(422,"IDEMPOTENCY_PAYLOAD_MISMATCH")
        return expire(db,request_row(db,prior.request_id,user.id,True))
    if row.state not in {"SEARCHING","LAWYER_SELECTED"} or row.version!=data.intakeVersion:
        raise HTTPException(409,"URGENT_INTAKE_CONFLICT")
    if db.scalar(text("""
        SELECT count(*)>=6 FROM wakeelnow.urgent_attempts WHERE client_id=:client
          AND created_at>clock_timestamp()-interval '5 minutes'
    """), {"client":user.id}):
        raise HTTPException(429,"URGENT_RATE_LIMIT")
    lock(db,data.lawyerId)
    past = db.execute(text(REQUEST+"""
        WHERE intake_id=:id AND state='PENDING_ACCEPTANCE' AND expires_at<=clock_timestamp() FOR UPDATE
    """), {"id":row.id}).mappings().all()
    for attempt in past:
        expire(db,attempt)
    choices = candidates(db,row,data.lawyerId,data.serviceId)
    if not choices or choices[0]["feeVersionId"] != data.feeVersionId:
        raise HTTPException(409,"URGENT_LAWYER_OR_QUOTE_UNAVAILABLE")
    choice = choices[0]
    result = db.execute(text("""
        INSERT INTO wakeelnow.urgent_requests
         (client_id,lawyer_id,intake_id,service_id,fee_version_id,service_name,scope,amount_minor,currency,
          duration_minutes,category,mode,city,district,situation,state,version,expires_at)
        VALUES (:client,:lawyer,:intake,:serviceId,:feeVersionId,:serviceName,:scope,:amountMinor,:currency,
          :durationMinutes,:category,:mode,:city,:district,:situation,'PENDING_ACCEPTANCE',4,
          clock_timestamp()+interval '3 minutes')
        ON CONFLICT (intake_id) WHERE state IN ('PENDING_ACCEPTANCE','ACCEPTED','CONFIRMED','ACTIVE')
        DO NOTHING RETURNING *
    """), {"client":user.id,"lawyer":data.lawyerId,"intake":row.id,"category":row.category,"mode":row.mode,
           "city":row.city,"district":row.district,"situation":row.situation,**choice}).mappings().one_or_none()
    if not result:
        raise HTTPException(409,"URGENT_OPEN_REQUEST")
    linked = db.execute(text("""
        INSERT INTO wakeelnow.urgent_attempts(request_id,client_id,idempotency_key,fingerprint)
        VALUES (:id,:client,:key,:digest) ON CONFLICT(client_id,idempotency_key) DO NOTHING
        RETURNING request_id
    """), {"id":result.id,"client":user.id,"key":key,"digest":digest}).scalar_one_or_none()
    if not linked:
        raise HTTPException(409,"URGENT_RETRY_IDEMPOTENCY_CONFLICT")
    if row.mode=="ON_SITE":
        db.execute(text("""
            INSERT INTO wakeelnow.urgent_meetings(request_id,address,latitude,longitude,allow_routing,tracking_confirmed_at)
            VALUES (:id,:address,:latitude,:longitude,:allow_routing,CASE WHEN :share_location THEN clock_timestamp() ELSE NULL END)
        """), {"id":result.id,"address":row.address,"latitude":row.latitude,"longitude":row.longitude,
               "allow_routing":row.allow_routing,"share_location":bool(row.share_location)})
    db.execute(text("UPDATE wakeelnow.urgent_intakes SET state='LAWYER_SELECTED' WHERE id=:id"), {"id":row.id})
    for index,state in enumerate(("DRAFT","SEARCHING","LAWYER_SELECTED","PENDING_ACCEPTANCE"),1):
        record(db,result,state,user.id,index)
    publish(db,result)
    return result


def accept(db,row,user):
    rules.transition(row.state,"ACCEPTED")
    if row.mode=="ON_SITE" and not db.scalar(text("""
        SELECT EXISTS(SELECT 1 FROM wakeelnow.urgent_meetings WHERE request_id=:id AND revoked_at IS NULL)
    """), {"id":row.id}):
        raise HTTPException(409,"URGENT_LOCATION_CONSENT_REQUIRED")
    if not candidates(db,row,row.lawyer_id,row.service_id,row.id):
        raise HTTPException(409,"URGENT_LAWYER_OR_QUOTE_UNAVAILABLE")
    stamp = clock(db)
    deadline = stamp+timedelta(minutes=row.duration_minutes)
    if db.scalar(text("""
        SELECT EXISTS(SELECT 1 FROM wakeelnow.planned_reservations v
            JOIN wakeelnow.planned_requests r ON r.id=v.request_id
            WHERE r.lawyer_id=:lawyer AND v.ends_at>:stamp AND v.starts_at<:deadline
              AND (v.state='BOOKED' OR (v.state='HELD' AND v.expires_at>:stamp)))
    """), {"lawyer":row.lawyer_id,"stamp":stamp,"deadline":deadline}):
        raise HTTPException(409,"URGENT_LAWYER_BUSY")
    db.execute(text("""
        UPDATE wakeelnow.urgent_requests SET accepted_at=:stamp,capacity_ends_at=:deadline WHERE id=:id
    """), {"id":row.id,"stamp":stamp,"deadline":deadline})
    row=jump(db,row,"ACCEPTED",user,False)
    row=jump(db,row,"CONFIRMED",user,False)
    row=jump(db,row,"ACTIVE",user,False)
    if row.mode=="ON_SITE":
        db.execute(text("""
            UPDATE wakeelnow.urgent_meetings
            SET tracking_confirmed_at=COALESCE(tracking_confirmed_at, clock_timestamp())
            WHERE request_id=:id AND revoked_at IS NULL
        """), {"id": row.id})
        save_progress(db,row,user,"PREPARING")
        seed_trip_position(db,row)
    publish(db,row)
    return row


CITY_FALLBACK_COORDS: dict[str, tuple[float, float]] = {
    "lahore": (31.5204, 74.3587),
    "kasur": (31.1165, 74.4467),
    "sheikhupura": (31.7131, 73.9783),
    "nankana sahib": (31.4492, 73.7125),
    "rawalpindi": (33.5651, 73.0169),
    "attock": (33.7660, 72.3609),
    "chakwal": (32.9328, 72.8630),
    "jhelum": (32.9425, 73.7257),
    "murree": (33.9070, 73.3943),
    "talagang": (32.9277, 72.4159),
    "gujranwala": (32.1877, 74.1945),
    "sialkot": (32.4945, 74.5229),
    "narowal": (32.1014, 74.8730),
    "gujrat": (32.5731, 74.0750),
    "hafizabad": (32.0712, 73.6895),
    "mandi bahauddin": (32.5861, 73.4917),
    "wazirabad": (32.4432, 74.1200),
    "faisalabad": (31.4504, 73.1350),
    "chiniot": (31.7200, 72.9789),
    "jhang": (31.2681, 72.3181),
    "toba tek singh": (30.9727, 72.4827),
    "sargodha": (32.0836, 72.6711),
    "khushab": (32.2967, 72.3525),
    "mianwali": (32.5839, 71.5370),
    "bhakkar": (31.6253, 71.0657),
    "multan": (30.1575, 71.5249),
    "khanewal": (30.3017, 71.9321),
    "lodhran": (29.5339, 71.6324),
    "vehari": (30.0445, 72.3556),
    "sahiwal": (30.6682, 73.1114),
    "okara": (30.8081, 73.4458),
    "pakpattan": (30.3431, 73.3894),
    "dera ghazi khan": (30.0489, 70.6455),
    "taunsa": (30.7036, 70.6505),
    "rajanpur": (29.1035, 70.3297),
    "layyah": (30.9613, 70.9390),
    "muzaffargarh": (30.0726, 71.1938),
    "kot addu": (30.4691, 70.9670),
    "bahawalpur": (29.3956, 71.6836),
    "bahawalnagar": (29.9987, 73.2536),
    "rahim yar khan": (28.4212, 70.2989),
    "islamabad": (33.6844, 73.0479),
    "karachi": (24.8607, 67.0011),
}


def _city_coords(*names):
    for name in names:
        if not isinstance(name, str):
            continue
        cleaned = name.strip().lower().removesuffix(" district").removesuffix(" division").strip()
        if cleaned in CITY_FALLBACK_COORDS:
            return CITY_FALLBACK_COORDS[cleaned]
    return None


def seed_trip_position(db,row):
    if row.mode != "ON_SITE":
        return
    if not db.scalar(text("""
        SELECT tracking_confirmed_at IS NOT NULL FROM wakeelnow.urgent_meetings
        WHERE request_id=:id AND revoked_at IS NULL
    """), {"id": row.id}):
        return
    pres = db.execute(text("""
        SELECT latitude, longitude, accuracy_m FROM wakeelnow.urgent_presence
        WHERE lawyer_id=:lawyer AND latitude IS NOT NULL AND longitude IS NOT NULL
          AND (heartbeat_at > clock_timestamp() - interval '30 minutes'
               OR location_updated_at > clock_timestamp() - interval '2 hours')
    """), {"lawyer": row.lawyer_id}).mappings().one_or_none()
    if pres:
        lat, lon, acc = pres.latitude, pres.longitude, pres.accuracy_m
    else:
        prof = db.execute(text("""
            SELECT city, jurisdiction FROM wakeelnow.lawyer_profiles WHERE user_id=:lawyer
        """), {"lawyer": row.lawyer_id}).mappings().one_or_none()
        fallback = _city_coords(
            prof.city if prof else None,
            prof.jurisdiction if prof else None,
            getattr(row, "district", None),
            getattr(row, "city", None),
        )
        if not fallback:
            return
        lat, lon, acc = fallback[0], fallback[1], 500
    db.execute(text("""
        INSERT INTO wakeelnow.urgent_positions
            (request_id, sharing_id, allow_routing, latitude, longitude, accuracy_m, observed_at, captured_at, version)
        VALUES
            (:id, gen_random_uuid(), true, :lat, :lon, LEAST(1000, GREATEST(0, COALESCE(:acc, 25))),
             clock_timestamp(), clock_timestamp(),
             nextval('wakeelnow.urgent_position_versions'))
        ON CONFLICT (request_id) DO NOTHING
    """), {"id": row.id, "lat": lat, "lon": lon, "acc": acc})


def save_progress(db,row,lawyer,step):
    db.execute(text("""
        INSERT INTO wakeelnow.urgent_progress(request_id,step,lawyer_id) VALUES (:id,:step,:lawyer)
    """), {"id":row.id,"step":step,"lawyer":lawyer})


CURRENT_PROGRESS = """
        SELECT step FROM wakeelnow.urgent_progress WHERE request_id=:id
        ORDER BY array_position(ARRAY['PREPARING','EN_ROUTE','ARRIVED','IN_SESSION'],step) DESC LIMIT 1
"""


def current_progress(db,key):
    return db.scalar(text(CURRENT_PROGRESS), {"id":key})


def detail(db,row,owner):
    viewer = "client" if row.client_id == owner else "lawyer"
    data = db.execute(text(f"""
        SELECT m.request_id IS NOT NULL AS has_meeting,
            m.address,m.latitude,m.longitude,m.revoked_at,
            (SELECT full_name FROM wakeelnow.lawyer_profiles WHERE user_id=:lawyer) AS lawyer_name,
            ({CURRENT_PROGRESS}) AS progress,
            COALESCE((
                SELECT json_agg(json_build_object('event',event,'occurredAt',occurred_at) ORDER BY id)
                FROM wakeelnow.urgent_history WHERE request_id=:id
            ), '[]'::json) AS history
        FROM (SELECT CAST(:id AS uuid) AS request_id) AS request
        LEFT JOIN wakeelnow.urgent_meetings m USING (request_id)
    """), {"id":row.id,"lawyer":row.lawyer_id}).mappings().one()
    meeting = None
    if data.has_meeting and rules.meeting_visible(row.state,row.mode,data.revoked_at is None,viewer):
        meeting=dict(address=data.address,latitude=data.latitude,longitude=data.longitude)
    return RequestView(
        id=row.id,intakeId=row.intake_id,viewer=viewer,state=row.state,version=row.version,mode=row.mode,
        category=row.category,city=row.city,district=row.district,
        situation=row.situation if viewer=="client" or row.state in {"PENDING_ACCEPTANCE","ACTIVE","COMPLETED"} else None,
        expiresAt=row.expires_at,quote=dict(lawyerId=row.lawyer_id,displayName=data.lawyer_name,serviceId=row.service_id,
          feeVersionId=row.fee_version_id,serviceName=row.service_name,scope=row.scope,amountMinor=row.amount_minor,
          currency=row.currency,durationMinutes=row.duration_minutes),
        progress=data.progress,meeting=meeting,
        phone="AVAILABLE" if row.state=="ACTIVE" and row.mode=="PHONE" else "UNAVAILABLE",
        video="AVAILABLE" if row.state=="ACTIVE" and row.mode=="VIDEO" else "UNAVAILABLE",
        handoff="READY" if row.state in {"ACTIVE","COMPLETED"} else "UNAVAILABLE",
        history=data.history,
    )


def presence(db,user):
    item=db.execute(text("""
        SELECT p.categories,p.modes,p.accepting,h.heartbeat_at AS "heartbeatAt",
          COALESCE(p.accepting AND h.heartbeat_at>clock_timestamp()-interval '5 minutes', false) AS fresh,
          h.latitude::double precision AS latitude,
          h.longitude::double precision AS longitude,
          h.accuracy_m AS "accuracyM",
          h.location_updated_at AS "locationUpdatedAt",
          COALESCE(p.accepting AND h.latitude IS NOT NULL AND h.longitude IS NOT NULL
            AND h.location_updated_at>clock_timestamp()-interval '5 minutes', false) AS "locationFresh"
        FROM wakeelnow.urgent_preferences p LEFT JOIN wakeelnow.urgent_presence h USING(lawyer_id)
        WHERE p.lawyer_id=:id
    """), {"id":user.id}).mappings().one_or_none()
    return dict(item) if item else dict(
        categories=[],modes=[],accepting=False,heartbeatAt=None,fresh=False,
        latitude=None,longitude=None,accuracyM=None,locationUpdatedAt=None,locationFresh=False,
    )


def set_presence(db,user,data):
    approved_owner(db,user,lock=True)
    db.execute(text("""
        INSERT INTO wakeelnow.urgent_preferences(lawyer_id,categories,modes,accepting)
        VALUES (:id,:categories,:modes,:accepting) ON CONFLICT(lawyer_id) DO UPDATE SET
          categories=EXCLUDED.categories,modes=EXCLUDED.modes,accepting=EXCLUDED.accepting,updated_at=clock_timestamp()
    """), {"id":user.id,"categories":data.categories,"modes":data.modes,"accepting":data.accepting})
    if data.accepting:
        lat = round(data.latitude, 5) if data.latitude is not None else None
        lon = round(data.longitude, 5) if data.longitude is not None else None
        acc = data.accuracyM
        db.execute(text("""
            INSERT INTO wakeelnow.urgent_presence(lawyer_id,heartbeat_at,latitude,longitude,accuracy_m,location_updated_at)
            VALUES (:id,clock_timestamp(),CAST(:lat AS numeric),CAST(:lon AS numeric),CAST(:acc AS integer),
                    CASE WHEN CAST(:lat AS numeric) IS NOT NULL THEN clock_timestamp() ELSE NULL END)
            ON CONFLICT(lawyer_id) DO UPDATE SET
              heartbeat_at=clock_timestamp(),
              latitude=COALESCE(EXCLUDED.latitude, wakeelnow.urgent_presence.latitude),
              longitude=COALESCE(EXCLUDED.longitude, wakeelnow.urgent_presence.longitude),
              accuracy_m=CASE WHEN EXCLUDED.latitude IS NOT NULL THEN EXCLUDED.accuracy_m ELSE wakeelnow.urgent_presence.accuracy_m END,
              location_updated_at=COALESCE(EXCLUDED.location_updated_at, wakeelnow.urgent_presence.location_updated_at)
        """), {"id":user.id,"lat":lat,"lon":lon,"acc":acc})
    else:
        db.execute(text("DELETE FROM wakeelnow.urgent_presence WHERE lawyer_id=:id"), {"id":user.id})
    return presence(db,user)


def heartbeat(db,user,coords=None):
    approved_owner(db,user,lock=True)
    lat = round(coords.latitude, 5) if coords and coords.latitude is not None else None
    lon = round(coords.longitude, 5) if coords and coords.longitude is not None else None
    acc = coords.accuracyM if coords else None
    written=db.execute(text("""
        INSERT INTO wakeelnow.urgent_presence(lawyer_id,heartbeat_at,latitude,longitude,accuracy_m,location_updated_at)
        SELECT lawyer_id,clock_timestamp(),CAST(:lat AS numeric),CAST(:lon AS numeric),CAST(:acc AS integer),
               CASE WHEN CAST(:lat AS numeric) IS NOT NULL THEN clock_timestamp() ELSE NULL END
        FROM wakeelnow.urgent_preferences WHERE lawyer_id=:id AND accepting
        ON CONFLICT(lawyer_id) DO UPDATE SET
          heartbeat_at=EXCLUDED.heartbeat_at,
          latitude=COALESCE(EXCLUDED.latitude, wakeelnow.urgent_presence.latitude),
          longitude=COALESCE(EXCLUDED.longitude, wakeelnow.urgent_presence.longitude),
          accuracy_m=CASE WHEN EXCLUDED.latitude IS NOT NULL THEN EXCLUDED.accuracy_m ELSE wakeelnow.urgent_presence.accuracy_m END,
          location_updated_at=COALESCE(EXCLUDED.location_updated_at, wakeelnow.urgent_presence.location_updated_at)
        WHERE EXCLUDED.latitude IS NOT NULL
           OR wakeelnow.urgent_presence.heartbeat_at<clock_timestamp()-interval '10 seconds'
    """), {"id":user.id,"lat":lat,"lon":lon,"acc":acc})
    if written.rowcount:
        synced = db.execute(text("""
            WITH synced AS (
                INSERT INTO wakeelnow.urgent_positions
                    (request_id, sharing_id, allow_routing, latitude, longitude, accuracy_m,
                     observed_at, captured_at, version)
                SELECT r.id,
                       gen_random_uuid(),
                       true,
                       h.latitude,
                       h.longitude,
                       LEAST(1000, GREATEST(0, COALESCE(h.accuracy_m, 25))),
                       clock_timestamp(),
                       clock_timestamp(),
                       nextval('wakeelnow.urgent_position_versions')
                FROM wakeelnow.urgent_requests r
                JOIN wakeelnow.urgent_presence h ON h.lawyer_id=r.lawyer_id
                JOIN wakeelnow.urgent_meetings m ON m.request_id=r.id
                LEFT JOIN wakeelnow.urgent_positions p ON p.request_id=r.id
                WHERE r.lawyer_id=:id
                  AND r.state='ACTIVE'
                  AND r.mode='ON_SITE'
                  AND m.revoked_at IS NULL
                  AND m.tracking_confirmed_at IS NOT NULL
                  AND h.latitude IS NOT NULL
                  AND h.longitude IS NOT NULL
                  AND (
                      p.request_id IS NULL
                      OR p.observed_at IS NULL
                      OR (h.location_updated_at IS NOT NULL AND h.location_updated_at > p.observed_at
                          AND p.observed_at < clock_timestamp() - interval '15 seconds')
                      OR p.observed_at < clock_timestamp() - interval '25 seconds'
                  )
                ON CONFLICT (request_id) DO UPDATE SET
                    sharing_id=COALESCE(wakeelnow.urgent_positions.sharing_id, excluded.sharing_id),
                    allow_routing=COALESCE(wakeelnow.urgent_positions.allow_routing, true),
                    latitude=excluded.latitude,
                    longitude=excluded.longitude,
                    accuracy_m=excluded.accuracy_m,
                    observed_at=excluded.observed_at,
                    captured_at=excluded.captured_at,
                    version=excluded.version
                RETURNING request_id, version
            )
            SELECT s.request_id AS id, r.client_id, r.lawyer_id, s.version
            FROM synced s
            JOIN wakeelnow.urgent_requests r ON r.id=s.request_id
        """), {"id": user.id}).all()
        for synced_row in synced:
            publish(db, synced_row, event="position", version=synced_row.version)
    result=presence(db,user)
    if not written.rowcount and not result["accepting"]:
        raise HTTPException(409,"URGENT_OPT_IN_REQUIRED")
    return result


def reconcile_broadcast(db, intake_row):
    if intake_row.broadcast_state != "BROADCASTING" or intake_row.broadcast_expires_at is None:
        return intake_row
    if intake_row.broadcast_expires_at > clock(db):
        return intake_row

    expired = db.execute(text("""
        UPDATE wakeelnow.urgent_intakes SET broadcast_state='EXPIRED',version=version+1
        WHERE id=:id AND version=:version AND broadcast_state='BROADCASTING'
          AND broadcast_expires_at<=clock_timestamp()
        RETURNING *
    """), {"id": intake_row.id, "version": intake_row.version}).mappings().one_or_none()
    if expired is None:
        return intake(db, intake_row.client_id, intake_row.id)
    db.execute(text("""
        UPDATE wakeelnow.urgent_broadcast_offers
        SET state='EXPIRED',version=version+1,updated_at=clock_timestamp()
        WHERE intake_id=:id AND state='PENDING'
    """), {"id": intake_row.id})
    return expired


def _offer_view(row):
    return {
        "id": row["id"],
        "intakeId": row["intake_id"],
        "lawyerId": row["lawyer_id"],
        "displayName": row["display_name"],
        "serviceId": row["service_id"],
        "serviceName": row["service_name"],
        "publishedAmountMinor": row["published_amount_minor"],
        "offeredAmountMinor": row["offered_amount_minor"],
        "currency": row["currency"],
        "durationMinutes": row["duration_minutes"],
        "kind": row["kind"],
        "note": row["note"],
        "distanceKm": float(row["distance_km"]) if row["distance_km"] is not None else None,
        "lawyerLatitude": float(row["lawyer_latitude"]) if row["lawyer_latitude"] is not None else None,
        "lawyerLongitude": float(row["lawyer_longitude"]) if row["lawyer_longitude"] is not None else None,
        "state": row["state"],
        "version": row["version"],
        "expiresAt": row["expires_at"],
        "createdAt": row["created_at"],
    }


def _offers_for_intake(db, intake_id):
    rows = db.execute(text(f"""
        SELECT o.*, {DISPLAY_NAME} AS display_name,
               CASE WHEN h.location_updated_at>clock_timestamp()-interval '5 minutes'
                    THEN round(h.latitude, 4)::double precision ELSE NULL END AS lawyer_latitude,
               CASE WHEN h.location_updated_at>clock_timestamp()-interval '5 minutes'
                    THEN round(h.longitude, 4)::double precision ELSE NULL END AS lawyer_longitude
        FROM wakeelnow.urgent_broadcast_offers o
        JOIN wakeelnow.lawyer_profiles p ON p.user_id=o.lawyer_id
        LEFT JOIN wakeelnow.demo_lawyers demo ON demo.user_id=p.user_id
        LEFT JOIN wakeelnow.urgent_presence h ON h.lawyer_id=o.lawyer_id
        WHERE o.intake_id=:id AND o.kind IN ('ACCEPT','COUNTER')
        ORDER BY (o.state='CHOSEN') DESC, (o.state='PENDING') DESC,
                 (o.kind='ACCEPT') DESC, o.offered_amount_minor ASC,
                 o.distance_km ASC NULLS LAST, o.created_at ASC
    """), {"id": intake_id}).mappings().all()
    return [_offer_view(r) for r in rows]


def dispatch_view(db, intake_row, *, matched=None):
    intake_row = reconcile_broadcast(db, intake_row)
    active_req = db.scalar(text("""
        SELECT id FROM wakeelnow.urgent_requests
        WHERE intake_id=:id AND state IN ('PENDING_ACCEPTANCE','ACCEPTED','CONFIRMED','ACTIVE','COMPLETED')
        ORDER BY created_at DESC LIMIT 1
    """), {"id": intake_row.id})
    return {
        "intake": intake_view(intake_row),
        "candidates": candidates(db, intake_row) if matched is None else matched,
        "offers": _offers_for_intake(db, intake_row.id),
        "activeRequestId": active_req,
    }


def start_broadcast(db, user, intake_id, data):
    row = intake(db, user.id, intake_id, True)
    row = reconcile_broadcast(db, row)
    if row.version != data.intakeVersion:
        raise HTTPException(409, "URGENT_INTAKE_CONFLICT")
    if db.scalar(text("""
        SELECT EXISTS(SELECT 1 FROM wakeelnow.urgent_requests WHERE intake_id=:id
            AND (state IN ('ACCEPTED','CONFIRMED','ACTIVE') OR (state='PENDING_ACCEPTANCE' AND expires_at>clock_timestamp())))
    """), {"id": row.id}):
        raise HTTPException(409, "URGENT_OPEN_REQUEST")
    new_offer = data.offeredAmountMinor if data.offeredAmountMinor is not None else row.offered_amount_minor
    new_radius = data.radiusKm if data.radiusKm is not None else row.radius_km
    if row.broadcast_state == "BROADCASTING":
        if new_offer == row.offered_amount_minor and new_radius == row.radius_km:
            return dispatch_view(db, row)
        # Changing terms invalidates prior responses to this broadcast.
        db.execute(text("""
            UPDATE wakeelnow.urgent_broadcast_offers
            SET state='EXPIRED',version=version+1,updated_at=clock_timestamp()
            WHERE intake_id=:id AND state='PENDING'
        """), {"id": row.id})
    row = db.execute(text("""
        UPDATE wakeelnow.urgent_intakes
        SET state='SEARCHING',
            broadcast_state='BROADCASTING',
            offered_amount_minor=:offer,
            radius_km=:radius,
            broadcast_expires_at=clock_timestamp()+interval '3 minutes',
            version=version+1
        WHERE id=:id RETURNING *
    """), {"id": row.id, "offer": new_offer, "radius": new_radius}).mappings().one()
    matched = candidates(db, row)
    lawyer_ids = list({item["lawyerId"] for item in matched})
    if lawyer_ids:
        notify_users(db, lawyer_ids, row.id, row.version)
    return dispatch_view(db, row, matched=matched)


def cancel_broadcast(db, user, intake_id, data):
    row = intake(db, user.id, intake_id, True)
    row = reconcile_broadcast(db, row)
    if row.version != data.version:
        raise HTTPException(409, "URGENT_INTAKE_CONFLICT")
    if row.broadcast_state == "CHOSEN":
        raise HTTPException(409, "URGENT_OPEN_REQUEST")
    row = db.execute(text("""
        UPDATE wakeelnow.urgent_intakes
        SET broadcast_state='CANCELLED',version=version+1
        WHERE id=:id RETURNING *
    """), {"id": row.id}).mappings().one()
    closed = db.execute(text("""
        UPDATE wakeelnow.urgent_broadcast_offers
        SET state='CLOSED',version=version+1,updated_at=clock_timestamp()
        WHERE intake_id=:id AND state='PENDING'
        RETURNING lawyer_id
    """), {"id": row.id}).scalars().all()
    if closed:
        notify_users(db, closed, row.id, row.version)
    return dispatch_view(db, row)


def _active_trip(db, lawyer_id):
    row = db.execute(text(f"""
        SELECT r.id, r.intake_id, r.category, r.mode, r.state, r.city, r.district, r.situation,
               r.amount_minor, m.address AS meeting_address,
               m.latitude::double precision AS client_latitude,
               m.longitude::double precision AS client_longitude,
               COALESCE(m.allow_routing, false) AS allow_routing,
               ({CURRENT_PROGRESS.replace(":id", "r.id")}) AS progress
        FROM wakeelnow.urgent_requests r
        LEFT JOIN wakeelnow.urgent_meetings m ON m.request_id=r.id AND m.revoked_at IS NULL
        WHERE r.lawyer_id=:lawyer AND r.state='ACTIVE'
        ORDER BY r.accepted_at DESC NULLS LAST, r.created_at DESC
        LIMIT 1
    """), {"lawyer": lawyer_id}).mappings().one_or_none()
    if not row:
        return None
    return {
        "requestId": row.id,
        "intakeId": row.intake_id,
        "category": row.category,
        "mode": row.mode,
        "state": row.state,
        "city": row.city,
        "district": row.district,
        "situation": row.situation,
        "amountMinor": row.amount_minor,
        "progress": row.progress,
        "meetingAddress": row.meeting_address,
        "clientLatitude": float(row.client_latitude) if row.client_latitude is not None else None,
        "clientLongitude": float(row.client_longitude) if row.client_longitude is not None else None,
        "allowRouting": bool(row.allow_routing),
    }


def lawyer_radar(db, user):
    approved_owner(db, user)
    pres = presence(db, user)
    active_trip = _active_trip(db, user.id)
    if not pres["accepting"] or not pres["fresh"]:
        return {"presence": pres, "items": [], "activeTrip": active_trip}
    rows = db.execute(text(f"""
        WITH my_offerings AS (
            {OFFERING_FIELDS}
            WHERE o.lawyer_id=:lawyer AND o.published
        ), open_intakes AS (
            SELECT i.*,
                   mo.id AS matched_service_id,
                   mo."feeVersionId" AS matched_fee_version_id,
                   mo.name AS matched_service_name,
                   mo.scope AS matched_scope,
                   mo."amountMinor" AS published_amount_minor,
                   mo."durationMinutes" AS matched_duration_minutes,
                   i.category AS mapped_category,
                   (EXISTS(SELECT 1 FROM wakeelnow.urgent_category_areas c
                           JOIN wakeelnow.practice_areas pa ON pa.id=c.area_id
                           WHERE c.category=i.category AND pa.slug=mo."areaSlug")) AS area_exact,
                   (i.mode=ANY(mo.modes)) AS mode_exact,
                   CASE WHEN i.search_latitude IS NOT NULL AND i.search_longitude IS NOT NULL
                             AND h.latitude IS NOT NULL AND h.longitude IS NOT NULL
                             AND h.location_updated_at>clock_timestamp()-interval '5 minutes'
                        THEN round((6371.0 * acos(LEAST(1.0, GREATEST(-1.0,
                             cos(radians(i.search_latitude::double precision)) * cos(radians(h.latitude::double precision)) *
                             cos(radians(h.longitude::double precision) - radians(i.search_longitude::double precision)) +
                             sin(radians(i.search_latitude::double precision)) * sin(radians(h.latitude::double precision))
                        ))))::numeric, 2)::double precision
                        ELSE NULL END AS distance_km
            FROM wakeelnow.urgent_intakes i
            JOIN wakeelnow.urgent_preferences u ON u.lawyer_id=:lawyer AND u.accepting
            JOIN wakeelnow.urgent_presence h ON h.lawyer_id=:lawyer
            JOIN my_offerings mo ON true
            JOIN wakeelnow.lawyer_profiles lp ON lp.user_id=:lawyer
            WHERE i.client_id<>:lawyer
              AND i.broadcast_state='BROADCASTING'
              AND i.broadcast_expires_at>clock_timestamp()
              AND i.category=ANY(u.categories)
              AND i.mode=ANY(u.modes)
              AND (
                  (i.search_latitude IS NOT NULL AND i.search_longitude IS NOT NULL
                   AND h.latitude IS NOT NULL AND h.longitude IS NOT NULL
                   AND h.location_updated_at>clock_timestamp()-interval '5 minutes')
                  OR
                  ((i.search_latitude IS NULL OR h.latitude IS NULL OR h.location_updated_at IS NULL
                    OR h.location_updated_at<=clock_timestamp()-interval '5 minutes')
                   AND (EXISTS(SELECT 1 FROM unnest(mo.coverage) x WHERE lower(x) IN (lower(i.city), lower(COALESCE(i.district, i.city))))
                        OR lower(lp.jurisdiction) IN (lower(i.city), lower(COALESCE(i.district, i.city)))
                        OR lower(lp.city) IN (lower(i.city), lower(COALESCE(i.district, i.city)))))
              )
              AND NOT EXISTS (
                  SELECT 1 FROM wakeelnow.urgent_requests r WHERE r.lawyer_id=:lawyer
                   AND (r.state='ACTIVE' OR (r.state='PENDING_ACCEPTANCE' AND r.expires_at>clock_timestamp()))
              )
              AND NOT EXISTS (
                  SELECT 1 FROM wakeelnow.planned_reservations v JOIN wakeelnow.planned_requests r ON r.id=v.request_id
                   WHERE r.lawyer_id=:lawyer AND v.ends_at>clock_timestamp()
                     AND v.starts_at<clock_timestamp()+make_interval(mins=>mo."durationMinutes")
                     AND (v.state='BOOKED' OR (v.state='HELD' AND v.expires_at>clock_timestamp()))
              )
        ), per_intake AS (
        SELECT DISTINCT ON (oi.id)
               oi.*,
               off.id AS offer_id, off.kind AS offer_kind, off.offered_amount_minor AS offer_amount_minor,
               off.note AS offer_note, off.state AS offer_state, off.version AS offer_version,
               off.expires_at AS offer_expires_at, off.created_at AS offer_created_at,
               (SELECT r.id FROM wakeelnow.urgent_requests r WHERE r.broadcast_offer_id=off.id LIMIT 1) AS accepted_request_id
        FROM open_intakes oi
        LEFT JOIN wakeelnow.urgent_broadcast_offers off ON off.intake_id=oi.id AND off.lawyer_id=:lawyer
        WHERE (oi.distance_km IS NULL OR oi.distance_km <= oi.radius_km)
          AND (off.kind IS NULL OR off.kind <> 'DECLINED')
        ORDER BY oi.id, oi.area_exact DESC, oi.mode_exact DESC, oi.distance_km ASC NULLS LAST, oi.published_amount_minor ASC, oi.matched_service_id
        )
        SELECT * FROM per_intake
        ORDER BY distance_km ASC NULLS LAST, broadcast_expires_at ASC, id
        LIMIT :limit
    """), {"lawyer": user.id, "limit": RADAR_LIMIT}).mappings().all()

    lawyer_name = db.scalar(text(
        f"SELECT {DISPLAY_NAME} FROM wakeelnow.lawyer_profiles p LEFT JOIN wakeelnow.demo_lawyers demo ON demo.user_id=p.user_id WHERE p.user_id=:id"
    ), {"id": user.id}) or "Verified lawyer"

    items = []
    for r in rows:
        my_offer = None
        if r.offer_id is not None:
            my_offer = {
                "id": r.offer_id,
                "intakeId": r.id,
                "lawyerId": user.id,
                "displayName": lawyer_name,
                "serviceId": r.matched_service_id,
                "serviceName": r.matched_service_name,
                "publishedAmountMinor": r.published_amount_minor,
                "offeredAmountMinor": r.offer_amount_minor,
                "currency": "PKR",
                "durationMinutes": r.matched_duration_minutes,
                "kind": r.offer_kind,
                "note": r.offer_note,
                "distanceKm": float(r.distance_km) if r.distance_km is not None else None,
                "lawyerLatitude": pres["latitude"],
                "lawyerLongitude": pres["longitude"],
                "state": r.offer_state,
                "version": r.offer_version,
                "expiresAt": r.offer_expires_at,
                "createdAt": r.offer_created_at,
            }
        items.append({
            "intakeId": r.id,
            "category": r.category,
            "mode": r.mode,
            "city": r.city,
            "district": r.district,
            "situation": r.situation,
            "offeredAmountMinor": r.offered_amount_minor,
            "radiusKm": r.radius_km,
            "distanceKm": float(r.distance_km) if r.distance_km is not None else None,
            "clientLatitude": round(float(r.search_latitude), 4) if r.search_latitude is not None else None,
            "clientLongitude": round(float(r.search_longitude), 4) if r.search_longitude is not None else None,
            "broadcastExpiresAt": r.broadcast_expires_at,
            "matchedServiceId": r.matched_service_id,
            "publishedAmountMinor": r.published_amount_minor,
            "myOffer": my_offer,
            "acceptedRequestId": r.accepted_request_id,
        })
    return {"presence": pres, "items": items, "activeTrip": active_trip}


def respond_broadcast(db, user, intake_id, data):
    # Lock intake first, then lawyer user_profiles (matches choose_offer lock ordering).
    intake_row = db.execute(text(
        "SELECT * FROM wakeelnow.urgent_intakes WHERE id=:id FOR UPDATE"
    ), {"id": intake_id}).mappings().one_or_none()
    if not intake_row:
        raise HTTPException(404, "URGENT_INTAKE_NOT_FOUND")
    approved_owner(db, user, lock=True)
    intake_row = reconcile_broadcast(db, intake_row)
    if intake_row.client_id == user.id:
        raise HTTPException(403, "URGENT_ROLE_REQUIRED")
    if intake_row.broadcast_state != "BROADCASTING" or (
        intake_row.broadcast_expires_at is not None and intake_row.broadcast_expires_at <= clock(db)
    ):
        raise HTTPException(409, "URGENT_BROADCAST_UNAVAILABLE")
    matches = candidates(db, intake_row, lawyer=user.id)
    if not matches:
        raise HTTPException(409, "URGENT_LAWYER_OR_QUOTE_UNAVAILABLE")
    choice = matches[0]
    if data.kind == "ACCEPT":
        offer_amount = (
            intake_row.offered_amount_minor
            if intake_row.offered_amount_minor is not None
            else choice["amountMinor"]
        )
    elif data.kind == "COUNTER":
        offer_amount = data.amountMinor
    else:
        offer_amount = 0
    saved = db.execute(text("""
        INSERT INTO wakeelnow.urgent_broadcast_offers
          (intake_id,client_id,lawyer_id,service_id,fee_version_id,service_name,scope,
           published_amount_minor,duration_minutes,kind,offered_amount_minor,note,distance_km,state,expires_at)
        VALUES
          (:intake,:client,:lawyer,:serviceId,:feeVersionId,:serviceName,:scope,
           :published,:duration,:kind,:amount,:note,:dist,
           CASE WHEN :kind='DECLINED' THEN 'DECLINED' ELSE 'PENDING' END,
           :expires)
        ON CONFLICT (intake_id, lawyer_id) DO UPDATE SET
          service_id=EXCLUDED.service_id,
          fee_version_id=EXCLUDED.fee_version_id,
          service_name=EXCLUDED.service_name,
          scope=EXCLUDED.scope,
          published_amount_minor=EXCLUDED.published_amount_minor,
          duration_minutes=EXCLUDED.duration_minutes,
          kind=EXCLUDED.kind,
          offered_amount_minor=EXCLUDED.offered_amount_minor,
          note=EXCLUDED.note,
          distance_km=EXCLUDED.distance_km,
          state=EXCLUDED.state,
          expires_at=EXCLUDED.expires_at,
          version=wakeelnow.urgent_broadcast_offers.version+1,
          updated_at=clock_timestamp()
        WHERE (urgent_broadcast_offers.service_id, urgent_broadcast_offers.fee_version_id,
               urgent_broadcast_offers.kind, urgent_broadcast_offers.offered_amount_minor,
               urgent_broadcast_offers.note, urgent_broadcast_offers.state,
               urgent_broadcast_offers.expires_at)
          IS DISTINCT FROM
              (EXCLUDED.service_id, EXCLUDED.fee_version_id, EXCLUDED.kind, EXCLUDED.offered_amount_minor,
               EXCLUDED.note, EXCLUDED.state, EXCLUDED.expires_at)
        RETURNING *
    """), {
        "intake": intake_row.id,
        "client": intake_row.client_id,
        "lawyer": user.id,
        "serviceId": choice["serviceId"],
        "feeVersionId": choice["feeVersionId"],
        "serviceName": choice["serviceName"],
        "scope": choice["scope"],
        "published": choice["amountMinor"],
        "duration": choice["durationMinutes"],
        "kind": data.kind,
        "amount": offer_amount,
        "note": data.note,
        "dist": choice["distanceKm"],
        "expires": intake_row.broadcast_expires_at,
    }).mappings().one_or_none()
    if saved is None:
        saved = db.execute(text("""
            SELECT * FROM wakeelnow.urgent_broadcast_offers WHERE intake_id=:intake AND lawyer_id=:lawyer
        """), {"intake": intake_row.id, "lawyer": user.id}).mappings().one()
    elif data.kind in ("ACCEPT", "COUNTER"):
        notify_users(db, [intake_row.client_id], intake_row.id, saved.version)
    return _offer_view({
        **saved,
        "display_name": choice["displayName"],
        "lawyer_latitude": choice["latitude"],
        "lawyer_longitude": choice["longitude"],
    })


def choose_offer(db, user, intake_id, offer_id, data):
    intake_row = intake(db, user.id, intake_id, True)
    offer = db.execute(text("""
        SELECT * FROM wakeelnow.urgent_broadcast_offers
        WHERE id=:offer AND intake_id=:intake FOR UPDATE
    """), {"offer": offer_id, "intake": intake_row.id}).mappings().one_or_none()
    if not offer:
        raise HTTPException(404, "URGENT_OFFER_NOT_FOUND")
    if offer.state == "CHOSEN":
        existing = db.execute(text(
            REQUEST + " WHERE broadcast_offer_id=:offer"
        ), {"offer": offer.id}).mappings().one_or_none()
        if existing:
            return existing
    lock(db, offer.lawyer_id)
    intake_row = reconcile_broadcast(db, intake_row)
    if intake_row.version != data.intakeVersion or offer.version != data.offerVersion:
        raise HTTPException(409, "URGENT_VERSION_CONFLICT")
    if intake_row.broadcast_state != "BROADCASTING" or offer.state != "PENDING" or offer.kind not in {"ACCEPT", "COUNTER"}:
        raise HTTPException(409, "URGENT_BROADCAST_UNAVAILABLE")
    stamp = clock(db)
    if offer.expires_at <= stamp:
        raise HTTPException(409, "URGENT_BROADCAST_UNAVAILABLE")
    if not candidates(db, intake_row, lawyer=offer.lawyer_id, service=offer.service_id):
        raise HTTPException(409, "URGENT_LAWYER_OR_QUOTE_UNAVAILABLE")
    deadline = stamp + timedelta(minutes=offer.duration_minutes)
    if db.scalar(text("""
        SELECT EXISTS(SELECT 1 FROM wakeelnow.planned_reservations v
            JOIN wakeelnow.planned_requests r ON r.id=v.request_id
            WHERE r.lawyer_id=:lawyer AND v.ends_at>:stamp AND v.starts_at<:deadline
              AND (v.state='BOOKED' OR (v.state='HELD' AND v.expires_at>:stamp)))
    """), {"lawyer": offer.lawyer_id, "stamp": stamp, "deadline": deadline}):
        raise HTTPException(409, "URGENT_LAWYER_BUSY")
    if intake_row.mode == "ON_SITE" and (not intake_row.address or not intake_row.share_location):
        raise HTTPException(409, "URGENT_LOCATION_CONSENT_REQUIRED")

    req_row = db.execute(text("""
        INSERT INTO wakeelnow.urgent_requests
         (client_id,lawyer_id,intake_id,service_id,fee_version_id,service_name,scope,amount_minor,currency,
          duration_minutes,category,mode,city,district,situation,state,version,expires_at,
          accepted_at,capacity_ends_at,broadcast_offer_id)
        VALUES (:client,:lawyer,:intake,:serviceId,:feeVersionId,:serviceName,:scope,:amountMinor,:currency,
          :durationMinutes,:category,:mode,:city,:district,:situation,'ACTIVE',7,:expires,
          :stamp,:deadline,:offerId)
        ON CONFLICT (intake_id) WHERE state IN ('PENDING_ACCEPTANCE','ACCEPTED','CONFIRMED','ACTIVE')
        DO NOTHING RETURNING *
    """), {
        "client": user.id,
        "lawyer": offer.lawyer_id,
        "intake": intake_row.id,
        "serviceId": offer.service_id,
        "feeVersionId": offer.fee_version_id,
        "serviceName": offer.service_name,
        "scope": offer.scope,
        "amountMinor": offer.offered_amount_minor,
        "currency": offer.currency,
        "durationMinutes": offer.duration_minutes,
        "category": intake_row.category,
        "mode": intake_row.mode,
        "city": intake_row.city,
        "district": intake_row.district,
        "situation": intake_row.situation,
        "expires": offer.expires_at,
        "stamp": stamp,
        "deadline": deadline,
        "offerId": offer.id,
    }).mappings().one_or_none()
    if not req_row:
        raise HTTPException(409, "URGENT_OPEN_REQUEST")

    if intake_row.mode == "ON_SITE":
        db.execute(text("""
            INSERT INTO wakeelnow.urgent_meetings(request_id,address,latitude,longitude,allow_routing,tracking_confirmed_at)
            VALUES (:id,:address,:latitude,:longitude,:allow_routing,clock_timestamp())
        """), {
            "id": req_row.id,
            "address": intake_row.address,
            "latitude": intake_row.latitude,
            "longitude": intake_row.longitude,
            "allow_routing": intake_row.allow_routing,
        })
        save_progress(db, req_row, offer.lawyer_id, "PREPARING")
        seed_trip_position(db, req_row)

    for index, state in enumerate(("DRAFT", "SEARCHING", "LAWYER_SELECTED", "PENDING_ACCEPTANCE"), 1):
        record(db, req_row, state, user.id, index)
    for index, state in enumerate(("ACCEPTED", "CONFIRMED", "ACTIVE"), 5):
        record(db, req_row, state, offer.lawyer_id, index)

    db.execute(text("""
        UPDATE wakeelnow.urgent_intakes
        SET state='LAWYER_SELECTED',broadcast_state='CHOSEN',version=version+1
        WHERE id=:id
    """), {"id": intake_row.id})
    db.execute(text("""
        UPDATE wakeelnow.urgent_broadcast_offers
        SET state='CHOSEN',version=version+1,updated_at=clock_timestamp()
        WHERE id=:id
    """), {"id": offer.id})
    closed_lawyers = db.execute(text("""
        UPDATE wakeelnow.urgent_broadcast_offers
        SET state='CLOSED',version=version+1,updated_at=clock_timestamp()
        WHERE intake_id=:intake AND id<>:chosen AND state='PENDING'
        RETURNING lawyer_id
    """), {"intake": intake_row.id, "chosen": offer.id}).scalars().all()
    publish(db, req_row)
    if closed_lawyers:
        notify_users(db, closed_lawyers, intake_row.id, intake_row.version + 1)
    return req_row
