from uuid import uuid4
from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError
from sqlalchemy.orm import Session

from app.modules.emergency import router,service
from app.modules.emergency.types import BroadcastOfferCreate, BroadcastStart, ChooseOffer, Intake, Presence, PresenceHeartbeat, Progress, Target, Version
from app.modules.identity.service import read_identity


def in_scope(db,ids,**changes):
    options=dict(category="family-safety-protection",situation="Synthetic urgent issue",mode="PHONE",city="Lahore")
    row=service.save_intake(db,ids["client"],Intake(**{**options,**changes}))
    return row


def activate(db,lawyer,*modes):
    service.set_presence(db,lawyer,Presence(accepting=True,categories=["family-safety-protection"],modes=list(modes)))
    assert service.heartbeat(db,lawyer)["fresh"]


def target(row,ids,**changes):
    options=dict(intakeId=row.id,intakeVersion=row.version,lawyerId=ids["lawyer"],
                 serviceId=ids["service"],feeVersionId=ids["fee"],agreed=True)
    return Target(**{**options,**changes})


def search(db,row,client):
    found=router.available_lawyers(row.id,client,db)
    return found,service.intake(db,client.id,row.id)


def test_real_query_requires_fresh_matching_approved_capacity(scenario):
    db,ids,_=scenario
    client=read_identity(db,ids["client"])
    lawyer=read_identity(db,ids["lawyer"])
    row=in_scope(db,ids)
    assert search(db,row,client)[0]==[]
    activate(db,lawyer,"PHONE")
    assert [r["lawyerId"] for r in search(db,row,client)[0]]==[lawyer.id]
    assert service.candidates(db,row,ids["other"])==[]
    assert search(db,in_scope(db,ids,district="Other district"),client)[0]==[]
    assert search(db,in_scope(db,ids,category="cybercrime-digital-threats"),client)[0]==[]
    db.execute(text("UPDATE wakeelnow.urgent_presence SET heartbeat_at=now()-interval '2 minutes' WHERE lawyer_id=:id"),{"id":lawyer.id})
    assert service.candidates(db,row)==[]
    service.heartbeat(db,lawyer)
    db.execute(text("UPDATE wakeelnow.user_profiles SET status='SUSPENDED' WHERE id=:id"),{"id":lawyer.id})
    assert service.candidates(db,row)==[]


def test_targeted_idempotent_request_decline_retry_expiry_and_handoff(scenario):
    db,ids,_=scenario
    client=read_identity(db,ids["client"])
    lawyer=read_identity(db,ids["lawyer"])
    activate(db,lawyer,"PHONE")
    row=in_scope(db,ids)
    with pytest.raises(HTTPException,match="URGENT_INTAKE_CONFLICT"):
        service.create_request(db,client,uuid4(),target(row,ids))
    _,row=search(db,row,client)
    with pytest.raises(HTTPException,match="URGENT_LAWYER_OR_QUOTE_UNAVAILABLE"):
        service.create_request(db,client,uuid4(),target(row,ids,feeVersionId=uuid4()))
    request_key=uuid4()
    first=router.create_request(target(row,ids),client,db,request_key)
    assert first.state=="PENDING_ACCEPTANCE" and first.quote.amountMinor==85000
    assert router.create_request(target(row,ids),client,db,request_key).id==first.id
    assert service.candidates(db,row)==[]
    with pytest.raises(HTTPException,match="URGENT_ROLE_REQUIRED"):
        router.accept(first.id,Version(version=first.version),client,db)
    with pytest.raises(HTTPException,match="URGENT_REQUEST_NOT_FOUND"):
        router.read_request(first.id,read_identity(db,ids["second"]),db)
    with pytest.raises(HTTPException,match="CASE_HANDOFF_NOT_READY"):
        router.handoff(first.id,client,db)
    assert router.decline(first.id,Version(version=first.version),lawyer,db).state=="DECLINED"
    second=router.create_request(target(row,ids),client,db,uuid4())
    assert second.id!=first.id
    db.execute(text("UPDATE wakeelnow.urgent_requests SET expires_at=now()-interval '1 minute' WHERE id=:id"),{"id":second.id})
    assert router.read_request(second.id,client,db).state=="EXPIRED"
    third=router.create_request(target(row,ids),client,db,uuid4())
    accepted=router.accept(third.id,Version(version=third.version),lawyer,db)
    assert accepted.state=="ACTIVE"
    assert [item.event for item in accepted.history][-3:]==["ACCEPTED","CONFIRMED","ACTIVE"]
    with pytest.raises(HTTPException,match="URGENT_VERSION_CONFLICT"):
        router.cancel(third.id,Version(version=third.version),client,db)
    assert router.handoff(third.id,client,db)["status"]=="READY"
    assert router.progress(third.id,Progress(version=accepted.version,step="COMPLETED"),lawyer,db).state=="COMPLETED"


