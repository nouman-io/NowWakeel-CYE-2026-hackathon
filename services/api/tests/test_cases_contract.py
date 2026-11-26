from uuid import uuid4
from unittest.mock import Mock
import pytest
from fastapi import HTTPException
from sqlalchemy import text

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app
from app.modules.cases import router as cases
from app.modules.emergency import router
from app.modules.emergency.types import Version
from app.modules.identity.service import read_identity
from app.modules.identity.router import current_user
from app.core.database import get_session
from test_urgent_database import activate, in_scope, search, target


def test_case_endpoints_deny_guests():
    case = uuid4()
    with TestClient(create_app(Settings(_env_file=None))) as client:
        for path in ("cases", f"cases/{case}", f"cases/{case}/messages", f"cases/{case}/documents", "case-notifications"):
            assert client.get(f"/api/v1/{path}").status_code == 401


def test_case_creation_messages_closure_and_permissions(scenario):
    db,ids,_=scenario
    client=read_identity(db,ids["client"])
    lawyer=read_identity(db,ids["lawyer"])
    unrelated=read_identity(db,ids["second"])
    activate(db,lawyer,"PHONE")
    _,intake=search(db,in_scope(db,ids),client)
    pending=router.create_request(target(intake,ids),client,db,uuid4())
    with pytest.raises(HTTPException,match="CASE_NOT_FOUND"):
        cases.source("urgent",pending.id,client,db)
    accepted=router.accept(pending.id,Version(version=pending.version),lawyer,db)
    case_id=cases.source("urgent",pending.id,client,db)["id"]
    assert cases.source("urgent",pending.id,lawyer,db)["id"]==case_id
    assert db.scalar(text("SELECT count(*) FROM wakeelnow.cases WHERE urgent_id=:id"),{"id":pending.id})==1
    assert not db.scalar(text("SELECT has_table_privilege('authenticated','wakeelnow.case_messages','SELECT')"))
    message=cases.Message(operationId=uuid4(),body="Private case message")
    with pytest.raises(HTTPException,match="CASE_NOT_FOUND"):
        cases.send_message(case_id,message,unrelated,db)
    first=cases.send_message(case_id,message,client,db)
    assert cases.send_message(case_id,message,client,db)==first
    inbox=cases.messages(case_id,lawyer,db,2**63-1)["items"]
    assert len(inbox)==1 and not inbox[0]["mine"] and inbox[0]["read_at"] is None
    assert not cases.notifications(unrelated,db,2**63-1)["items"]
    assert any(row["kind"]=="CASE_MESSAGE" for row in cases.notifications(lawyer,db,2**63-1)["items"])
    cases.read_messages(case_id,cases.ReadThrough(through=first["id"]),lawyer,db)
    assert cases.messages(case_id,client,db,2**63-1)["items"][0]["read_at"] is not None
    app=create_app(Settings(_env_file=None))
    actor=[client]
    app.dependency_overrides[current_user]=lambda: actor[0]
    app.dependency_overrides[get_session]=lambda: db
    root=f"/api/v1/cases/{case_id}/documents"
    with TestClient(app) as http:
        adapter=Mock()
        app.state.evidence_storage=adapter
        adapter.upload.side_effect=HTTPException(422,"DOCUMENT_SCAN_REJECTED")
        headers={"Content-Type":"application/pdf","X-Filename":"proof.pdf"}
        assert http.post(root,headers=headers,content=b"sample").status_code==422
        assert http.get(root).json()==[]
        adapter.upload.side_effect=None
        adapter.download.return_value=b"sample"
        creation=http.post(root,headers=headers,content=b"sample")
        assert creation.status_code==201
        url=root+"/"+creation.json()["id"]
        adapter.upload.assert_called_with(f"cases/{case_id}/{creation.json()['id']}","application/pdf",b"sample")
        actor[0]=unrelated
        assert http.get(url).status_code==404
        actor[0]=lawyer
        assert http.get(url).content==b"sample"
        assert http.delete(url).status_code==403
        actor[0]=client
        assert http.delete(url).status_code==204
        assert http.get(url).status_code==404
    with pytest.raises(HTTPException,match="CASE_LAWYER_REQUIRED"):
        cases.complete(case_id,client,db)
    cases.complete(case_id,lawyer,db)
    assert cases.detail(case_id,client,db)["status"]=="COMPLETED"
    with pytest.raises(HTTPException,match="CASE_READ_ONLY"):
        cases.send_message(case_id,message,client,db)
    router.cancel(pending.id,Version(version=accepted.version),client,db)
    assert cases.detail(case_id,client,db)["status"]=="CANCELLED"
