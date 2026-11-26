"""Booking fixtures and races for an explicitly disposable loopback PostgreSQL database."""

from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError
from sqlalchemy.orm import Session

from app.modules.identity.service import read_identity
from app.modules.non_emergency import booking_actions as actions, booking_service as store
from app.modules.non_emergency.booking_router import action, actor_side
from app.modules.non_emergency.booking_types import Cancel, Draft, Reschedule, ResponseToProposal, Submission, Version


def draft(ids,start,who="client",**changes):
    fields = dict(lawyerId=ids["lawyer"],serviceId=ids["service"],windowId=ids["window"],startsAt=start,mode="PHONE",
                  intakeId=ids["intake"] if who=="client" else ids["second_intake"])
    return Draft(**{**fields,**changes})


def submission(row):
    return Submission(version=row.version,feeVersionId=row.fee_version_id,
                      termsVersion="planned-development-1",agreed=True)


def test_bookings_reserve_authoritative_slots_and_scope(scenario):
    db,ids,start = scenario
    client = read_identity(db,ids["client"])
    other = read_identity(db,ids["second"])
    lawyer = read_identity(db,ids["lawyer"])
    row = store.create(db,client,draft(ids,start),False)
    assert row.amount_minor == 85000
    with pytest.raises(HTTPException,match="BOOKING_NOT_FOUND"):
        store.booking(db,row.id,lawyer.id)
    with pytest.raises(HTTPException,match="CONFIRMED_BRIEF_REQUIRED"):
        store.create(db,other,draft(ids,start),False)
    with pytest.raises(HTTPException,match="BOOKING_SERVICE_INELIGIBLE"):
        store.offer(db,ids["service"],ids["other"])
    with pytest.raises(HTTPException,match="INVALID_APPOINTMENT_SLOT"):
        store.validate_slot(db,ids["lawyer"],draft(ids,start+timedelta(minutes=1)),store.offer(db,ids["service"]))
    key = uuid4()
    payload = submission(row)
    reply = action(db,client,row.id,key,"submit",payload,actions.submit,"client")
    assert reply["state"] == "REQUESTED"
    assert action(db,client,row.id,key,"submit",payload,actions.submit,"client")["version"] == reply["version"]
    with pytest.raises(HTTPException,match="BOOKING_NOT_FOUND"):
        store.booking(db,row.id,other.id)
    with pytest.raises(HTTPException,match="BOOKING_ROLE_REQUIRED"):
        action(db,client,row.id,uuid4(),"accept",Version(version=reply["version"]),actions.accept,"lawyer")
    with pytest.raises(HTTPException,match="APPOINTMENT_SLOT_TAKEN"):
        store.create(db,other,draft(ids,start,"second"),False)
    slots = store.available(db,ids["service"],start,start+timedelta(days=1))["items"]
    assert start not in [slot["startsAt"] for slot in slots]
    accepted = action(db,lawyer,row.id,uuid4(),"accept",Version(version=reply["version"]),actions.accept,"lawyer")
    assert [event["state"] for event in accepted["history"]] == ["DRAFT","REQUESTED","ACCEPTED","CONFIRMED","ACTIVE"]
    assert accepted["caseHandoff"]["status"] == "READY"
    assert db.scalar(text("SELECT count(*) FROM wakeelnow.cases WHERE booking_id=:id"),{"id":row.id})==1
    with pytest.raises(HTTPException,match="BOOKING_VERSION_CONFLICT"):
        action(db,client,row.id,uuid4(),"cancel",Cancel(version=reply["version"],reason="Stale race"),
               actions.cancel)
    assert action(db,client,row.id,uuid4(),"cancel",Cancel(version=accepted["version"],reason="Changed plans"),
                  actions.cancel)["state"] == "CANCELLED"
    assert store.create(db,other,draft(ids,start,"second"),False).state == "DRAFT"


