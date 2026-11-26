from datetime import datetime
from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator


ProfileText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
TERMS_VERSION = "v6-development-1"


class ProfileInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    displayName: ProfileText | None = None
    city: ProfileText | None = None
    language: Literal["en", "ur"] | None = None
    contactPreferences: list[Literal["email"]] | None = Field(default=None, max_length=1)
    mobileNumber: Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^(?:\+[1-9][0-9]{7,14})?$")] | None = None
    district: Annotated[str, StringConstraints(strip_whitespace=True, max_length=100)] | None = None
    province: Annotated[str, StringConstraints(strip_whitespace=True, max_length=100)] | None = None
    streetAddress: Annotated[str, StringConstraints(strip_whitespace=True, max_length=220)] | None = None
    postalCode: Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^(?:[0-9]{5})?$")] | None = None
    cnicLast4: Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^(?:[0-9]{4})?$")] | None = None

    @model_validator(mode="after")
    def require_nonempty_update(self) -> Self:
        if not self.model_fields_set or any(getattr(self, field) is None for field in self.model_fields_set):
            raise ValueError("Supply at least one valid profile field")
        return self


class Permissions(BaseModel):
    roles: list[str] = Field(default_factory=list)
    capabilities: list[str] = Field(default_factory=list)
    restricted: bool = False
    bookingsRestricted: bool = False


class Me(BaseModel):
    id: UUID
    displayName: str | None = None
    city: str | None = None
    language: Literal["en", "ur"] | None = None
    mobileNumber: str | None = None
    district: str | None = None
    province: str | None = None
    streetAddress: str | None = None
    postalCode: str | None = None
    cnicLast4: str | None = None
    verified: bool
    profileComplete: bool = False
    permissions: Permissions


class ConsentInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    purpose: Literal["TERMS"]
    policyVersion: Literal["v6-development-1"]
    granted: Literal[True]


class Consent(ConsentInput):
    id: UUID
    version: int
    updatedAt: datetime


class Dashboard(BaseModel):
    planned: list[dict] = Field(default_factory=list)
    urgent: list[dict] = Field(default_factory=list)
    cases: list[dict] = Field(default_factory=list)
    unread: int = 0
