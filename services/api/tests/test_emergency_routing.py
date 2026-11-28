from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import Mock
from uuid import uuid4

import httpx
import pytest
from fastapi import HTTPException

from app.core.config import Settings
from app.modules.emergency.location_provider import Coordinates, LocationProviders


def test_routing_base_url_defaults_to_public_osrm_in_production():
    settings = Settings(_env_file=None, app_environment="production", osrm_base_url=None)
    assert settings.routing_base_url == "https://router.project-osrm.org"


def test_location_providers_route_falls_back_to_secondary_osrm():
    origin = Coordinates(latitude=31.5204, longitude=74.3587)
    destination = Coordinates(latitude=31.5095, longitude=74.3436)
    calls = []

    def fake_get(url, params=None, headers=None):
        calls.append(url)
        if "router.project-osrm.org" in url:
            return httpx.Response(503, request=httpx.Request("GET", url))
        return httpx.Response(
            200,
            json={
                "code": "Ok",
                "routes": [{
                    "distance": 3250.0,
                    "duration": 290.0,
                    "geometry": {
                        "type": "LineString",
                        "coordinates": [[74.3587, 31.5204], [74.3510, 31.5150], [74.3436, 31.5095]],
                    },
                }],
            },
            request=httpx.Request("GET", url),
        )

    client = Mock()
    client.get.side_effect = fake_get
    providers = LocationProviders(client, key=None, osrm="https://router.project-osrm.org")

    route = providers.route(origin, destination)

    assert len(calls) == 2
    assert "router.project-osrm.org" in calls[0]
    assert "routing.openstreetmap.de/routed-car" in calls[1]
    assert route.distanceKm == pytest.approx(3.25)
    assert route.durationSeconds == pytest.approx(290.0)


def test_location_providers_route_does_not_retry_on_no_route():
    origin = Coordinates(latitude=31.5204, longitude=74.3587)
    destination = Coordinates(latitude=31.5095, longitude=74.3436)
    client = Mock()
    client.get.return_value = httpx.Response(
        200,
        json={"code": "NoRoute"},
        request=httpx.Request("GET", "https://router.project-osrm.org/route/v1/driving/test"),
    )
    providers = LocationProviders(client, key=None, osrm="https://router.project-osrm.org")

    with pytest.raises(HTTPException) as exc:
        providers.route(origin, destination)

    assert exc.value.status_code == 404
    assert exc.value.detail == "ROAD_ROUTE_NOT_FOUND"
    assert client.get.call_count == 1


def test_accept_confirms_onsite_meeting_and_seeds_position(monkeypatch):
    from app.modules.emergency import service

    row = SimpleNamespace(
        id=uuid4(),
        client_id=uuid4(),
        lawyer_id=uuid4(),
        service_id=uuid4(),
        state="PENDING_ACCEPTANCE",
        mode="ON_SITE",
        duration_minutes=30,
        version=4,
    )
    db = Mock()
    db.scalar.side_effect = [True, False]
    monkeypatch.setattr(service, "clock", lambda _db: datetime.now(timezone.utc))
    monkeypatch.setattr(service, "candidates", lambda *args, **kwargs: [{"feeVersionId": uuid4()}])
    monkeypatch.setattr(service, "jump", lambda _db, r, st, _u, _emit: SimpleNamespace(**{**r.__dict__, "state": st, "version": r.version + 1}))
    saved_steps = []
    monkeypatch.setattr(service, "save_progress", lambda _db, r, _u, step: saved_steps.append(step))
    seeded = []
    monkeypatch.setattr(service, "seed_trip_position", lambda _db, r: seeded.append(r.id))
    monkeypatch.setattr(service, "publish", lambda *args, **kwargs: None)

    result = service.accept(db, row, row.lawyer_id)

    assert result.state == "ACTIVE"
    assert saved_steps == ["PREPARING"]
    assert seeded == [row.id]