@pytest.mark.parametrize("accept_new",[True,False])
def test_proposal_and_payment_gate(scenario,accept_new):
    db,ids,start = scenario
    client = read_identity(db,ids["client"])
    lawyer = read_identity(db,ids["lawyer"])
    row = store.create(db,client,draft(ids,start),True)
    row = actions.submit(db,row,client,submission(row))
    proposed = actions.propose(db,row,lawyer,Reschedule(
        version=row.version,windowId=ids["window"],startsAt=start+timedelta(minutes=30),mode="PHONE"))
    response = actions.resolve_proposal(db,proposed,client,ResponseToProposal(version=proposed.version,accept=accept_new))
    if accept_new:
        assert response.state == "PAYMENT_REQUIRED" and response.payment_status == "UNPAID"
        assert response.starts_at == start+timedelta(minutes=30)
        assert store.detail(db,response,client.id)["caseHandoff"]["status"] == "AWAITING_PAYMENT"
        assert not db.scalar(text("SELECT EXISTS(SELECT 1 FROM wakeelnow.cases WHERE booking_id=:id)"),{"id":row.id})
        with pytest.raises(HTTPException,match="INVALID_BOOKING_TRANSITION"):
            actions.complete(db,response,lawyer,None)
    else:
        assert response.state == "REQUESTED" and response.starts_at == start


def test_expiry_and_suspended_lawyer(scenario):
    db,ids,start = scenario
    client = read_identity(db,ids["client"])
    row = store.create(db,client,draft(ids,start),False)
    row = actions.submit(db,row,client,submission(row))
    db.execute(text("UPDATE wakeelnow.planned_requests SET expires_at=now()-interval '1 minute' WHERE id=:id"),{"id":row.id})
    assert store.expire(db,store.booking(db,row.id,client.id,lock=True)).state == "EXPIRED"
    db.execute(text("UPDATE wakeelnow.user_profiles SET status='SUSPENDED' WHERE id=:id"),{"id":ids["lawyer"]})
    with pytest.raises(HTTPException,match="BOOKING_SERVICE_INELIGIBLE"):
        store.offer(db,ids["service"])


def test_competing_sessions_share_the_lawyer_capacity_lock(sandbox):
    engine,ids,start = sandbox
    with engine.connect() as connection, connection.begin() as transaction:
        with Session(bind=connection,join_transaction_mode="rollback_only") as writer:
            client = read_identity(writer,ids["client"])
            row = store.create(writer,client,draft(ids,start),False)
            actions.submit(writer,row,client,submission(row))

            def competing_booking():
                with Session(engine) as competitor:
                    competitor.execute(text("SET LOCAL lock_timeout='250ms'"))
                    second = read_identity(competitor,ids["second"])
                    with pytest.raises(DBAPIError) as error:
                        store.create(competitor,second,draft(ids,start,"second"),False)
                    assert error.value.orig.sqlstate == "55P03"
                    competitor.rollback()

            with ThreadPoolExecutor(max_workers=1) as pool:
                pool.submit(competing_booking).result(timeout=5)
        transaction.rollback()
    with Session(engine) as retry:
        second = read_identity(retry,ids["second"])
        assert store.create(retry,second,draft(ids,start,"second"),False).state == "DRAFT"
        retry.rollback()


def test_concurrent_accept_and_cancel_serialize(sandbox):
    engine,ids,_ = sandbox
    booking_id = ids["race_request"]
    with engine.connect() as connection, connection.begin() as transaction:
        with Session(bind=connection,join_transaction_mode="rollback_only") as writer:
            client = read_identity(writer,ids["second"])
            original = store.booking(writer,booking_id,client.id)
            cancelled = action(writer,client,booking_id,uuid4(),"cancel",
                               Cancel(version=original.version,reason="Concurrent cancellation"),actions.cancel)
            assert cancelled["state"] == "CANCELLED"

            def competing_acceptance():
                with Session(engine) as competitor:
                    competitor.execute(text("SET LOCAL lock_timeout='250ms'"))
                    lawyer = read_identity(competitor,ids["lawyer"])
                    with pytest.raises(DBAPIError) as error:
                        action(competitor,lawyer,booking_id,uuid4(),"accept",Version(version=original.version),
                               actions.accept,"lawyer")
                    assert error.value.orig.sqlstate == "55P03"
                    competitor.rollback()

            with ThreadPoolExecutor(max_workers=1) as pool:
                pool.submit(competing_acceptance).result(timeout=5)
        transaction.rollback()
    with engine.connect() as connection, connection.begin() as transaction:
        with Session(bind=connection,join_transaction_mode="rollback_only") as retry:
            lawyer = read_identity(retry,ids["lawyer"])
            reply = action(retry,lawyer,booking_id,uuid4(),"accept",Version(version=original.version),
                           actions.accept,"lawyer")
            assert reply["state"] == "ACTIVE"
        transaction.rollback()
