from datetime import datetime, timedelta, timezone

import pytest
from fastapi import HTTPException
from pydantic import ValidationError

from app.modules.non_emergency.booking_rules import allowed, aligned_slot, after_accept, handoff
from app.modules.non_emergency.booking_types import Draft

ID = "11111111-1111-4111-8111-111111111111"

def test_price_and_missing_booking_inputs_are_rejected():
    fields = dict(intakeId=ID, lawyerId=ID, serviceId=ID, windowId=ID,
                  startsAt="2027-01-01T12:00:00+05:00", mode="PHONE")
    for field in ("intakeId","lawyerId","serviceId"):
        with pytest.raises(ValidationError):
            Draft.model_validate({key:value for key,value in fields.items() if key != field})
    with pytest.raises(ValidationError):
        Draft.model_validate({**fields, "amountMinor": 1})

def test_slot_is_timezone_aware_aligned_and_fits():
    start = datetime(2027, 1, 1, 7, tzinfo=timezone.utc)
    end = start + timedelta(hours=1)
    assert aligned_slot(start + timedelta(minutes=30), start, end, 30)
    assert not aligned_slot(start + timedelta(minutes=20), start, end, 30)
    assert not aligned_slot(end, start, end, 30)

def test_invalid_or_terminal_transitions_are_denied():
    allowed("REQUESTED", "ACCEPTED")
    allowed("RESCHEDULE_PROPOSED", "REQUESTED")
    for old,new in [("DRAFT","ACTIVE"),("CANCELLED","ACCEPTED"),("EXPIRED","ACTIVE")]:
        with pytest.raises(HTTPException):
            allowed(old,new)

def test_payment_gate_controls_handoff():
    assert after_accept(False) == "ACTIVE"
    assert after_accept(True) == "PAYMENT_REQUIRED"
    assert handoff("PAYMENT_REQUIRED") == "AWAITING_PAYMENT"
    assert handoff("ACTIVE") == "READY"
    assert handoff("CANCELLED") == "UNAVAILABLE"
