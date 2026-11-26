from datetime import datetime, timedelta, timezone
from typing import Annotated, Literal, Self

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator, AwareDatetime

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Scope = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)]
Mode = Literal["PHONE","VIDEO","ON_SITE"]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Offering(Input):
    name: Name
    scope: Scope
    areaSlug: Name
    coverage: list[Name] = Field(min_length=1, max_length=10)
    modes: list[Mode] = Field(min_length=1, max_length=3)
    durationMinutes: int = Field(ge=15, le=240)
    amountMinor: int = Field(ge=0, le=100_000_000)
    published: bool = False

    @model_validator(mode="after")
    def validate_unique_values(self) -> Self:
        if len({x.casefold() for x in self.coverage}) != len(self.coverage) or len(set(self.modes)) != len(self.modes):
            raise ValueError("Coverage and modes must be unique")
        return self


class OfferingUpdate(Offering):
    version: int = Field(ge=1, le=2_147_483_647)


class Window(Input):
    mode: Mode
    startsAt: AwareDatetime
    endsAt: AwareDatetime

    @model_validator(mode="after")
    def valid_range(self) -> Self:
        if not self.startsAt < self.endsAt <= self.startsAt + timedelta(days=1):
            raise ValueError("Availability must be an ordered window of at most 24 hours")
        return self


class WindowUpdate(Window):
    version: int = Field(ge=1, le=2_147_483_647)
    active: bool = True


class Intake(Input):
    areaSlug: Name


class Brief(Intake):
    summary: Scope
    confirmed: bool
    version: int = Field(ge=1, le=2_147_483_647)


def utc_now():
    return datetime.now(timezone.utc)
