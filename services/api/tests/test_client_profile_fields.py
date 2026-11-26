import pytest
from pydantic import ValidationError

from app.modules.identity.schemas import ProfileInput
from app.modules.identity.service import update_profile


def test_client_can_manage_optional_profile_details(scenario):
    db, ids, _ = scenario
    result = update_profile(db, ids["client"], ProfileInput(
        mobileNumber="+923001234567", district="Lahore", province="Punjab",
        streetAddress="Sample address", postalCode="54000", cnicLast4="0123",
    ))
    assert result.mobileNumber == "+923001234567"
    assert result.district == "Lahore"
    assert result.province == "Punjab"
    assert result.streetAddress == "Sample address"
    assert result.postalCode == "54000"
    assert result.cnicLast4 == "0123"
    assert update_profile(db, ids["client"], ProfileInput(cnicLast4="")).cnicLast4 is None


def test_cnic_field_rejects_full_number():
    with pytest.raises(ValidationError, match="string_pattern_mismatch"):
        ProfileInput(cnicLast4="1234512345671")
