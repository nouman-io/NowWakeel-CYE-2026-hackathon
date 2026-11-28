from types import SimpleNamespace
from unittest.mock import Mock
from uuid import uuid4

import pytest
from fastapi import HTTPException

from app.modules.verification import router as verification


@pytest.mark.parametrize(("role", "state", "allowed"), [
    ("admin", "APPROVED", True),
    ("reviewer", "APPROVED", False),
    ("admin", "UNDER_REVIEW", False),
])
def test_approved_record_visibility_does_not_open_other_reviews(monkeypatch, role, state, allowed):
    row = SimpleNamespace(state=state, reviewer_id=uuid4(), lawyer_id=uuid4())
    detail = Mock(return_value={"state": state})
    monkeypatch.setattr(verification.service, "find", Mock(return_value=row))
    monkeypatch.setattr(verification.service, "detail", detail)
    user = SimpleNamespace(id=uuid4(), permissions=SimpleNamespace(roles=[role]))
    key, db = uuid4(), Mock()

    if allowed:
        assert verification.review_details(key, user, db) == {"state": state}
        detail.assert_called_once_with(db, row)
    else:
        with pytest.raises(HTTPException) as error:
            verification.review_details(key, user, db)
        assert error.value.status_code == 404
        detail.assert_not_called()
