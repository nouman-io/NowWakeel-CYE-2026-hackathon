from io import BytesIO

from fastapi import HTTPException, Request
from PIL import Image, ImageOps

MAX_UPLOAD_BYTES = 5 * 1024 * 1024
MAX_PIXELS = 20_000_000
FORMATS = {"image/jpeg": "JPEG", "image/png": "PNG", "image/webp": "WEBP"}


async def read_picture(request: Request) -> bytes:
    body = bytearray()
    async for chunk in request.stream():
        if len(body) + len(chunk) > MAX_UPLOAD_BYTES:
            raise HTTPException(413, "PICTURE_TOO_LARGE")
        body.extend(chunk)
    return bytes(body)


def normalize_picture(body: bytes, media_type: str) -> bytes:
    if media_type not in FORMATS:
        raise HTTPException(415, "PICTURE_FORMAT_UNSUPPORTED")
    try:
        with Image.open(BytesIO(body), formats=[FORMATS[media_type]]) as image:
            if image.width * image.height > MAX_PIXELS or getattr(image, "n_frames", 1) != 1:
                raise ValueError
            oriented = ImageOps.exif_transpose(image)
            square = ImageOps.fit(oriented.convert("RGBA"), (384, 384), method=Image.Resampling.LANCZOS)
            # Paste onto a fresh canvas so source metadata is discarded.
            canvas = Image.new("RGB", square.size, "#f5f6f8")
            canvas.paste(square, mask=square.getchannel("A"))
            output = BytesIO()
            canvas.save(output, format="JPEG", quality=85, optimize=True)
            return output.getvalue()
    except (Image.DecompressionBombError, OSError, SyntaxError, ValueError):
        raise HTTPException(422, "INVALID_PROFILE_PICTURE") from None
