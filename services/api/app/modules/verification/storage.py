import os
import subprocess
import tempfile
from pathlib import Path

import httpx
import jwt
from fastapi import HTTPException

from app.core.config import Settings
from app.modules.verification.content import validate_content
from app.modules.verification.schemas import MAX_BYTES

BUCKET = "wakeelnow-verification"
ALLOWED_MIME_TYPES = {"application/pdf", "image/jpeg", "image/png"}
STORAGE_TIMEOUT = httpx.Timeout(15, write=120)


class EvidenceStorage:
    def __init__(self, settings: Settings):
        self.origin = settings.supabase_url
        self.key = settings.supabase_storage_secret.get_secret_value() if settings.supabase_storage_secret else None
        self.scanner = settings.verification_scan_executable
        self.scan_database_dir = settings.verification_scan_database_dir

    def has_server_key(self):
        if not self.key:
            return False
        if self.key.startswith("sb_secret_"):
            return True
        # This is a configuration check. Supabase authenticates the credential.
        try:
            return jwt.decode(self.key, options={"verify_signature": False}).get("role") == "service_role"
        except jwt.InvalidTokenError:
            return False

    def request(self, method, path, **kwargs):
        if not self.origin or not self.has_server_key():
            raise HTTPException(503, "PRIVATE_STORAGE_UNAVAILABLE")
        headers = {"apikey": self.key, **kwargs.pop("headers", {})}
        if not self.key.startswith("sb_secret_"):
            headers["Authorization"] = f"Bearer {self.key}"
        try:
            with httpx.Client(timeout=STORAGE_TIMEOUT, follow_redirects=False) as client:
                response = client.request(method, f"{self.origin.rstrip('/')}/storage/v1/{path}",
                                          headers=headers, **kwargs)
                response.raise_for_status()
                return response
        except httpx.HTTPError:
            raise HTTPException(503, "PRIVATE_STORAGE_UNAVAILABLE") from None

    def ensure_private(self):
        response = self.request("GET", f"bucket/{BUCKET}")
        try:
            data = response.json()
        except ValueError:
            raise HTTPException(503, "PRIVATE_STORAGE_UNAVAILABLE") from None
        if not isinstance(data, dict) or data.get("id") != BUCKET or data.get("public") is not False:
            raise HTTPException(503, "PRIVATE_STORAGE_UNAVAILABLE")
        mime_types = data.get("allowed_mime_types")
        size_limit = data.get("file_size_limit")
        if (not isinstance(mime_types, list) or not all(isinstance(item, str) for item in mime_types)
                or set(mime_types) != ALLOWED_MIME_TYPES or type(size_limit) is not int or size_limit != MAX_BYTES):
            raise HTTPException(503, "PRIVATE_STORAGE_UNAVAILABLE")

    def scan(self, body):
        if not self.scanner:
            raise HTTPException(503, "DOCUMENT_SCANNER_UNAVAILABLE")
        command = [os.fspath(self.scanner), "--no-summary", "--alert-exceeds-max=yes",
                   "--alert-encrypted=yes", "--fail-if-cvd-older-than=7"]
        if self.scan_database_dir:
            command.append(f"--database={self.scan_database_dir}")
        try:
            with tempfile.TemporaryDirectory() as directory:
                candidate = Path(directory) / "evidence"
                candidate.write_bytes(body)
                result = subprocess.run(
                    [*command, "--", os.fspath(candidate)],
                    timeout=30, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False,
                )
        except (OSError, subprocess.TimeoutExpired):
            raise HTTPException(503, "DOCUMENT_SCANNER_UNAVAILABLE") from None
        if result.returncode == 1:
            raise HTTPException(422, "DOCUMENT_SCAN_REJECTED")
        if result.returncode != 0:
            raise HTTPException(503, "DOCUMENT_SCANNER_UNAVAILABLE")

    def upload(self, key, mime, body):
        self.ensure_private()
        self.scan(body)
        validate_content(body, mime)
        self._write(key, mime, body)

    def upload_onboarding(self, key, mime, body):
        self.ensure_private()
        self._write(key, mime, body)

    def _write(self, key, mime, body):
        self.request("POST", f"object/{BUCKET}/{key}", content=body,
                     headers={"Content-Type": mime, "x-upsert": "true"})

    def download(self, key):
        self.ensure_private()
        return self.request("GET", f"object/authenticated/{BUCKET}/{key}").content
