from typing import Annotated, Literal
from uuid import UUID

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, StringConstraints

from app.modules.catalog.schemas import Mode


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Selection(Input):
    windowId: UUID
    startsAt: AwareDatetime
    mode: Mode


class Draft(Selection):
    intakeId: UUID
    lawyerId: UUID
    serviceId: UUID


class Version(Input):
    version: int = Field(ge=1, le=2_147_483_647)


class Submission(Version):
    feeVersionId: UUID
    termsVersion: Literal["planned-development-1"]
    agreed: Literal[True]


class Reschedule(Version, Selection):
    pass


class ResponseToProposal(Version):
    accept: bool


class Cancel(Version):
    reason: Annotated[str, StringConstraints(strip_whitespace=True,min_length=1,max_length=500)]
