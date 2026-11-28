export type Coordinates = { latitude: number; longitude: number };
export type Place = Coordinates & { label: string; city: string | null; district: string | null };
export type Position = Coordinates & { expiresAt: string; observedAt: string; accuracyM: number; version: number };
export type RoadRoute = {
  distanceKm: number; durationSeconds: number;
  geometry: { type: "LineString"; coordinates: [number, number][] };
  approximate?: boolean;
};

export function haversineKm(a: Coordinates, b: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * sinLon * sinLon;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function directRouteFallback(origin: Coordinates, destination: Coordinates): RoadRoute {
  const distanceKm = Math.round(haversineKm(origin, destination) * 100) / 100;
  return {
    distanceKm,
    durationSeconds: Math.max(60, Math.round((distanceKm / 30) * 3600)),
    geometry: {
      type: "LineString",
      coordinates: [
        [origin.longitude, origin.latitude],
        [destination.longitude, destination.latitude],
      ],
    },
    approximate: true,
  };
}

export async function osrmBrowserFallback(
  origin: Coordinates,
  destination: Coordinates,
  signal?: AbortSignal,
): Promise<RoadRoute> {
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), 6500);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort, { once: true });
  try {
    const points = `${origin.longitude.toFixed(6)},${origin.latitude.toFixed(6)};${destination.longitude.toFixed(6)},${destination.latitude.toFixed(6)}`;
    const url = `https://router.project-osrm.org/route/v1/driving/${points}?overview=full&geometries=geojson&alternatives=false&steps=false`;
    const upstream = await fetch(url, { signal: controller.signal, cache: "no-store" });
    if (!upstream.ok) {
      throw new LocationRequestError(locationErrors.LOCATION_PROVIDER_UNAVAILABLE, upstream.status, "LOCATION_PROVIDER_UNAVAILABLE");
    }
    const data = (await upstream.json().catch(() => null)) as {
      code?: string;
      routes?: { distance?: number; duration?: number; geometry?: { type?: string; coordinates?: unknown[] } }[];
    } | null;
    const first = data?.code === "Ok" && Array.isArray(data.routes) ? data.routes[0] : null;
    const coords = first?.geometry?.type === "LineString" && Array.isArray(first.geometry.coordinates)
      ? first.geometry.coordinates.filter(
          (pt): pt is [number, number] =>
            Array.isArray(pt) && pt.length >= 2 && typeof pt[0] === "number" && typeof pt[1] === "number" &&
            Number.isFinite(pt[0]) && Number.isFinite(pt[1]),
        )
      : null;
    if (!first || typeof first.distance !== "number" || typeof first.duration !== "number" || !coords || coords.length < 2) {
      throw new LocationRequestError(locationErrors.ROAD_ROUTE_NOT_FOUND, 404, "ROAD_ROUTE_NOT_FOUND");
    }
    return {
      distanceKm: first.distance / 1000,
      durationSeconds: first.duration,
      geometry: { type: "LineString", coordinates: coords },
    };
  } finally {
    globalThis.clearTimeout(timeoutId);
    signal?.removeEventListener("abort", onAbort);
  }
}

