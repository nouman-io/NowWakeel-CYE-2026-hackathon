from fastapi import HTTPException

TRANSITIONS = {
    "DRAFT":{"SEARCHING"}, "SEARCHING":{"LAWYER_SELECTED"},
    "LAWYER_SELECTED":{"PENDING_ACCEPTANCE"},
    "PENDING_ACCEPTANCE":{"ACCEPTED","DECLINED","EXPIRED","CANCELLED"},
    "ACCEPTED":{"CONFIRMED"}, "CONFIRMED":{"ACTIVE"}, "ACTIVE":{"COMPLETED","CANCELLED"},
}
STEPS = ("PREPARING","EN_ROUTE","ARRIVED","IN_SESSION","COMPLETED")


def transition(old, new):
    if new not in TRANSITIONS.get(old, ()):
        raise HTTPException(409,"URGENT_STATE_CONFLICT")


def progress_sequence(old,new):
    if old not in STEPS[:-1] or STEPS[STEPS.index(old)+1] != new:
        raise HTTPException(409,"URGENT_PROGRESS_CONFLICT")


def meeting_visible(state,mode,consented,viewer):
    return mode == "ON_SITE" and consented and (
        (viewer == "client" and state in {"PENDING_ACCEPTANCE","ACTIVE"}) or
        (viewer == "lawyer" and state == "ACTIVE")
    )
