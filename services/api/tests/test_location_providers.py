import httpx
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core.config import Settings
from app.main import create_app
from app.modules.emergency.location_provider import Coordinates, LocationProviders
from app.modules.identity.router import current_user
from app.modules.identity.schemas import Me, Permissions


@pytest.mark.parametrize("base", ["http://routing.example", "https://user:password@routing.example", "https://routing.example?key=x"])
def test_osrm_requires_safe_configured_origin(base):
    with pytest.raises(ValidationError):
        Settings(_env_file=None, osrm_base_url=base)


def test_search_and_reverse_parse_only_place_fields():
    queries = []

    def provider(request):
        queries.append(request.url)
        return httpx.Response(200, json={"features": [{
            "id": "address.1", "place_name": "Public test address, Lahore",
            "center": [74.3, 31.5], "context": [
                {"id": "place.1", "text": "Lahore"}, {"id": "district.1", "text": "Lahore District"},
            ],
        }]})

    with httpx.Client(transport=httpx.MockTransport(provider)) as http:
        adapter = LocationProviders(http, "unit-key", None)
        place = adapter.geocode("public test location").items[0]
        assert (place.city, place.district, place.latitude, place.longitude) == ("Lahore", "Lahore District", 31.5, 74.3)
        assert adapter.geocode("74.300000,31.500000", reverse=True).items[0] == place
    assert queries[0].params["country"] == "pk"
    assert queries[1].path == "/geocoding/74.300000,31.500000.json"


def test_route_uses_osrm_distance_duration_and_geojson():
    points = [[74.3, 31.5], [74.32, 31.52]]

    def provider(request):
        assert request.url.path.endswith("/74.300000,31.500000;74.320000,31.520000")
        assert request.url.params["geometries"] == "geojson"
        return httpx.Response(200, json={"code": "Ok", "routes": [{
            "distance": 3250, "duration": 480, "geometry": {"type": "LineString", "coordinates": points},
        }]})

    with httpx.Client(transport=httpx.MockTransport(provider)) as http:
        adapter = LocationProviders(http, None, "https://routing.example")
        route = adapter.route(Coordinates(latitude=31.5, longitude=74.3), Coordinates(latitude=31.52, longitude=74.32))
    assert (route.distanceKm, route.durationSeconds) == (3.25, 480)
    assert route.geometry.model_dump(mode="json")["coordinates"] == points


@pytest.mark.parametrize(("status", "expected"), [(429, 429), (None, 504), (500, 503)])
def test_provider_errors_redact_credentials(status, expected):
    def provider(request):
        if status is None:
            raise httpx.ReadTimeout(str(request.url))
        return httpx.Response(status)

    with httpx.Client(transport=httpx.MockTransport(provider)) as http, pytest.raises(HTTPException) as exc:
        LocationProviders(http, "private-test-key", None).geocode("Lahore")
    assert exc.value.status_code == expected
    assert "private-test-key" not in exc.value.detail


def test_missing_route_has_no_straight_line_fallback():
    with httpx.Client(transport=httpx.MockTransport(lambda _: httpx.Response(400, json={"code": "NoRoute"}))) as http:
        adapter = LocationProviders(http, None, "https://routing.example")
        point = Coordinates(latitude=31.5, longitude=74.3)
        with pytest.raises(HTTPException, match="ROAD_ROUTE_NOT_FOUND"):
            adapter.route(point, point)


def test_location_api_rejects_guests_bounds_and_missing_key():
    from uuid import uuid4

    app = create_app(Settings(_env_file=None))
    with TestClient(app) as client:
        assert client.get("/api/v1/locations/search?q=Lahore").status_code == 401
        app.dependency_overrides[current_user] = lambda: Me(
            id=uuid4(), verified=True, profileComplete=True, permissions=Permissions(roles=["client"]),
        )
        assert client.get("/api/v1/locations/reverse?latitude=93&longitude=74").status_code == 422
        outcome = client.get("/api/v1/locations/search?q=Lahore")
        assert outcome.status_code == 503
        assert outcome.json()["code"] == "MAPTILER_NOT_CONFIGURED"
