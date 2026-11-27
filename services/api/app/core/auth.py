"""Verify access tokens with the configured Supabase Auth project."""

from concurrent.futures import Future
from dataclasses import dataclass
from hashlib import sha256
from threading import Lock
from time import perf_counter
from typing import Annotated
from uuid import UUID

import httpx
import jwt
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

bearer = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class Principal:
    subject: UUID


class SupabaseTokenVerifier:
    def __init__(self, origin: str, publishable_key: str, client: httpx.Client):
        self.issuer = f"{origin.rstrip('/')}/auth/v1"
        self.publishable_key = publishable_key
        self.client = client
        self._lock = Lock()
        self._in_flight: dict[bytes, Future[httpx.Response]] = {}

    def _fetch_user(self, token: str) -> httpx.Response:
        key = sha256(token.encode()).digest()
        with self._lock:
            pending = self._in_flight.get(key)
            leader = pending is None
            if pending is None:
                pending = Future()
                self._in_flight[key] = pending
        if not leader:
            return pending.result()

        try:
            response = self.client.get(
                f"{self.issuer}/user",
                headers={"apikey": self.publishable_key, "Authorization": f"Bearer {token}"},
            )
        except BaseException as exc:
            with self._lock:
                del self._in_flight[key]
            pending.set_exception(exc)
            raise
        else:
            with self._lock:
                del self._in_flight[key]
            pending.set_result(response)
            return response

    def verify(self, token: str) -> Principal:
        if len(token) > 8192:
            raise HTTPException(401, "INVALID_SESSION")
        try:
            # Supabase verifies the signature before any decoded claim is trusted.
            header = jwt.get_unverified_header(token)
            if header.get("alg") not in {"HS256", "ES256", "RS256", "EdDSA"}:
                raise ValueError("Unexpected algorithm")
            claims = jwt.decode(
                token,
                issuer=self.issuer,
                audience="authenticated",
                options={
                    "verify_signature": False,
                    "verify_iss": True,
                    "verify_aud": True,
                    "verify_exp": True,
                    "verify_iat": True,
                    "verify_nbf": True,
                    "require": ["iss", "aud", "exp", "iat", "sub"],
                },
            )
            subject = UUID(claims["sub"])
            if claims.get("role") != "authenticated" or claims.get("is_anonymous", False):
                raise ValueError("Unexpected token purpose")
        except (jwt.PyJWTError, ValueError, TypeError, AttributeError):
            raise HTTPException(401, "INVALID_SESSION") from None

        try:
            response = self._fetch_user(token)
            if response.status_code == 429:
                raise HTTPException(429, "AUTH_RATE_LIMITED")
            if response.status_code in {400, 401, 403, 404}:
                raise HTTPException(401, "INVALID_SESSION")
            response.raise_for_status()
            user = response.json()
        except (httpx.HTTPError, ValueError):
            raise HTTPException(503, "AUTH_UNAVAILABLE") from None

        if not isinstance(user, dict) or user.get("id") != str(subject) or user.get("is_anonymous"):
            raise HTTPException(401, "INVALID_SESSION")
        if not user.get("email_confirmed_at"):
            raise HTTPException(403, "EMAIL_VERIFICATION_REQUIRED")
        return Principal(subject=subject)


def require_principal(
    request: Request,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> Principal:
    if credentials is None:
        raise HTTPException(401, "LOGIN_REQUIRED")
    verifier = request.app.state.token_verifier
    if verifier is None:
        raise HTTPException(503, "AUTH_UNAVAILABLE")
    started = perf_counter()
    try:
        return verifier.verify(credentials.credentials)
    finally:
        request.state.auth_duration_ms = round((perf_counter() - started) * 1000, 1)
