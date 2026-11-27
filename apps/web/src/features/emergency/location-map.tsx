"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Map as LibreMap, Marker, GeoJSONSource, StyleSpecification } from "maplibre-gl";
import type { Coordinates, RoadRoute } from "./locations";

const tileKey = process.env.NEXT_PUBLIC_MAPTILER_KEY;

export type NearbyLawyerPin = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  distanceKm?: number | null;
  amountMinor?: number;
  responded?: boolean;
};

export type ClientRequestPin = {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  radiusKm?: number | null;
  amountMinor?: number | null;
  responded?: boolean;
};

const osmStyle: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [
    { id: "canvas", type: "background", paint: { "background-color": "#e6e9e3" } },
    { id: "osm", type: "raster", source: "osm" },
  ],
};

function circlePolygon(center: Coordinates, radiusKm: number): GeoJSON.FeatureCollection {
  const points = 64;
  const latRad = (center.latitude * Math.PI) / 180;
  const dLat = radiusKm / 111.32;
  const dLon = radiusKm / (111.32 * Math.max(0.2, Math.cos(latRad)));
  const coords: [number, number][] = [];
  for (let i = 0; i <= points; i++) {
    const theta = (i / points) * 2 * Math.PI;
    coords.push([center.longitude + dLon * Math.cos(theta), center.latitude + dLat * Math.sin(theta)]);
  }
  return {
    type: "FeatureCollection",
    features: [{
      type: "Feature",
      properties: {},
      geometry: { type: "Polygon", coordinates: [coords] },
    }],
  };
}

function createJusticePin(responded = false, live = false): HTMLDivElement {
  const el = document.createElement("div");
  el.className = live
    ? "tracking-lawyer-pin"
    : responded
      ? "dispatch-advocate-pin dispatch-advocate-pin--responded"
      : "dispatch-advocate-pin";
  el.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18"/><path d="M5 7h14"/><path d="M5 7l-2.5 6h5L5 7z"/><path d="M19 7l-2.5 6h5L19 7z"/><path d="M8 21h8"/></svg>`;
  return el;
}

