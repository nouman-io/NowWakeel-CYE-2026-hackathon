from uuid import uuid4

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import text

from app.core.config import Settings
from app.main import create_app
from app.modules.emergency import calls
from app.modules.identity.service import read_identity
from test_urgent_database import activate, in_scope, search, target
from app.modules.emergency import router
from app.modules.emergency.types import Version


def test_guest_cannot_view_or_signal_calls():
    with TestClient(create_app(Settings(_env_file=None))) as client:
        response = client.get(f"/api/v1/emergency/requests/{uuid4()}/communication")
        assert response.status_code == 401


def test_rejects_invalid_signaling_payload():
    with pytest.raises(ValidationError):
        calls.Signal(callId=uuid4(),messageId=uuid4(),kind="ice",payload='{"candidate": "bad"}')


@pytest.mark.parametrize(("engagement_mode", "call_mode"), [("PHONE","voice"),("VIDEO","video")])
def test_private_call_lifecycle_and_signaling(scenario, engagement_mode, call_mode):
    db, ids, _ = scenario
    client = read_identity(db,ids["client"])
    lawyer = read_identity(db,ids["lawyer"])
    outsider = read_identity(db,ids["second"])
    db.execute(text("UPDATE wakeelnow.service_offerings SET modes=ARRAY[:mode] WHERE id=:id"),
               {"mode":engagement_mode,"id":ids["service"]})
    activate(db,lawyer,engagement_mode)
    _, intake = search(db,in_scope(db,ids,mode=engagement_mode),client)
    request = router.create_request(target(intake,ids),client,db,uuid4())
    attempt = calls.Start(mode=call_mode,attemptId=uuid4())
    with pytest.raises(HTTPException,match="CALL_ENGAGEMENT_UNAVAILABLE"):
        calls.start(request.id,attempt,client,db)
    accepted = router.accept(request.id,Version(version=request.version),lawyer,db)
    with pytest.raises(HTTPException,match="CALL_MODE_UNAVAILABLE"):
        calls.start(request.id,calls.Start(mode="video" if call_mode=="voice" else "voice",attemptId=uuid4()),client,db)
    call = calls.start(request.id,attempt,client,db)
    assert call.state == "ringing" and calls.read(request.id,lawyer,db).incoming
    assert calls.start(request.id,attempt,client,db).id == call.id
    with pytest.raises(HTTPException,match="CALL_ALREADY_ACTIVE"):
        calls.start(request.id,calls.Start(mode=call_mode,attemptId=uuid4()),lawyer,db)
    with pytest.raises(HTTPException,match="URGENT_REQUEST_NOT_FOUND"):
        calls.read(request.id,outsider,db)
    reference = calls.Session(callId=call.id)
    with pytest.raises(HTTPException,match="CALL_RECIPIENT_REQUIRED"):
        calls.action(request.id,"accept",reference,client,db)
    assert calls.action(request.id,"accept",reference,lawyer,db).state=="connecting"
    offer = calls.Signal(callId=call.id,messageId=uuid4(),kind="offer",payload="v=0\r\n")
    calls.signal(request.id,offer,client,db)
    calls.signal(request.id,offer,client,db)
    assert len(calls.signals(request.id,call.id,lawyer,db,0))==1
    assert not calls.signals(request.id,call.id,client,db,0)
    link = calls.LinkState(callId=call.id,state="connected")
    assert calls.link(request.id,link,client,db).state=="connecting"
    assert calls.link(request.id,link,lawyer,db).state=="connected"
    assert calls.action(request.id,"end",reference,lawyer,db).state=="ended"
    assert not db.scalar(text("SELECT has_table_privilege('authenticated','wakeelnow.urgent_call_signals','SELECT')"))
    missed = calls.start(request.id,calls.Start(mode=call_mode,attemptId=uuid4()),client,db)
    db.execute(text("UPDATE wakeelnow.urgent_calls SET expires_at=now()-interval '1 second' WHERE id=:id"),{"id":missed.id})
    assert calls.read(request.id,client,db).state=="missed"
    declined = calls.start(request.id,calls.Start(mode=call_mode,attemptId=uuid4()),client,db)
    declined_ref = calls.Session(callId=declined.id)
    assert calls.action(request.id,"reject",declined_ref,lawyer,db).state=="rejected"
    with pytest.raises(HTTPException,match="CALL_STATE_CONFLICT"):
        calls.action(request.id,"accept",declined_ref,lawyer,db)
    db.execute(text("UPDATE wakeelnow.lawyer_profiles SET services_active=false WHERE user_id=:id"),{"id":lawyer.id})
    with pytest.raises(HTTPException,match="CALL_PARTICIPANTS_UNAVAILABLE"):
        calls.read(request.id,client,db)
    router.cancel(request.id,Version(version=accepted.version),client,db)
    with pytest.raises(HTTPException,match="CALL_ENGAGEMENT_UNAVAILABLE"):
        calls.start(request.id,calls.Start(mode=call_mode,attemptId=uuid4()),client,db)