def test_manual_onsite_progress_and_scoped_revocable_meeting(scenario):
    from datetime import timedelta
    from app.modules.emergency.location_routes import SharePosition, StartSharing, confirm_position_consent, get_position, share_position, start_position, stop_position
    from app.modules.emergency.service import clock

    db,ids,_=scenario
    client=read_identity(db,ids["client"])
    lawyer=read_identity(db,ids["lawyer"])
    db.execute(text("UPDATE wakeelnow.service_offerings SET modes=ARRAY['ON_SITE'] WHERE id=:id"),{"id":ids["service"]})
    activate(db,lawyer,"ON_SITE")
    row=in_scope(db,ids,mode="ON_SITE",district="Lahore",address="Synthetic courthouse entrance",shareLocation=True)
    _,row=search(db,row,client)
    pending=router.create_request(target(row,ids),client,db,uuid4())
    assert router.read_request(pending.id,lawyer,db).meeting is None
    with pytest.raises(HTTPException, match="ONSITE_LOCATION_UNAVAILABLE"):
        start_position(pending.id,StartSharing(),lawyer,db)
    with pytest.raises(HTTPException, match="ONSITE_LOCATION_UNAVAILABLE"):
        get_position(pending.id,lawyer,db)
    accepted=router.accept(pending.id,Version(version=pending.version),lawyer,db)
    assert accepted.meeting.address=="Synthetic courthouse entrance" and accepted.meeting.latitude is None
    assert accepted.progress=="PREPARING"
    with pytest.raises(HTTPException, match="GPS_CLIENT_CONSENT_REQUIRED"):
        start_position(pending.id,StartSharing(),lawyer,db)
    confirm_position_consent(pending.id,client,db)
    assert get_position(pending.id,client,db).lawyer is None
    outsider = read_identity(db,ids["second"])
    with pytest.raises(HTTPException, match="URGENT_REQUEST_NOT_FOUND"):
        get_position(pending.id,outsider,db)
    session = start_position(pending.id,StartSharing(allowRouting=True),lawyer,db)
    point = SharePosition(latitude=31.5,longitude=74.3,accuracyM=12,observedAt=clock(db),sharingId=session.sharingId)
    with pytest.raises(HTTPException, match="URGENT_PARTICIPANT_REQUIRED"):
        share_position(pending.id,point,client,db)
    share_position(pending.id,point,lawyer,db)
    shared = get_position(pending.id,client,db)
    assert (shared.lawyer.latitude,shared.lawyer.longitude) == (31.5,74.3)
    assert share_position(pending.id,point,lawyer,db).lawyer.version == shared.lawyer.version
    assert not shared.routingAllowed
    with pytest.raises(HTTPException, match="GPS_SAMPLE_STALE"):
        share_position(pending.id,point.model_copy(update={"observedAt":clock(db)-timedelta(minutes=1)}),lawyer,db)
    db.execute(text("UPDATE wakeelnow.urgent_positions SET observed_at=now()-interval '2 minutes' WHERE request_id=:id"),
               {"id":pending.id})
    assert get_position(pending.id,client,db).lawyer is None
    stop_position(pending.id,lawyer,db,session.sharingId)
    with pytest.raises(HTTPException, match="GPS_SHARING_ENDED"):
        share_position(pending.id,point,lawyer,db)
    renewed = start_position(pending.id,StartSharing(),lawyer,db)
    point = point.model_copy(update={"sharingId":renewed.sharingId,"observedAt":clock(db)})
    share_position(pending.id,point,lawyer,db)
    with pytest.raises(HTTPException,match="URGENT_PROGRESS_CONFLICT"):
        router.progress(pending.id,Progress(version=accepted.version,step="ARRIVED"),lawyer,db)
    advanced=router.progress(pending.id,Progress(version=accepted.version,step="EN_ROUTE"),lawyer,db)
    revoked=router.revoke_location(pending.id,Version(version=advanced.version),client,db)
    assert revoked.meeting is None and router.read_request(pending.id,lawyer,db).meeting is None
    assert db.scalar(text("SELECT count(*) FROM wakeelnow.urgent_positions WHERE request_id=:id"),{"id":pending.id}) == 0
    assert router.read_request(pending.id,client,db).progress=="EN_ROUTE"
    with pytest.raises(HTTPException, match="ONSITE_LOCATION_UNAVAILABLE"):
        start_position(pending.id,StartSharing(),lawyer,db)
    assert router.cancel(pending.id,Version(version=revoked.version),client,db).state=="CANCELLED"
    with pytest.raises(HTTPException, match="ONSITE_LOCATION_UNAVAILABLE"):
        share_position(pending.id,point,lawyer,db)
    assert not db.scalar(text("SELECT has_table_privilege('authenticated','wakeelnow.urgent_positions','SELECT')"))


