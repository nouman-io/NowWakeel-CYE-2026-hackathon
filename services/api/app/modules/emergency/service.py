from datetime import timedelta
from hashlib import sha256

from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.modules.catalog.service import DISPLAY_NAME, OFFERING_FIELDS, approved_owner, eligibility_sql
from app.modules.emergency import rules
from app.modules.emergency.types import IntakeView, RequestView

REQUEST = "SELECT * FROM wakeelnow.urgent_requests"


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
        district=row.district,address=row.address,latitude=row.latitude,longitude=row.longitude,
        shareLocation=row.share_location,allowRouting=row.allow_routing,version=row.version,state=row.state,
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
        return db.execute(text("""
            INSERT INTO wakeelnow.urgent_intakes
                (client_id,category,situation,mode,city,district,address,latitude,longitude,share_location,allow_routing)
            VALUES (:owner,:category,:situation,:mode,:city,:district,:address,:latitude,:longitude,:shareLocation,:allowRouting)
            RETURNING *
        """), params).mappings().one()
    row = intake(db,owner,key,True)
    if row.version != data.version or db.scalar(text("""
        SELECT EXISTS(SELECT 1 FROM wakeelnow.urgent_requests WHERE intake_id=:id
            AND (state='ACTIVE' OR (state='PENDING_ACCEPTANCE' AND expires_at>clock_timestamp())))
    """), params):
        raise HTTPException(409,"URGENT_INTAKE_CONFLICT")
    return db.execute(text("""
        UPDATE wakeelnow.urgent_intakes SET category=:category,situation=:situation,mode=:mode,city=:city,
            district=:district,address=:address,latitude=:latitude,longitude=:longitude,
            share_location=:shareLocation,allow_routing=:allowRouting,state='DRAFT',version=version+1
        WHERE id=:id RETURNING *
    """), params).mappings().one()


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


