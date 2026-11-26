from fastapi import HTTPException

EDITABLE = {"DRAFT", "CHANGES_REQUESTED"}


REQUIRED_DOCUMENTS = {"CNIC_FRONT", "CNIC_BACK", "BAR_ENROLLMENT", "BAR_CARD", "PROFESSIONAL_PORTRAIT"}


def check_submit(state, complete, kinds, superior=False):
    if state not in EDITABLE:
        raise HTTPException(409, "INVALID_VERIFICATION_TRANSITION")
    required = REQUIRED_DOCUMENTS | ({"SUPERIOR_COURT_SANAD"} if superior else set())
    if not complete or not required <= set(kinds):
        raise HTTPException(422, "APPLICATION_INCOMPLETE")


def check_review(state, owner, assigned, reviewer):
    if owner == reviewer or reviewer != assigned:
        raise HTTPException(403, "REVIEW_NOT_AUTHORIZED")
    if state != "UNDER_REVIEW":
        raise HTTPException(409, "INVALID_VERIFICATION_TRANSITION")


def check_upload(body, mime, size):
    signatures = {
        "application/pdf": b"%PDF-",
        "image/png": b"\x89PNG\r\n\x1a\n",
        "image/jpeg": b"\xff\xd8\xff",
    }
    if len(body) != size or mime not in signatures or not body.startswith(signatures[mime]):
        raise HTTPException(422, "DOCUMENT_CONTENT_MISMATCH")
