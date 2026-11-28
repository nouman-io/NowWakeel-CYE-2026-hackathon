from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query, Request, Response
from sqlalchemy import text

from app.modules.catalog.service import approved_owner
from app.modules.emergency import gps_store, service
from app.modules.emergency.gps_types import GpsPositionView as PositionView
from app.modules.emergency.gps_types import GpsSample as SharePosition
from app.modules.emergency.gps_types import SharingSession, StartSharing
from app.modules.emergency.location_provider import Coordinates, Latitude, Longitude, Places, RoadRoute
from app.modules.emergency.router import Client, Lawyer, side
from app.modules.identity.router import CurrentUser, Db

router = APIRouter(prefix="/api/v1", tags=["emergency locations"])


def coordination(db, key, user, *, lock=False):
    row = service.request_row(db, key, user.id, lock)
    side(row, user)
    if row.state != "ACTIVE" or row.mode != "ON_SITE":
        raise HTTPException(409, "ONSITE_LOCATION_UNAVAILABLE")
    data = db.execute(text("""
        SELECT latitude, longitude, allow_routing FROM wakeelnow.urgent_meetings
        WHERE request_id=:id AND revoked_at IS NULL
          AND wakeelnow.urgent_realtime_allowed(:client)
          AND wakeelnow.urgent_realtime_allowed(:lawyer)
    """), {"id": key, "client": row.client_id, "lawyer": row.lawyer_id}).mappings().one_or_none()
    if data is None:
        raise HTTPException(409, "ONSITE_LOCATION_UNAVAILABLE")
    return row, data


def fresh_position(db, key):
    gps_store.require_consent(db, key)
    return gps_store.current(db, key)


@router.get("/locations/search", response_model=Places)
def search(request: Request, user: Client, q: Annotated[str, Query(min_length=2,max_length=160)]):
    query = q.strip()
    if len(query) < 2 or any(ord(character) < 32 for character in query):
        raise HTTPException(422, "INVALID_ADDRESS_QUERY")
    return request.app.state.location_providers.geocode(query)


@router.get("/locations/reverse", response_model=Places)
def reverse(request: Request, user: Client, latitude: Latitude, longitude: Longitude):
    return request.app.state.location_providers.geocode(f"{longitude:.6f},{latitude:.6f}", reverse=True)


@router.get("/locations/route-preview", response_model=RoadRoute)
def preview_road_route(
    request: Request,
    user: CurrentUser,
    originLat: Latitude,
    originLon: Longitude,
    destLat: Latitude,
    destLon: Longitude,
):
    origin = Coordinates(latitude=originLat, longitude=originLon)
    destination = Coordinates(latitude=destLat, longitude=destLon)
    return request.app.state.location_providers.route(origin, destination)


@router.get("/locations/route", response_model=RoadRoute)
def road_route(request: Request, user: CurrentUser, db: Db, requestId: UUID):
    _, meeting = coordination(db, requestId, user)
    position = fresh_position(db, requestId)
    if position is None:
        raise HTTPException(409, "LAWYER_POSITION_UNAVAILABLE")
    if meeting.latitude is None or meeting.longitude is None:
        raise HTTPException(409, "MEETING_COORDINATES_UNAVAILABLE")
    if not meeting.allow_routing or not position.allowRouting:
        raise HTTPException(403, "ROUTING_CONSENT_REQUIRED")
    destination = Coordinates(**meeting)
    db.rollback()
    route = request.app.state.location_providers.route(position, destination)
    # Recheck permissions and freshness after the outbound call, which holds no DB lock.
    _, latest_meeting = coordination(db, requestId, user)
    latest_pos = fresh_position(db, requestId)
    if latest_pos is None:
        raise HTTPException(409, "LAWYER_POSITION_UNAVAILABLE")
    if not latest_meeting.allow_routing or not latest_pos.allowRouting:
        raise HTTPException(403, "ROUTING_CONSENT_REQUIRED")
    return route


@router.get("/emergency/requests/{key}/position", response_model=PositionView)
def get_position(key: UUID, user: CurrentUser, db: Db):
    _, meeting = coordination(db, key, user)
    position = fresh_position(db, key)
    if position is None:
        gps_store.clear_stale(db, key)
        db.commit()
    return PositionView(lawyer=position, routingAllowed=bool(position and position.allowRouting and meeting.allow_routing))


@router.post("/emergency/requests/{key}/position-consent", status_code=204)
def confirm_position_consent(key: UUID, user: Client, db: Db):
    # Base coordination checks acceptance and meeting consent, not GPS confirmation.
    row, _ = coordination(db, key, user, lock=True)
    if row.client_id != user.id:
        raise HTTPException(403, "URGENT_PARTICIPANT_REQUIRED")
    gps_store.confirm(db, row)
    db.commit()
    return Response(status_code=204)


@router.post("/emergency/requests/{key}/position", response_model=SharingSession, status_code=201)
def start_position(key: UUID, data: StartSharing, user: Lawyer, db: Db):
    row, _ = coordination(db, key, user, lock=True)
    if row.lawyer_id != user.id:
        raise HTTPException(403, "URGENT_PARTICIPANT_REQUIRED")
    approved_owner(db, user)
    gps_store.require_consent(db, key)
    sharing = gps_store.start(db, row, data.allowRouting)
    db.commit()
    return SharingSession(sharingId=sharing)


@router.delete("/emergency/positions/me", status_code=204)
def stop_own_positions(user: CurrentUser, db: Db):
    gps_store.stop_actor(db, user.id)
    db.commit()
    return Response(status_code=204)


@router.put("/emergency/requests/{key}/position", response_model=PositionView)
def share_position(key: UUID, data: SharePosition, user: Lawyer, db: Db):
    row, meeting = coordination(db, key, user, lock=True)
    if row.lawyer_id != user.id:
        raise HTTPException(403, "URGENT_PARTICIPANT_REQUIRED")
    approved_owner(db, user)
    gps_store.require_consent(db, key)
    gps_store.sample(db, row, data)
    position = fresh_position(db, key)
    db.commit()
    return PositionView(lawyer=position, routingAllowed=bool(position and position.allowRouting and meeting.allow_routing))


@router.delete("/emergency/requests/{key}/position", status_code=204)
def stop_position(key: UUID, user: CurrentUser, db: Db, sharingId: UUID):
    row = service.request_row(db, key, user.id, True)
    if side(row, user) != "lawyer":
        raise HTTPException(403, "URGENT_PARTICIPANT_REQUIRED")
    gps_store.stop(db, row, sharingId)
    db.commit()
    return Response(status_code=204)
