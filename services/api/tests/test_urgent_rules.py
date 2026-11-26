import pytest
from fastapi import HTTPException
from pydantic import ValidationError

from app.modules.emergency.types import CATEGORIES, Intake, Target, Presence
from app.modules.emergency.rules import transition, progress_sequence, meeting_visible


def test_all_eight_categories_and_remote_city_without_gps():
    assert len(CATEGORIES) == 8
    for category in CATEGORIES:
        item = Intake(category=category, situation="Need legal assistance", mode="PHONE", city="Lahore")
        assert item.latitude is None


@pytest.mark.parametrize("changes", [
    {"mode":"CHAT"}, {"city":""}, {"situation":" "}, {"mode":"ON_SITE"},
    {"latitude":1}, {"latitude":1,"longitude":2,"shareLocation":True},
])
def test_required_input_cannot_be_skipped(changes):
    base = dict(category="police-arrest",situation="Need urgent advice",mode="PHONE",city="Lahore")
    with pytest.raises(ValidationError):
        Intake(**{**base,**changes})


def test_manual_onsite_does_not_require_gps():
    item = Intake(category="property-eviction",situation="Eviction notice",mode="ON_SITE",
                  city="Lahore",district="Lahore",address="Meet at courthouse entrance",shareLocation=True)
    assert item.latitude is None


def test_state_authority_and_separate_onsite_progress():
    transition("PENDING_ACCEPTANCE","ACCEPTED")
    transition("PENDING_ACCEPTANCE","EXPIRED")
    progress_sequence("PREPARING","EN_ROUTE")
    with pytest.raises(HTTPException):
        transition("EXPIRED","ACCEPTED")
    with pytest.raises(HTTPException):
        progress_sequence("PREPARING","ARRIVED")
    assert not meeting_visible("PENDING_ACCEPTANCE","ON_SITE",True,"lawyer")
    assert meeting_visible("ACTIVE","ON_SITE",True,"lawyer")
    assert not meeting_visible("ACTIVE","ON_SITE",False,"lawyer")
