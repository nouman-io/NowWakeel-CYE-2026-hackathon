from base64 import b64encode
from uuid import uuid4

import pytest
from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import text

from app.modules.identity.client_verification import Decision, Submission, decide, own_status, submit
from app.modules.identity.router import require_client
from app.modules.identity.schemas import ConsentInput, Me, Permissions, ProfileInput, TERMS_VERSION
from app.modules.identity.service import bootstrap_profile, read_identity, save_consent, update_profile


class PrivateStorageDouble:
    def __init__(self):
        self.files = {}

    def upload_onboarding(self, key, mime, body):
        self.files[key] = (mime, body)


def test_client_access_requires_reviewed_cnic(scenario):
    db, ids, _ = scenario
    client = uuid4()
    db.execute(text("INSERT INTO auth.users(id) VALUES (:id)"), {"id": client})
    bootstrap_profile(db, client)
    user = update_profile(db, client, ProfileInput(displayName="Client Test", city="Lahore", language="en"))
    save_consent(db, client, ConsentInput(purpose="TERMS", policyVersion=TERMS_VERSION, granted=True))
    with pytest.raises(HTTPException, match="CLIENT_ACCESS_REQUIRED"):
        require_client(read_identity(db, client))
    store = PrivateStorageDouble()
    fields = {"legalName": "Client Test", "cnic": "00000-0000000-0"}
    front = {"mime": "image/png", "content": b64encode(b"unreadable image").decode()}
    with pytest.raises(ValidationError, match="back"):
        Submission(**fields, front=front)
    submitted = submit(db, user, Submission(**fields, front=front, back=front), store)
    assert submitted["state"] == "SUBMITTED"
    assert "cnic" not in own_status(user, db)
    assert len(store.files) == 2
    with pytest.raises(HTTPException, match="CLIENT_ACCESS_REQUIRED"):
        require_client(read_identity(db, client))
    decision = Decision(version=submitted["version"], decision="APPROVED", reason="Synthetic review note")
    with pytest.raises(HTTPException, match="REVIEW_NOT_AUTHORIZED"):
        decide(client, decision, user, db)
    admin = Me(id=ids["reviewer"], verified=True, permissions=Permissions(roles=["admin"]))
    assert len(set(store.files.values())) == 1
    correction = Decision(version=submitted["version"], decision="CHANGES_REQUESTED", reason="Replace the CNIC back.")
    assert decide(client, correction, admin, db)["state"] == "CHANGES_REQUESTED"
    empty = {"mime": "image/png", "content": ""}
    resubmitted = submit(db, user, Submission(**fields, front=front, back=empty), store)
    assert resubmitted["state"] == "SUBMITTED"
    assert store.files[f"clients/{client}/{resubmitted['version']}/back"] == ("image/png", b"")
    with pytest.raises(HTTPException, match="CLIENT_ACCESS_REQUIRED"):
        require_client(read_identity(db, client))
    decision = Decision(version=resubmitted["version"], decision="APPROVED", reason="Synthetic review note")
    assert decide(client, decision, admin, db)["state"] == "APPROVED"
    assert require_client(read_identity(db, client)).profileComplete
    assert db.scalar(text("SELECT cnic FROM wakeelnow.client_verifications WHERE user_id=:id"), {"id": client}) is None
