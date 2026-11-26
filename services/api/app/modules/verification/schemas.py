from datetime import date
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

Short = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Long = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)]
Reason = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
State = Literal["DRAFT","SUBMITTED","UNDER_REVIEW","APPROVED","REJECTED","CHANGES_REQUESTED"]
Kind = Literal["IDENTITY", "BAR_CARD", "CNIC_FRONT", "CNIC_BACK", "BAR_ENROLLMENT", "PROFESSIONAL_PORTRAIT", "SUPERIOR_COURT_SANAD", "CHAMBER_ADDRESS_PROOF", "TAXPAYER_CERTIFICATE"]
Mime = Literal["application/pdf", "image/png", "image/jpeg"]
MAX_BYTES = 20 * 1024 * 1024
DOCUMENT_SIZE_ERROR = f"Verification documents must be at most 20 MiB ({MAX_BYTES:,} bytes)."


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Version(Input):
    version: int = Field(ge=1, le=2_147_483_647)


class Submission(Version):
    attested: Literal[True]


class ApplicationPatch(Version):
    designation: Literal["DISTRICT", "HIGH_COURT", "SUPREME_COURT"] | None = None
    chamberAddress: Long | None = None
    chamberPhone: Short | None = None
    whatsapp: Short | None = None
    languages: list[Literal["English", "Urdu", "Punjabi", "Sindhi", "Pashto", "Balochi", "Saraiki"]] | None = Field(default=None, max_length=7)
    consultationModes: list[Literal["VIDEO", "PHONE", "IN_PERSON", "URGENT"]] | None = Field(default=None, max_length=4)
    fullName: Short | None = None
    contactPhone: Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^\+?[0-9 ()-]{7,25}$")] | None = None
    city: Short | None = None
    jurisdiction: Short | None = None
    experienceYears: int | None = Field(default=None, ge=0, le=80)
    experienceDetails: Long | None = None
    practiceAreas: list[Short] | None = Field(default=None, max_length=10)
    credential: "Credential | None" = None

    @field_validator("practiceAreas")
    @classmethod
    def unique_areas(cls, values):
        if values is not None and len({value.casefold() for value in values}) != len(values):
            raise ValueError("Practice area names must be unique")
        return values


class Credential(Input):
    council: Short
    enrollmentNumber: Short
    enrollmentDate: date
    eligibility: Literal["ACTIVE","INACTIVE","RESTRICTED"]

    highCourtDate: date | None = None
    supremeCourtDate: date | None = None
    barMembership: Short | None = None
    ntn: Annotated[str, StringConstraints(pattern=r"^[0-9]{7}(-[0-9])?$")] | None = None

    @field_validator("enrollmentDate", "highCourtDate", "supremeCourtDate")
    @classmethod
    def valid_enrollment_date(cls, value):
        if value is not None and value > date.today():
            raise ValueError("Enrollment date cannot be in the future")
        return value


class UploadIntent(Input):
    applicationId: UUID
    kind: Kind
    mime: Mime
    size: int = Field(ge=0, le=MAX_BYTES)


class Decision(Version):
    decision: Literal["APPROVED","REJECTED","CHANGES_REQUESTED"]
    reason: Reason


ApplicationPatch.model_rebuild()
