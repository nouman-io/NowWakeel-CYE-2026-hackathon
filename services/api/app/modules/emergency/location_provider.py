from typing import Annotated, Literal
from urllib.parse import quote

import httpx
from fastapi import HTTPException
from pydantic import BaseModel, Field, ValidationError

Longitude = Annotated[float, Field(ge=-180, le=180, allow_inf_nan=False)]
Latitude = Annotated[float, Field(ge=-90, le=90, allow_inf_nan=False)]


class Coordinates(BaseModel):
    latitude: Latitude
    longitude: Longitude


class Place(Coordinates):
    label: str = Field(min_length=1, max_length=300)
    city: str | None = None
    district: str | None = None


class Places(BaseModel):
    items: list[Place]


class LineString(BaseModel):
    type: Literal["LineString"]
    coordinates: list[tuple[Longitude, Latitude]] = Field(min_length=2, max_length=20000)


class RoadRoute(BaseModel):
    distanceKm: float = Field(ge=0, allow_inf_nan=False)
    durationSeconds: float = Field(ge=0, allow_inf_nan=False)
    geometry: LineString


PUBLIC_OSRM_FALLBACKS = (
    "https://router.project-osrm.org",
    "https://routing.openstreetmap.de/routed-car",
)


class LocationProviders:
    def __init__(self, http: httpx.Client, key: str | None, osrm: str | None):
        self.http = http
        self.key = key
        self.osrm = osrm

    def _get(self, url: str, params: dict, *, route=False):
        try:
            response = self.http.get(url, params=params, headers={"User-Agent": "WakeelNow/1.0"})
            if response.status_code == 429:
                raise HTTPException(429, "LOCATION_PROVIDER_RATE_LIMIT")
            if not route and response.status_code in {401, 403}:
                raise HTTPException(503, "MAPTILER_CREDENTIALS_REJECTED")
            if route and response.status_code == 400 and response.json().get("code") in {"NoRoute", "NoSegment"}:
                raise HTTPException(404, "ROAD_ROUTE_NOT_FOUND")
            response.raise_for_status()
            data = response.json()
            if not isinstance(data, dict):
                raise ValueError
            return data
        except httpx.TimeoutException:
            raise HTTPException(504, "LOCATION_PROVIDER_TIMEOUT") from None
        except (httpx.HTTPError, ValueError, AttributeError):
            raise HTTPException(503, "LOCATION_PROVIDER_UNAVAILABLE") from None

    def geocode(self, value: str, *, reverse=False) -> Places:
        if not self.key:
            raise HTTPException(503, "MAPTILER_NOT_CONFIGURED")
        params = {"key": self.key}
        if not reverse:
            params["limit"] = 5
            params["country"] = "pk"
        data = self._get(f"https://api.maptiler.com/geocoding/{quote(value, safe=',')}.json", params)
        features = data.get("features")
        if not isinstance(features, list):
            raise HTTPException(503, "LOCATION_PROVIDER_UNAVAILABLE")
        items = []
        for feature in features[:5]:
            if not isinstance(feature, dict):
                continue
            context = feature.get("context") or []
            fields = {}
            for entry in [feature, *(context if isinstance(context, list) else [])]:
                if isinstance(entry, dict) and isinstance(entry.get("text"), str):
                    fields[str(entry.get("id", "")).split(".")[0]] = entry["text"][:120]
            try:
                longitude, latitude = feature["center"]
                items.append(Place(
                    latitude=latitude, longitude=longitude, label=feature["place_name"],
                    city=fields.get("place") or fields.get("municipality"), district=fields.get("district"),
                ))
            except (ValidationError, KeyError, ValueError, TypeError):
                continue
        if features and not items:
            raise HTTPException(503, "LOCATION_PROVIDER_UNAVAILABLE")
        return Places(items=items)

    def route(self, origin: Coordinates, destination: Coordinates) -> RoadRoute:
        if not self.osrm:
            raise HTTPException(503, "OSRM_NOT_CONFIGURED")
        points = (f"{origin.longitude:.6f},{origin.latitude:.6f};"
                  f"{destination.longitude:.6f},{destination.latitude:.6f}")
        candidates = [self.osrm.rstrip("/")]
        for fallback in PUBLIC_OSRM_FALLBACKS:
            normalized = fallback.rstrip("/")
            if normalized not in candidates:
                candidates.append(normalized)

        last_error: HTTPException | None = None
        for base_url in candidates:
            try:
                data = self._get(f"{base_url}/route/v1/driving/{points}", {
                    "overview": "full", "geometries": "geojson", "alternatives": "false", "steps": "false",
                }, route=True)
            except HTTPException as exc:
                if exc.status_code == 404:
                    raise
                last_error = exc
                continue
            if data.get("code") in {"NoRoute", "NoSegment"}:
                raise HTTPException(404, "ROAD_ROUTE_NOT_FOUND")
            try:
                if data.get("code") != "Ok":
                    raise ValueError
                route = data["routes"][0]
                return RoadRoute(distanceKm=float(route["distance"]) / 1000,
                                 durationSeconds=route["duration"], geometry=route["geometry"])
            except (ValidationError, KeyError, ValueError, TypeError, IndexError):
                last_error = HTTPException(503, "LOCATION_PROVIDER_UNAVAILABLE")
                continue

        raise last_error or HTTPException(503, "LOCATION_PROVIDER_UNAVAILABLE")