def test_urgent_accept_and_cancel_share_the_same_database_lock(sandbox):
    engine,ids,_=sandbox
    # Other database sessions need a visible pending fixture. This setup is
    # confined to the disposable cluster. Both competing mutations roll back.
    with Session(engine) as setup:
        client=read_identity(setup,ids["client"])
        lawyer=read_identity(setup,ids["lawyer"])
        activate(setup,lawyer,"PHONE")
        _,row=search(setup,in_scope(setup,ids),client)
        pending=router.create_request(target(row,ids),client,setup,uuid4())

    with engine.connect() as connection, connection.begin() as transaction:
        with Session(bind=connection,join_transaction_mode="rollback_only") as writer:
            client=read_identity(writer,ids["client"])
            assert router.cancel(pending.id,Version(version=pending.version),client,writer).state=="CANCELLED"

            def competing_accept():
                with Session(engine) as competitor:
                    competitor.execute(text("SET LOCAL lock_timeout='250ms'"))
                    lawyer=read_identity(competitor,ids["lawyer"])
                    with pytest.raises(DBAPIError) as error:
                        router.accept(pending.id,Version(version=pending.version),lawyer,competitor)
                    assert error.value.orig.sqlstate=="55P03"
                    competitor.rollback()

            with ThreadPoolExecutor(max_workers=1) as pool:
                pool.submit(competing_accept).result(timeout=5)
        transaction.rollback()

    with engine.connect() as connection, connection.begin() as transaction:
        with Session(bind=connection,join_transaction_mode="rollback_only") as retry:
            lawyer=read_identity(retry,ids["lawyer"])
            assert router.accept(pending.id,Version(version=pending.version),lawyer,retry).state=="ACTIVE"
        transaction.rollback()


def test_indrive_5_to_10km_proximity_broadcast_and_offer_choice(scenario):
    db, ids, _ = scenario
    client = read_identity(db, ids["client"])
    lawyer = read_identity(db, ids["lawyer"])

    # Lawyer online WITHOUT location ON -> hidden from GPS proximity search
    service.set_presence(db, lawyer, Presence(accepting=True, categories=["family-safety-protection"], modes=["PHONE"]))
    service.heartbeat(db, lawyer)

    # Client at Liberty Market Lahore (31.5105, 74.3441), 5 km radius, PKR 3,000 offer
    intake = service.save_intake(db, client.id, Intake(
        category="family-safety-protection",
        situation="Need urgent legal advice near Liberty",
        mode="PHONE",
        city="Lahore",
        searchLatitude=31.5105,
        searchLongitude=74.3441,
        radiusKm=5,
        offeredAmountMinor=300000,
    ))
    assert service.candidates(db, intake) == []

    # Lawyer turns location ON ~7.5 km away (31.5750, 74.3441) -> outside 5 km, inside 10 km
    service.heartbeat(db, lawyer, PresenceHeartbeat(latitude=31.5750, longitude=74.3441, accuracyM=20))
    assert service.candidates(db, intake) == []

    # Expand broadcast to 10 km -> lawyer appears with distance
    dispatch = router.start_broadcast(
        intake.id,
        BroadcastStart(intakeVersion=intake.version, offeredAmountMinor=300000, radiusKm=10),
        client,
        db,
    )
    assert len(dispatch["candidates"]) == 1
    assert 5.0 < dispatch["candidates"][0]["distanceKm"] <= 10.0

    # Lawyer sees broadcast on radar and sends counter-offer
    radar = router.lawyer_radar(lawyer, db)
    assert len(radar["items"]) == 1
    assert radar["items"][0]["offeredAmountMinor"] == 300000
    offer = router.respond_radar(
        intake.id,
        BroadcastOfferCreate(kind="COUNTER", amountMinor=400000, note="Available right now"),
        lawyer,
        db,
    )
    assert offer["offeredAmountMinor"] == 400000

    # Client sees live counter-offer and accepts it -> active request & case handoff ready
    live_dispatch = router.get_dispatch(intake.id, client, db)
    assert len(live_dispatch["offers"]) == 1
    active = router.choose_offer(
        intake.id,
        offer["id"],
        ChooseOffer(intakeVersion=live_dispatch["intake"].version, offerVersion=offer["version"], agreed=True),
        client,
        db,
    )
    assert active.state == "ACTIVE"
    assert active.quote.amountMinor == 400000
    assert active.handoff == "READY"