export async function fetchPreviewRoute(
  origin: Coordinates,
  destination: Coordinates,
  signal?: AbortSignal,
): Promise<RoadRoute> {
  const query = new URLSearchParams({
    originLat: origin.latitude.toFixed(6),
    originLon: origin.longitude.toFixed(6),
    destLat: destination.latitude.toFixed(6),
    destLon: destination.longitude.toFixed(6),
  });
  try {
    return await locationRequest<RoadRoute>("route-preview", query, { signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    try {
      return await osrmBrowserFallback(origin, destination, signal);
    } catch {
      if (signal?.aborted) throw error;
      return directRouteFallback(origin, destination);
    }
  }
}

export const locationErrors: Record<string, string> = {
  MAPTILER_NOT_CONFIGURED: "Address search is unavailable. Use GPS, a map pin, or your service area.",
  MAPTILER_CREDENTIALS_REJECTED: "The configured MapTiler key was rejected. Use GPS, a map pin, or your service area.",
  OSRM_NOT_CONFIGURED: "Road routing is unavailable.",
  LOCATION_PROVIDER_TIMEOUT: "The location provider took too long to respond. Try again.",
  LOCATION_PROVIDER_RATE_LIMIT: "The location provider is busy. Wait a moment before trying again.",
  LOCATION_PROVIDER_UNAVAILABLE: "The location provider is unavailable. Try again.",
  ROAD_ROUTE_NOT_FOUND: "No road route was found for these locations.",
  LAWYER_POSITION_UNAVAILABLE: "There is no fresh shared lawyer location.",
  LAWYER_POSITION_CHANGED: "The lawyer location changed. Refresh the route.",
  MEETING_COORDINATES_UNAVAILABLE: "Add a meeting point to calculate a road route.",
  ONSITE_LOCATION_UNAVAILABLE: "On-site location sharing is unavailable for this request.",
  ROUTING_CONSENT_REQUIRED: "Both participants must allow external road routing.",
  GPS_SAMPLE_STALE: "Waiting for a fresh GPS fix.",
  GPS_SHARING_ENDED: "Sharing expired. Start sharing again.",
  GPS_CLIENT_CONSENT_REQUIRED: "The client must confirm live tracking after acceptance.",
};

export class LocationRequestError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) { super(message) }
}

export async function locationRequest<T>(operation: string, query: URLSearchParams, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api/emergency-locations/${operation}?${query}`, { ...options, cache: "no-store" });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new LocationRequestError(locationErrors[error?.code] ?? (response.status === 401
      ? "Sign in again to use location features." : "This location action could not be completed."), response.status, error?.code);
  }
  return response.status === 204 ? undefined as T : await response.json() as T;
}

export async function geocodePlaces(operation: "search" | "reverse", query: URLSearchParams): Promise<Place[]> {
  const response = await fetch(`/api/emergency-locations/${operation}?${query}`, { cache: "no-store" });
  if (response.ok) return (await response.json() as { items: Place[] }).items;
  const problem = await response.json().catch(() => null);
  if (response.status === 401) throw Error("Sign in again to search for an address.");
  const key = process.env.NEXT_PUBLIC_MAPTILER_KEY?.trim();
  const browserFallback = problem?.code === "MAPTILER_NOT_CONFIGURED"
    || problem?.code === "MAPTILER_CREDENTIALS_REJECTED";
  if (problem?.code === "MAPTILER_NOT_CONFIGURED" && !key) {
    return nominatimFallback(operation, query);
  }
  if (!browserFallback || !key) {
    throw Error(locationErrors[problem?.code] ?? "Address lookup could not be completed.");
  }
  // An origin-restricted public key works in the browser. Server geocoding uses a separate key.
  const value = operation === "reverse"
    ? `${query.get("longitude")},${query.get("latitude")}` : query.get("q") ?? "";
  const options = new URLSearchParams({ key, ...(operation === "search" ? { limit: "5", country: "pk" } : {}) });
  let upstream: Response;
  try {
    upstream = await fetch(`https://api.maptiler.com/geocoding/${encodeURIComponent(value)}.json?${options}`, {
      signal: AbortSignal.timeout(6000), cache: "no-store", redirect: "error",
    });
  } catch (error) {
    throw Error(locationErrors[(error as Error).name === "TimeoutError"
      ? "LOCATION_PROVIDER_TIMEOUT" : "LOCATION_PROVIDER_UNAVAILABLE"]);
  }
  if (upstream.status === 401 || upstream.status === 403) {
    throw Error("MapTiler rejected address search for this site. Use GPS, a map pin, or your service area.");
  }
  if (!upstream.ok) throw Error(locationErrors[upstream.status === 429
    ? "LOCATION_PROVIDER_RATE_LIMIT" : "LOCATION_PROVIDER_UNAVAILABLE"]);
  const responseData: { features?: { place_name?: string; center?: number[];
    id?: string; text?: string; context?: { id?: string; text?: string }[] }[] } = await upstream.json().catch(() => ({}));
  if (!Array.isArray(responseData.features)) throw Error(locationErrors.LOCATION_PROVIDER_UNAVAILABLE);
  const matches: Place[] = [];
  for (const feature of responseData.features.slice(0, 5)) {
    if (!feature || typeof feature.place_name !== "string" || !Array.isArray(feature.center)) continue;
    const [longitude, latitude] = feature.center;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) continue;
    const fields = new Map<string, string>();
    for (const entry of [feature, ...(Array.isArray(feature.context) ? feature.context : [])]) {
      if (typeof entry?.id === "string" && typeof entry.text === "string") fields.set(entry.id.split(".")[0], entry.text.slice(0, 120));
    }
    matches.push({ label: feature.place_name.slice(0, 300), longitude, latitude,
      city: fields.get("place") ?? fields.get("municipality") ?? null, district: fields.get("district") ?? null });
  }
  if (responseData.features.length && !matches.length) throw Error(locationErrors.LOCATION_PROVIDER_UNAVAILABLE);
  return matches;
}

