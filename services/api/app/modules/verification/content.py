from io import BytesIO

from fastapi import HTTPException
from PIL import Image
from pypdf import PdfReader
from pypdf.errors import PdfReadError

from app.modules.verification.rules import check_upload

IMAGE_FORMATS = {"image/jpeg": "JPEG", "image/png": "PNG"}
MAX_IMAGE_PIXELS = 25_000_000


def validate_content(body: bytes, mime: str) -> None:
    check_upload(body, mime, len(body))
    try:
        if mime == "application/pdf":
            reader = PdfReader(BytesIO(body), strict=True)
            if reader.is_encrypted or not reader.pages:
                raise ValueError
            return

        formats = [IMAGE_FORMATS[mime]]
        with Image.open(BytesIO(body), formats=formats) as image:
            if image.width * image.height > MAX_IMAGE_PIXELS or getattr(image, "n_frames", 1) > 1:
                raise ValueError
            image.verify()
        # verify() checks the container. load() also detects truncated pixel data.
        with Image.open(BytesIO(body), formats=formats) as image:
            image.load()
    except (PdfReadError, Image.DecompressionBombError, OSError, ValueError, SyntaxError, RecursionError):
        raise HTTPException(422, "DOCUMENT_CONTENT_MISMATCH") from None
