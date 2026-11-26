from types import SimpleNamespace
from unittest.mock import MagicMock
from uuid import uuid4

from sqlalchemy.exc import SQLAlchemyError

from app.modules.emergency.service import publish


def test_realtime_uses_only_private_participant_topics_and_minimal_payload():
    db = MagicMock()
    db.scalar.return_value = True
    row = SimpleNamespace(id=uuid4(), client_id=uuid4(), lawyer_id=uuid4(), version=3)
    publish(db, row)

    calls = db.execute.call_args_list
    assert len(calls) == 2
    for call, actor in zip(calls, (row.client_id, row.lawyer_id), strict=True):
        statement, parameters = call.args
        assert parameters == {
            "topic": f"wakeelnow:urgent:{actor}", "request": row.id, "version": 3, "user": actor, "event": "refresh",
        }
        assert ":event, :topic, true" in str(statement)
        assert "WHERE wakeelnow.urgent_realtime_allowed(:user)" in str(statement)


def test_realtime_outage_does_not_abort_persisted_state():
    db = MagicMock()
    db.scalar.return_value = True
    db.execute.side_effect = SQLAlchemyError("provider unavailable")
    row = SimpleNamespace(id=uuid4(), client_id=uuid4(), lawyer_id=uuid4(), version=3)
    publish(db, row)

    db.begin_nested.assert_called_once()
    db.rollback.assert_not_called()
