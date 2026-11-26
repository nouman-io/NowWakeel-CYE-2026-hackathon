import subprocess
from io import BytesIO
from unittest.mock import Mock

import httpx
import pytest
from fastapi import HTTPException
from PIL import Image
from pypdf import PdfWriter

from app.core.config import Settings
from app.modules.verification.storage import BUCKET, EvidenceStorage


@pytest.fixture
def storage(monkeypatch):
    adapter = EvidenceStorage(Settings(
        _env_file=None,
        supabase_url="https://example.supabase.co",
        supabase_publishable_key="sb_publishable_test",
        supabase_storage_secret="sb_secret_test",
        verification_scan_executable="clamscan",
    ))
    bucket = httpx.Response(200, json={
        "id": BUCKET, "public": False, "file_size_limit": 20_971_520,
        "allowed_mime_types": ["application/pdf", "image/jpeg", "image/png"],
    })
    calls = Mock(side_effect=[bucket, httpx.Response(200, content=b"private")])
    monkeypatch.setattr(adapter, "request", calls)
    return adapter, calls


def evidence(mime):
    buffer = BytesIO()
    if mime == "application/pdf":
        writer = PdfWriter()
        writer.add_blank_page(width=72, height=72)
        writer.write(buffer)
    else:
        Image.new("RGB", (4, 4)).save(buffer, mime.split("/")[1].upper())
    return buffer.getvalue()


@pytest.mark.parametrize("mime", ["application/pdf", "image/jpeg", "image/png"])
def test_upload_requires_clean_scan_and_valid_payload(storage, monkeypatch, mime):
    adapter, calls = storage
    body = evidence(mime)

    def clean(command, **kwargs):
        assert calls.call_count == 1
        assert "--alert-exceeds-max=yes" in command
        assert "--alert-encrypted=yes" in command
        assert "--fail-if-cvd-older-than=7" in command
        return subprocess.CompletedProcess(command, 0)

    monkeypatch.setattr(subprocess, "run", clean)
    adapter.upload("scope/evidence", mime, body)
    calls.assert_called_with("POST", f"object/{BUCKET}/scope/evidence", content=body,
                             headers={"Content-Type": mime, "x-upsert": "true"})


@pytest.mark.parametrize(("outcome", "status"), [(1, 422), (2, 503), (None, 503), ("missing", 503)])
def test_scan_failure_prevents_storage_write(storage, monkeypatch, outcome, status):
    adapter, calls = storage
    if outcome is None:
        scanner = Mock(side_effect=subprocess.TimeoutExpired("clamscan", 30))
    elif outcome == "missing":
        scanner = Mock(side_effect=FileNotFoundError)
    else:
        scanner = Mock(return_value=subprocess.CompletedProcess(["clamscan"], outcome))
    monkeypatch.setattr(subprocess, "run", scanner)

    with pytest.raises(HTTPException) as exc:
        adapter.upload("scope/evidence", "application/pdf", evidence("application/pdf"))
    assert exc.value.status_code == status
    calls.assert_called_once_with("GET", f"bucket/{BUCKET}")


def test_pdf_with_only_magic_bytes_is_rejected(storage, monkeypatch):
    adapter, calls = storage
    monkeypatch.setattr(adapter, "scan", Mock())
    with pytest.raises(HTTPException, match="DOCUMENT_CONTENT_MISMATCH"):
        adapter.upload("scope/evidence", "application/pdf", b"%PDF-1.7\nfake")
    calls.assert_called_once_with("GET", f"bucket/{BUCKET}")


@pytest.mark.parametrize("overrides", [{"public": True}, {"file_size_limit": 3_145_728},
                                       {"allowed_mime_types": []}, None])
def test_unsafe_bucket_prevents_download(storage, overrides):
    adapter, calls = storage
    metadata = next(calls.side_effect).json()
    calls.side_effect = None
    calls.return_value = (httpx.Response(200, json=metadata | overrides) if overrides is not None
                          else httpx.Response(200, content=b"not JSON"))
    with pytest.raises(HTTPException, match="PRIVATE_STORAGE_UNAVAILABLE"):
        adapter.download("scope/evidence")
    calls.assert_called_once_with("GET", f"bucket/{BUCKET}")


def test_download_uses_authenticated_endpoint(storage):
    adapter, calls = storage
    assert adapter.download("scope/evidence") == b"private"
    calls.assert_called_with("GET", f"object/authenticated/{BUCKET}/scope/evidence")


def test_publishable_credential_is_rejected_before_network(monkeypatch):
    adapter = EvidenceStorage(Settings(
        _env_file=None, supabase_url="https://example.supabase.co",
        supabase_publishable_key="sb_publishable_test", supabase_storage_secret="sb_publishable_test",
    ))
    client = Mock()
    monkeypatch.setattr(httpx, "Client", client)
    with pytest.raises(HTTPException, match="PRIVATE_STORAGE_UNAVAILABLE"):
        adapter.download("scope/evidence")
    client.assert_not_called()


@pytest.mark.parametrize("body", [b"", b"unreadable document"])
def test_onboarding_upload_keeps_bytes_when_scanner_is_unavailable(storage, monkeypatch, body):
    adapter, calls = storage
    monkeypatch.setattr(subprocess, "run", Mock(side_effect=FileNotFoundError))
    adapter.upload_onboarding("scope/evidence", "application/pdf", body)
    calls.assert_called_with("POST", f"object/{BUCKET}/scope/evidence", content=body,
                             headers={"Content-Type": "application/pdf", "x-upsert": "true"})