def candidates(db, intake_row, lawyer=None, service=None, exclude=None):
    rows = db.execute(text(f"""
        WITH eligible AS (SELECT p.user_id,{DISPLAY_NAME} AS full_name,p.jurisdiction,p.practice_areas
    """ + eligibility_sql(db) + """), offerings AS (
    """ + OFFERING_FIELDS + """
          JOIN eligible p ON p.user_id=o.lawyer_id
          JOIN wakeelnow.urgent_category_areas c ON c.area_id=a.id AND c.category=:category
          JOIN wakeelnow.urgent_preferences u ON u.lawyer_id=p.user_id AND u.accepting
          JOIN wakeelnow.urgent_presence h ON h.lawyer_id=p.user_id
          WHERE o.published AND p.user_id<>:client
          AND p.user_id=COALESCE(CAST(:lawyer AS uuid),p.user_id)
          AND o.id=COALESCE(CAST(:service AS uuid),o.id)
          AND :mode=ANY(o.modes) AND :mode=ANY(u.modes) AND :category=ANY(u.categories)
          AND h.heartbeat_at>clock_timestamp()-interval '90 seconds'
          AND EXISTS(SELECT 1 FROM unnest(p.practice_areas) x WHERE lower(x)=lower(a.name))
          AND EXISTS(SELECT 1 FROM unnest(o.coverage) x WHERE lower(x)=lower(:city))
          AND (CAST(:district AS text) IS NULL OR lower(p.jurisdiction)=lower(:district))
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
        SELECT o.id AS "serviceId",s.lawyer_id AS "lawyerId",p.full_name AS "displayName",
               o.name AS "serviceName",o."feeVersionId",o.scope,o."amountMinor",o.currency,o."durationMinutes"
        FROM offerings o JOIN wakeelnow.service_offerings s ON s.id=o.id
        JOIN eligible p ON p.user_id=s.lawyer_id
        ORDER BY o."amountMinor",p.user_id,o.id LIMIT 50
    """), {"category":intake_row.category,"client":intake_row.client_id,"mode":intake_row.mode,
           "city":intake_row.city,"district":intake_row.district,"lawyer":lawyer,"service":service,
           "exclude":exclude}).mappings().all()
    return [dict(row) for row in rows]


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
            INSERT INTO wakeelnow.urgent_meetings(request_id,address,latitude,longitude,allow_routing)
            VALUES (:id,:address,:latitude,:longitude,:allow_routing)
        """), {"id":result.id,"address":row.address,"latitude":row.latitude,"longitude":row.longitude,
               "allow_routing":row.allow_routing})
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
        save_progress(db,row,user,"PREPARING")
    publish(db,row)
    return row


def save_progress(db,row,lawyer,step):
    db.execute(text("""
        INSERT INTO wakeelnow.urgent_progress(request_id,step,lawyer_id) VALUES (:id,:step,:lawyer)
    """), {"id":row.id,"step":step,"lawyer":lawyer})


def current_progress(db,key):
    return db.scalar(text("""
        SELECT step FROM wakeelnow.urgent_progress WHERE request_id=:id
        ORDER BY array_position(ARRAY['PREPARING','EN_ROUTE','ARRIVED','IN_SESSION'],step) DESC LIMIT 1
    """), {"id":key})


def detail(db,row,owner):
    viewer = "client" if row.client_id == owner else "lawyer"
    data = db.execute(text("""
        SELECT address,latitude,longitude,revoked_at FROM wakeelnow.urgent_meetings WHERE request_id=:id
    """), {"id":row.id}).mappings().one_or_none()
    meeting = None
    if data and rules.meeting_visible(row.state,row.mode,data.revoked_at is None,viewer):
        meeting=dict(address=data.address,latitude=data.latitude,longitude=data.longitude)
    history=db.execute(text("""
        SELECT event,occurred_at AS "occurredAt" FROM wakeelnow.urgent_history WHERE request_id=:id ORDER BY id
    """), {"id":row.id}).mappings().all()
    name=db.scalar(text("SELECT full_name FROM wakeelnow.lawyer_profiles WHERE user_id=:id"), {"id":row.lawyer_id})
    return RequestView(
        id=row.id,intakeId=row.intake_id,viewer=viewer,state=row.state,version=row.version,mode=row.mode,
        category=row.category,city=row.city,district=row.district,
        situation=row.situation if viewer=="client" or row.state in {"PENDING_ACCEPTANCE","ACTIVE","COMPLETED"} else None,
        expiresAt=row.expires_at,quote=dict(lawyerId=row.lawyer_id,displayName=name,serviceId=row.service_id,
          feeVersionId=row.fee_version_id,serviceName=row.service_name,scope=row.scope,amountMinor=row.amount_minor,
          currency=row.currency,durationMinutes=row.duration_minutes),
        progress=current_progress(db,row.id),meeting=meeting,
        phone="AVAILABLE" if row.state=="ACTIVE" and row.mode=="PHONE" else "UNAVAILABLE",
        video="AVAILABLE" if row.state=="ACTIVE" and row.mode=="VIDEO" else "UNAVAILABLE",
        handoff="READY" if row.state in {"ACTIVE","COMPLETED"} else "UNAVAILABLE",
        history=[dict(item) for item in history],
    )


def presence(db,user):
    item=db.execute(text("""
        SELECT p.categories,p.modes,p.accepting,h.heartbeat_at AS "heartbeatAt",
          COALESCE(p.accepting AND h.heartbeat_at>clock_timestamp()-interval '90 seconds', false) AS fresh
        FROM wakeelnow.urgent_preferences p LEFT JOIN wakeelnow.urgent_presence h USING(lawyer_id)
        WHERE p.lawyer_id=:id
    """), {"id":user.id}).mappings().one_or_none()
    return dict(item) if item else dict(categories=[],modes=[],accepting=False,heartbeatAt=None,fresh=False)


def set_presence(db,user,data):
    approved_owner(db,user,lock=True)
    db.execute(text("""
        INSERT INTO wakeelnow.urgent_preferences(lawyer_id,categories,modes,accepting)
        VALUES (:id,:categories,:modes,:accepting) ON CONFLICT(lawyer_id) DO UPDATE SET
          categories=EXCLUDED.categories,modes=EXCLUDED.modes,accepting=EXCLUDED.accepting,updated_at=clock_timestamp()
    """), {"id":user.id,**data.model_dump()})
    db.execute(text("DELETE FROM wakeelnow.urgent_presence WHERE lawyer_id=:id"), {"id":user.id})
    return presence(db,user)


def heartbeat(db,user):
    approved_owner(db,user,lock=True)
    written=db.execute(text("""
        INSERT INTO wakeelnow.urgent_presence(lawyer_id,heartbeat_at)
        SELECT lawyer_id,clock_timestamp() FROM wakeelnow.urgent_preferences WHERE lawyer_id=:id AND accepting
        ON CONFLICT(lawyer_id) DO UPDATE SET heartbeat_at=EXCLUDED.heartbeat_at
        WHERE wakeelnow.urgent_presence.heartbeat_at<clock_timestamp()-interval '10 seconds'
    """), {"id":user.id})
    result=presence(db,user)
    if not written.rowcount and not result["accepting"]:
        raise HTTPException(409,"URGENT_OPT_IN_REQUIRED")
    return result
