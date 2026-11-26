import pytest
from fastapi import HTTPException
from pydantic import ValidationError

from app.modules.emergency.types import CATEGORIES, BroadcastOfferCreate, Intake, Presence, PresenceHeartbeat, Target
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


def test_indrive_discovery_offer_and_radius_validation():
    intake = Intake(
        category="police-arrest",
        situation="Need urgent bail advice near Gulberg",
        mode="PHONE",
        city="Lahore",
        searchLatitude=31.5204,
        searchLongitude=74.3587,
        radiusKm=5,
        offeredAmountMinor=350000,
    )
    assert (intake.radiusKm, intake.offeredAmountMinor) == (5, 350000)
    assert intake.latitude is None

    with pytest.raises(ValidationError):
        Intake(
            category="police-arrest",
            situation="Invalid radius",
            mode="PHONE",
            city="Lahore",
            radiusKm=25,
        )

    with pytest.raises(ValidationError):
        BroadcastOfferCreate(kind="COUNTER", amountMinor=0)

    counter = BroadcastOfferCreate(kind="COUNTER", amountMinor=450000, note="Can join in 10 mins")
    assert counter.amountMinor == 450000
    hb = PresenceHeartbeat(latitude=31.5204, longitude=74.3587, accuracyM=15)
    assert hb.accuracyM == 15