export function deviceLocation(): Promise<Coordinates & { accuracyM: number | null }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(Error("Device location is unavailable."));
      return;
    }
    navigator.geolocation.getCurrentPosition(({ coords }) => resolve({
      latitude: coords.latitude, longitude: coords.longitude,
      accuracyM: Number.isFinite(coords.accuracy) ? Math.min(1000, Math.max(0, Math.round(coords.accuracy))) : null,
    }), (error) => reject(Error(error.code === 1 ? "Location permission was denied."
      : "Device location could not be determined.")), { maximumAge: 5000, timeout: 10000, enableHighAccuracy: true });
  });
}

async function nominatimFallback(operation: "search" | "reverse", query: URLSearchParams): Promise<Place[]> {
  const base = "https://nominatim.openstreetmap.org";
  const url = operation === "reverse"
    ? `${base}/reverse?format=jsonv2&lat=${encodeURIComponent(query.get("latitude") ?? "")}&lon=${encodeURIComponent(query.get("longitude") ?? "")}`
    : `${base}/search?format=jsonv2&countrycodes=pk&limit=5&addressdetails=1&q=${encodeURIComponent(query.get("q") ?? "")}`;
  let upstream: Response;
  try {
    upstream = await fetch(url, { signal: AbortSignal.timeout(6000), cache: "no-store" });
  } catch (error) {
    throw Error(locationErrors[(error as Error).name === "TimeoutError"
      ? "LOCATION_PROVIDER_TIMEOUT" : "LOCATION_PROVIDER_UNAVAILABLE"]);
  }
  if (!upstream.ok) {
    throw Error(locationErrors[upstream.status === 429 ? "LOCATION_PROVIDER_RATE_LIMIT" : "LOCATION_PROVIDER_UNAVAILABLE"]);
  }
  const raw = await upstream.json().catch(() => null);
  const rows = operation === "reverse" ? (raw && typeof raw === "object" ? [raw] : []) : (Array.isArray(raw) ? raw : []);
  const matches: Place[] = [];
  for (const item of rows.slice(0, 5)) {
    const lat = Number(item?.lat), lon = Number(item?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || typeof item?.display_name !== "string") continue;
    const addr = (item.address && typeof item.address === "object" ? item.address : {}) as Record<string, string | undefined>;
    matches.push({
      label: item.display_name.slice(0, 300),
      latitude: lat,
      longitude: lon,
      city: (addr.city ?? addr.town ?? addr.state_district ?? null)?.slice(0, 120) ?? null,
      district: (addr.county ?? addr.state_district ?? addr.city ?? null)?.slice(0, 120) ?? null,
    });
  }
  return matches;
}
