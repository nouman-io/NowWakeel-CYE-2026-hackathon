from datetime import datetime
from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

CATEGORIES = (
    "police-arrest",
    "property-eviction",
    "family-safety-protection",
    "court-deadlines",
    "accident-liability",
    "business-regulatory",
    "cybercrime-digital-threats",
    "other-urgent",
)
Category = Literal[
    "police-arrest",
    "property-eviction",
    "family-safety-protection",
    "court-deadlines",
    "accident-liability",
    "business-regulatory",
    "cybercrime-digital-threats",
    "other-urgent",
]
Mode = Literal["PHONE","VIDEO","ON_SITE"]
Short = Annotated[str, StringConstraints(strip_whitespace=True,min_length=1,max_length=120)]
Address = Annotated[str, StringConstraints(strip_whitespace=True,min_length=1,max_length=400)]
Situation = Annotated[str, StringConstraints(strip_whitespace=True,min_length=1,max_length=1500)]
Step = Literal["PREPARING","EN_ROUTE","ARRIVED","IN_SESSION","COMPLETED"]
State = Literal["DRAFT","SEARCHING","LAWYER_SELECTED","PENDING_ACCEPTANCE","ACCEPTED","DECLINED",
                "EXPIRED","CANCELLED","CONFIRMED","ACTIVE","COMPLETED"]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Intake(Input):
    category: Category
    situation: Situation
    mode: Mode
    city: Short
    district: Short | None = None
    address: Address | None = None
    latitude: float | None = Field(default=None,ge=-90,le=90)
    longitude: float | None = Field(default=None,ge=-180,le=180)
    shareLocation: bool = False
    allowRouting: bool = False

    @model_validator(mode="after")
    def location_for_mode(self) -> Self:
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("Supply both coordinates or neither")
        if self.mode == "ON_SITE":
            if not self.district or not self.address or not self.shareLocation:
                raise ValueError("On-site requires district, meeting address and consent")
        elif self.address or self.latitude is not None or self.shareLocation or self.allowRouting:
            raise ValueError("Remote assistance does not require precise location")
        if self.allowRouting and self.latitude is None:
            raise ValueError("Road routing requires a meeting pin")
        return self


class Version(Input):
    version: int = Field(ge=1,le=2_147_483_647)


class IntakeEdit(Intake, Version):
    pass


class IntakeView(Intake):
    id: UUID
    version: int
    state: State


class Target(Input):
    intakeId: UUID
    intakeVersion: int = Field(ge=1,le=2_147_483_647)
    lawyerId: UUID
    serviceId: UUID
    feeVersionId: UUID
    agreed: Literal[True]


class Presence(Input):
    accepting: bool
    categories: list[Category] = Field(max_length=8)
    modes: list[Mode] = Field(max_length=3)

    @model_validator(mode="after")
    def document_preferences(self) -> Self:
        if self.accepting and (not self.categories or not self.modes):
            raise ValueError("Choose categories and modes before accepting")
        if len(set(self.categories)) != len(self.categories) or len(set(self.modes)) != len(self.modes):
            raise ValueError("Choose each option at most once")
        return self


class Progress(Version):
    step: Step


class Quote(BaseModel):
    lawyerId: UUID
    displayName: str
    serviceId: UUID
    feeVersionId: UUID
    serviceName: str
    scope: str
    amountMinor: int
    currency: Literal["PKR"]
    durationMinutes: int


class Meeting(BaseModel):
    address: str
    latitude: float | None
    longitude: float | None


class History(BaseModel):
    event: str
    occurredAt: datetime


class RequestView(BaseModel):
    id: UUID
    intakeId: UUID
    viewer: Literal["client","lawyer"]
    state: State
    version: int
    mode: Mode
    category: Category
    city: str
    district: str | None
    situation: str | None
    expiresAt: datetime
    quote: Quote
    progress: Step | None
    meeting: Meeting | None
    handoff: Literal["READY","UNAVAILABLE"]
    phone: Literal["AVAILABLE","UNAVAILABLE"] = "UNAVAILABLE"
    video: Literal["AVAILABLE","UNAVAILABLE"] = "UNAVAILABLE"
    liveTracking: Literal["CONFIGURATION_REQUIRED"] = "CONFIGURATION_REQUIRED"
    history: list[History]

class PresenceView(Presence):
    heartbeatAt: datetime | None
    fresh: bool

class RequestSummary(BaseModel):
    id: UUID
    category: Category
    mode: Mode
    state: State
    city: str
    createdAt: datetime
    expiresAt: datetime


class RequestList(BaseModel):
    items: list[RequestSummary]
    nextOffset: int | None


class Handoff(BaseModel):
    requestId: UUID
    clientId: UUID
    lawyerId: UUID
    feeVersionId: UUID
    status: Literal["READY"]
