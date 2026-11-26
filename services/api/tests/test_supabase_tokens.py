from datetime import datetime, timedelta, timezone

import httpx
import jwt
import pytest
from fastapi import HTTPException

from app.core.auth import SupabaseTokenVerifier

ORIGIN = "https://identity-test.supabase.co"
SUBJECT = "ac93bf34-d78d-4a1d-aa72-e3ad76a3283e"


def token(**overrides):
    now = datetime.now(timezone.utc)
    claims = {
        "iss": ORIGIN + "/auth/v1", "aud": "authenticated", "sub": SUBJECT,
        "iat": now, "exp": now + timedelta(minutes=5), "role": "authenticated",
    }
    return jwt.encode({**claims, **overrides}, "unit-test-signing-key-for-hosted-auth-double", algorithm="HS256")


@pytest.mark.parametrize("claims", [
    {"exp": 1}, {"aud": "other"}, {"iss": "https://other.example/auth/v1"},
    {"role": "service_role"}, {"is_anonymous": True},
    {"sub": "not-a-uuid"},
])
def test_invalid_claims_are_rejected_before_provider_call(claims):
    def unexpected(_request):
        pytest.fail("A locally invalid JWT must not reach the provider")

    with httpx.Client(transport=httpx.MockTransport(unexpected)) as client:
        verifier = SupabaseTokenVerifier(ORIGIN, "test-publishable-key", client)
        with pytest.raises(HTTPException) as result:
            verifier.verify(token(**claims))
    assert result.value.status_code == 401


@pytest.mark.parametrize("provider_status,user,expected", [
    (401, {}, 401),
    (200, {"id": SUBJECT}, 403),
    (200, {"id": "88888888-8888-4888-8888-888888888888", "email_confirmed_at": "x"}, 401),
    (200, {"id": SUBJECT, "email_confirmed_at": "2026-11-25T00:00:00Z"}, 200),
    (429, {}, 429),
    (503, {}, 503),
])
def test_provider_signature_and_verified_user_are_required(provider_status, user, expected):
    signed = token(user_metadata={"role": "admin"})

    def provider(request):
        assert request.url == ORIGIN + "/auth/v1/user"
        assert request.headers["authorization"] == f"Bearer {signed}"
        return httpx.Response(provider_status, json=user)

    with httpx.Client(transport=httpx.MockTransport(provider)) as client:
        verifier = SupabaseTokenVerifier(ORIGIN, "test-publishable-key", client)
        if expected == 200:
            assert str(verifier.verify(signed).subject) == SUBJECT
        else:
            with pytest.raises(HTTPException) as result:
                verifier.verify(signed)
            assert result.value.status_code == expected
