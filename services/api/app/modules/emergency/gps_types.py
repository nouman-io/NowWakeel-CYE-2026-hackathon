from datetime import datetime
from uuid import UUID

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field

from app.modules.emergency.location_provider import Coordinates


class StartSharing(BaseModel):
    model_config = ConfigDict(extra="forbid")
    allowRouting: bool = False


class SharingSession(BaseModel):
    sharingId: UUID


class GpsSample(Coordinates):
    model_config = ConfigDict(extra="forbid")
    sharingId: UUID
    observedAt: AwareDatetime
    accuracyM: float = Field(ge=0, le=1000, allow_inf_nan=False)


class GpsPosition(Coordinates):
    expiresAt: datetime
    observedAt: datetime
    accuracyM: int
    version: int
    allowRouting: bool


class GpsPositionView(BaseModel):
    lawyer: GpsPosition | None = None
    routingAllowed: bool = False
