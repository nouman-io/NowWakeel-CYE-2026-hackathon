from datetime import timedelta

from fastapi import HTTPException

TRANSITIONS = {
    "DRAFT": {"REQUESTED","CANCELLED"},
    "REQUESTED": {"ACCEPTED","DECLINED","RESCHEDULE_PROPOSED","EXPIRED","CANCELLED"},
    "RESCHEDULE_PROPOSED": {"REQUESTED","ACCEPTED","DECLINED","EXPIRED","CANCELLED"},
    "ACCEPTED": {"CONFIRMED"},
    "CONFIRMED": {"ACTIVE","PAYMENT_REQUIRED"},
    "PAYMENT_REQUIRED": {"ACTIVE","CANCELLED"},
    "ACTIVE": {"COMPLETED","CANCELLED"},
}


def allowed(old, new):
    if new not in TRANSITIONS.get(old, ()):
        raise HTTPException(409, "INVALID_BOOKING_TRANSITION")


def aligned_slot(at, start, end, minutes):
    length = timedelta(minutes=minutes)
    return start <= at and at + length <= end and (at - start) % length == timedelta(0)


def after_accept(payment_required):
    return "PAYMENT_REQUIRED" if payment_required else "ACTIVE"


def handoff(state):
    if state == "PAYMENT_REQUIRED":
        return "AWAITING_PAYMENT"
    return "READY" if state in {"ACTIVE","COMPLETED"} else "UNAVAILABLE"