export function LocationMap({
  meeting,
  lawyer,
  nearbyLawyers,
  clientRequests,
  selectedClientRequestId,
  onSelectClientRequest,
  radiusKm,
  route,
  onPick,
  tracking = false,
  appearance = "standard",
  overlayPanel = false,
}: {
  meeting: Coordinates | null;
  lawyer?: Coordinates | null;
  nearbyLawyers?: NearbyLawyerPin[];
  clientRequests?: ClientRequestPin[];
  selectedClientRequestId?: string | null;
  onSelectClientRequest?: (id: string) => void;
  radiusKm?: number | null;
  route?: RoadRoute | null;
  onPick?: (point: Coordinates) => void;
  tracking?: boolean;
  appearance?: "standard" | "dispatch";
  overlayPanel?: boolean;
}) {
  const dispatch = appearance === "dispatch";
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<LibreMap | null>(null);
  const pick = useRef(onPick);
  const selectClient = useRef(onSelectClientRequest);
  const initialPoint = useRef(meeting ?? lawyer ?? null);
  useEffect(() => {
    if (!initialPoint.current) {
      initialPoint.current = meeting ?? lawyer ?? null;
    }
  }, [meeting, lawyer]);

  const meetingMarkerRef = useRef<Marker | null>(null);
  const lawyerMarkerRef = useRef<Marker | null>(null);
  const lawyerPosRef = useRef<[number, number] | null>(null);
  const lawyerAnimRef = useRef<number | null>(null);
  const nearbyMarkersRef = useRef<globalThis.Map<string, Marker>>(new globalThis.Map());
  const clientMarkersRef = useRef<globalThis.Map<string, Marker>>(new globalThis.Map());
  const hasFittedRef = useRef(false);
  const lastFitSignatureRef = useRef("");

  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [useOsm, setUseOsm] = useState(!tileKey);
  const [attempt, retry] = useState(0);
  const [mapLayout, updateMapLayout] = useState(0);
  const [recenterTick, setRecenterTick] = useState(0);

  useEffect(() => { pick.current = onPick; }, [onPick]);
  useEffect(() => { selectClient.current = onSelectClientRequest; }, [onSelectClientRequest]);

  useEffect(() => {
    if (!container.current) return;
    const target = container.current;
    let active = true;
    let stopWatching: (() => void) | undefined;
    hasFittedRef.current = false;
    lastFitSignatureRef.current = "";

    import("maplibre-gl").then(({ Map, NavigationControl, setWorkerUrl, getVersion }) => {
      if (!active) return;
      setWorkerUrl(`/api/map-worker?v=${encodeURIComponent(getVersion())}`);
      const point = initialPoint.current;
      const style: string | StyleSpecification = (!useOsm && tileKey)
        ? `https://api.maptiler.com/maps/${dispatch ? "streets-v4-light" : "streets-v4"}/style.json?key=${encodeURIComponent(tileKey)}`
        : osmStyle;
      const instance = new Map({
        container: target,
        style,
        center: point ? [point.longitude, point.latitude] : [74.3587, 31.5204],
        zoom: point ? 13 : dispatch ? 12 : 6,
        cooperativeGestures: true,
      });
      map.current = instance;
      if (overlayPanel) {
        const desktop = window.matchMedia("(min-width: 951px)");
        const align = () => instance.setPadding({ left: desktop.matches ? 390 : 0 });
        align();
        const update = () => {
          align();
          updateMapLayout(version => version + 1);
        };
        desktop.addEventListener("change", update);
        stopWatching = () => desktop.removeEventListener("change", update);
      }
      instance.addControl(new NavigationControl({ showCompass: false }));
      instance.on("load", () => { if (active) setReady(true); });
      instance.on("error", () => {
        if (!active) return;
        if (!useOsm && tileKey) {
          setReady(false);
          setUseOsm(true);
        } else {
          setFailed(true);
        }
      });
      instance.on("click", ({ lngLat }) => {
        pick.current?.({ longitude: lngLat.wrap().lng, latitude: lngLat.lat });
      });
    }).catch(() => { if (active) setFailed(true); });

    const nearbyMap = nearbyMarkersRef.current;
    const clientMap = clientMarkersRef.current;

    return () => {
      active = false;
      stopWatching?.();
      if (lawyerAnimRef.current !== null) {
        cancelAnimationFrame(lawyerAnimRef.current);
        lawyerAnimRef.current = null;
      }
      meetingMarkerRef.current?.remove();
      meetingMarkerRef.current = null;
      lawyerMarkerRef.current?.remove();
      lawyerMarkerRef.current = null;
      lawyerPosRef.current = null;
      nearbyMap.forEach((m) => m.remove());
      nearbyMap.clear();
      clientMap.forEach((m) => m.remove());
      clientMap.clear();
      map.current?.remove();
      map.current = null;
    };
  }, [attempt, useOsm, dispatch, overlayPanel]);

  const editable = !!onPick;

  const fitCurrentBounds = useCallback(async (duration = 350) => {
    const instance = map.current;
    if (!ready || !instance) return;
    const { LngLatBounds } = await import("maplibre-gl");
    const bounds = new LngLatBounds();
    let hasBounds = false;

    if (meeting) {
      bounds.extend([meeting.longitude, meeting.latitude]);
      hasBounds = true;
    }
    if (lawyer) {
      bounds.extend([lawyer.longitude, lawyer.latitude]);
      hasBounds = true;
    }
    for (const pin of nearbyLawyers ?? []) {
      bounds.extend([pin.longitude, pin.latitude]);
      hasBounds = true;
    }
    for (const req of clientRequests ?? []) {
      bounds.extend([req.longitude, req.latitude]);
      hasBounds = true;
    }
    if (meeting && radiusKm) {
      const poly = circlePolygon(meeting, radiusKm);
      for (const pt of (poly.features[0]?.geometry as GeoJSON.Polygon | undefined)?.coordinates[0] ?? []) {
        bounds.extend(pt as [number, number]);
      }
    }
    for (const point of route?.geometry?.coordinates ?? []) {
      bounds.extend(point);
      hasBounds = true;
    }

    if (hasBounds && ((meeting && (lawyer || (nearbyLawyers?.length ?? 0) > 0 || radiusKm)) || (lawyer && (meeting || (clientRequests?.length ?? 0) > 0)) || ((clientRequests?.length ?? 0) > 0))) {
      instance.fitBounds(bounds, { padding: 48, maxZoom: 14, duration });
    } else if (meeting) {
      instance.easeTo({ center: [meeting.longitude, meeting.latitude], zoom: 14, duration });
    } else if (lawyer) {
      instance.easeTo({ center: [lawyer.longitude, lawyer.latitude], zoom: 13, duration });
    }
  }, [ready, meeting, lawyer, nearbyLawyers, clientRequests, radiusKm, route]);

  useEffect(() => {
    const instance = map.current;
    if (!ready || !instance) return;
    let active = true;

    import("maplibre-gl").then(({ Marker, Popup }) => {
      if (!active) return;

      // 1. Meeting / Client Pin
      if (meeting) {
        if (!meetingMarkerRef.current) {
          const element = dispatch ? document.createElement("div") : undefined;
          if (element) element.className = "dispatch-selected-pin";
          const marker = new Marker({ element, color: tracking ? "#b52028" : "#141b2b", draggable: editable })
            .setLngLat([meeting.longitude, meeting.latitude])
            .setPopup(new Popup({ offset: 18 }).setText(tracking ? "Meeting point" : "Your location"))
            .addTo(instance);
          marker.getElement().setAttribute("aria-label", "Your location pin");
          marker.on("dragend", () => {
            const point = marker.getLngLat().wrap();
            pick.current?.({ longitude: point.lng, latitude: point.lat });
          });
          meetingMarkerRef.current = marker;
        } else {
          meetingMarkerRef.current.setLngLat([meeting.longitude, meeting.latitude]);
          meetingMarkerRef.current.setDraggable(editable);
        }
      } else if (meetingMarkerRef.current) {
        meetingMarkerRef.current.remove();
        meetingMarkerRef.current = null;
      }

      // 2. Live Lawyer Marker (smoothly interpolated in-place)
      if (lawyer) {
        const nextPos: [number, number] = [lawyer.longitude, lawyer.latitude];
        if (!lawyerMarkerRef.current) {
          const element = createJusticePin(false, true);
          const marker = new Marker({ element })
            .setLngLat(nextPos)
            .setPopup(new Popup({ offset: 18 }).setText("Lawyer live location"))
            .addTo(instance);
          marker.getElement().setAttribute("aria-label", "Shared lawyer location");
          lawyerMarkerRef.current = marker;
          lawyerPosRef.current = nextPos;
        } else {
          const startPos = lawyerPosRef.current ?? nextPos;
          if (startPos[0] !== nextPos[0] || startPos[1] !== nextPos[1]) {
            if (lawyerAnimRef.current !== null) cancelAnimationFrame(lawyerAnimRef.current);
            const startTime = performance.now();
            const duration = 650;
            const animate = (now: number) => {
              if (!active || !lawyerMarkerRef.current) return;
              const t = Math.min(1, (now - startTime) / duration);
              const eased = 1 - Math.pow(1 - t, 3);
              const lng = startPos[0] + (nextPos[0] - startPos[0]) * eased;
              const lat = startPos[1] + (nextPos[1] - startPos[1]) * eased;
              lawyerMarkerRef.current.setLngLat([lng, lat]);
              lawyerPosRef.current = [lng, lat];
              if (t < 1) {
                lawyerAnimRef.current = requestAnimationFrame(animate);
              } else {
                lawyerAnimRef.current = null;
                lawyerPosRef.current = nextPos;
              }
            };
            lawyerAnimRef.current = requestAnimationFrame(animate);
          }
        }
      } else if (lawyerMarkerRef.current) {
        if (lawyerAnimRef.current !== null) {
          cancelAnimationFrame(lawyerAnimRef.current);
          lawyerAnimRef.current = null;
        }
        lawyerMarkerRef.current.remove();
        lawyerMarkerRef.current = null;
        lawyerPosRef.current = null;
      }

      // 3. Nearby Lawyers Pins (diffed in-place)
      const incomingIds = new Set((nearbyLawyers ?? []).map((p) => p.id));
      for (const [id, marker] of nearbyMarkersRef.current.entries()) {
        if (!incomingIds.has(id)) {
          marker.remove();
          nearbyMarkersRef.current.delete(id);
        }
      }
      for (const pin of nearbyLawyers ?? []) {
        const feeText = pin.amountMinor !== undefined ? ` · PKR ${Math.round(pin.amountMinor / 100).toLocaleString("en-PK")}` : "";
        const distText = typeof pin.distanceKm === "number" ? ` · ${pin.distanceKm.toFixed(1)} km` : "";
        const label = `${pin.name}${distText}${feeText}`;
        const existing = nearbyMarkersRef.current.get(pin.id);
        if (existing) {
          existing.setLngLat([pin.longitude, pin.latitude]);
          existing.getPopup()?.setText(label);
        } else {
          const element = createJusticePin(Boolean(pin.responded), false);
          const marker = new Marker({ element })
            .setLngLat([pin.longitude, pin.latitude])
            .setPopup(new Popup({ offset: 18 }).setText(label))
            .addTo(instance);
          marker.getElement().setAttribute("aria-label", `${pin.name}${distText}`);
          nearbyMarkersRef.current.set(pin.id, marker);
        }
      }

      // 4. Client Broadcast Pins for Lawyer Radar (diffed in-place)
      const incomingClientIds = new Set((clientRequests ?? []).map((p) => p.id));
      for (const [id, marker] of clientMarkersRef.current.entries()) {
        if (!incomingClientIds.has(id)) {
          marker.remove();
          clientMarkersRef.current.delete(id);
        }
      }
      for (const req of clientRequests ?? []) {
        const feeText = req.amountMinor != null ? `PKR ${Math.round(req.amountMinor / 100).toLocaleString("en-PK")}` : "Request";
        const label = `${req.label} · ${feeText}`;
        const isSelected = req.id === selectedClientRequestId;
        const pinClass = [
          "dispatch-client-pin",
          req.responded ? "dispatch-client-pin--responded" : "",
          isSelected ? "dispatch-client-pin--selected" : "",
        ].filter(Boolean).join(" ");
        const existing = clientMarkersRef.current.get(req.id);
        if (existing) {
          existing.setLngLat([req.longitude, req.latitude]);
          existing.getPopup()?.setText(label);
          const el = existing.getElement();
          el.className = pinClass;
          el.textContent = feeText;
        } else {
          const el = document.createElement("button");
          el.type = "button";
          el.className = pinClass;
          el.textContent = feeText;
          el.addEventListener("click", (e) => {
            e.stopPropagation();
            selectClient.current?.(req.id);
          });
          const marker = new Marker({ element: el })
            .setLngLat([req.longitude, req.latitude])
            .setPopup(new Popup({ offset: 18 }).setText(label))
            .addTo(instance);
          marker.getElement().setAttribute("aria-label", label);
          clientMarkersRef.current.set(req.id, marker);
        }
      }

      // 5. Search Radius GeoJSON Layer
      const radiusCollection: GeoJSON.FeatureCollection = meeting && radiusKm
        ? circlePolygon(meeting, radiusKm)
        : { type: "FeatureCollection", features: [] };
      const radiusSource = instance.getSource<GeoJSONSource>("urgent-radius");
      if (radiusSource) {
        radiusSource.setData(radiusCollection);
      } else {
        instance.addSource("urgent-radius", { type: "geojson", data: radiusCollection });
        instance.addLayer({
          id: "urgent-radius-fill",
          type: "fill",
          source: "urgent-radius",
          paint: { "fill-color": dispatch ? "#ffca16" : "#225baa", "fill-opacity": dispatch ? 0.2 : 0.08 },
        });
        instance.addLayer({
          id: "urgent-radius-line",
          type: "line",
          source: "urgent-radius",
          paint: { "line-color": dispatch ? "#b88700" : "#225baa", "line-width": 2, "line-dasharray": [3, 2] },
        });
      }

      // 6. Road Route GeoJSON Layer
      const geometry = route?.geometry;
      const collection: GeoJSON.FeatureCollection = {
        type: "FeatureCollection",
        features: geometry ? [{ type: "Feature", properties: {}, geometry }] : [],
      };
      const source = instance.getSource<GeoJSONSource>("urgent-road");
      if (source) {
        source.setData(collection);
      } else {
        instance.addSource("urgent-road", { type: "geojson", data: collection });
        instance.addLayer({
          id: "urgent-road",
          type: "line",
          source: "urgent-road",
          paint: { "line-color": tracking ? "#c29500" : "#225baa", "line-width": 5 },
        });
      }

      // 7. Auto-fit only on initial data appearance, radius change, or explicit Recenter
      const fitSignature = `${Boolean(meeting)}-${Boolean(lawyer)}-${radiusKm ?? 0}-${(nearbyLawyers?.length ?? 0) > 0}-${(clientRequests?.length ?? 0) > 0}-${Boolean(route)}-${mapLayout}`;
      if (!hasFittedRef.current || lastFitSignatureRef.current !== fitSignature) {
        hasFittedRef.current = true;
        lastFitSignatureRef.current = fitSignature;
        void fitCurrentBounds(dispatch ? 0 : 350);
      }
    }).catch(() => { if (active) setFailed(true); });

    return () => { active = false; };
  }, [ready, meeting, lawyer, nearbyLawyers, clientRequests, selectedClientRequestId, radiusKm, route, editable, tracking, dispatch, mapLayout, fitCurrentBounds]);

  useEffect(() => {
    if (!ready || !map.current || !selectedClientRequestId) return;
    const match = clientRequests?.find((item) => item.id === selectedClientRequestId);
    if (match) {
      map.current.easeTo({ center: [match.longitude, match.latitude], zoom: Math.max(map.current.getZoom(), 13), duration: 450 });
    }
  }, [ready, selectedClientRequestId, clientRequests]);

  useEffect(() => {
    if (recenterTick > 0) void fitCurrentBounds();
  }, [recenterTick, fitCurrentBounds]);

  const hasAnyPoint = Boolean(meeting || lawyer || (nearbyLawyers?.length ?? 0) > 0 || (clientRequests?.length ?? 0) > 0);

  return (
    <section className={dispatch ? "dispatch-location-map" : "emergency-map-wrap"} aria-label="Emergency location map">
      <div ref={container} aria-label="Interactive map" style={{ height: "var(--urgent-map-height, 340px)", maxWidth: "100%" }} />
      {ready && hasAnyPoint && !overlayPanel && (
        <button
          type="button"
          data-no-loading
          className="dispatch-recenter-btn"
          aria-label="Recenter map"
          onClick={() => setRecenterTick((v) => v + 1)}
        >
          Recenter
        </button>
      )}
      {!ready && !failed && <p className={dispatch ? "dispatch-map-status" : undefined} role="status">Loading interactive map…</p>}
      {failed && (
        <p className={dispatch ? "dispatch-map-status" : undefined} role="status">
          Map tiles unavailable. GPS and service-area search still work.{" "}
          <button type="button" data-no-loading onClick={() => { setReady(false); setFailed(false); retry((v) => v + 1); }}>
            Retry map
          </button>
        </p>
      )}
      {editable && !dispatch && <p className="emergency-map-hint">Click anywhere on the map or drag your pin to set your exact location.</p>}
    </section>
  );
}
