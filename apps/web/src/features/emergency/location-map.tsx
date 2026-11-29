"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Map as LibreMap, Marker, GeoJSONSource, StyleSpecification } from "maplibre-gl";
import type { Coordinates, RoadRoute } from "./locations";

const darkVectorStyleUrl = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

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

const darkRasterStyle: StyleSpecification = {
  version: 8,
  sources: {
    dark: {
      type: "raster",
      tiles: [
        "https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png",
        "https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png",
        "https://c.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png",
      ],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors © CARTO",
    },
  },
  layers: [
    { id: "canvas", type: "background", paint: { "background-color": "#121418" } },
    { id: "dark", type: "raster", source: "dark" },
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
  if (live) {
    el.innerHTML = `<svg class="tracking-lawyer-pulse" data-wakeel-svg="" viewBox="0 0 44 44" width="44" height="44" aria-hidden="true"><circle cx="22" cy="22" r="19" fill="#ffb20e" fill-opacity="0.24" stroke="#ffb20e" stroke-width="1.5"/></svg><span class="tracking-lawyer-badge"><span class="tracking-lawyer-logo" aria-hidden="true"><svg data-wakeel-svg="" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#ffb20e" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17H3v-5l2-5h11l4 5v5h-2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M9 17h6"/></svg></span><span class="tracking-lawyer-wordmark">Advocate</span></span><span class="tracking-lawyer-tip" aria-hidden="true"></span>`;
    return el;
  }
  el.innerHTML = `<svg data-wakeel-svg="" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;
  return el;
}

function createMeetingPin(): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "tracking-meeting-pin";
  el.innerHTML = `<svg data-wakeel-svg="" viewBox="0 0 32 42" width="32" height="42" aria-hidden="true"><path d="M16 1C7.716 1 1 7.716 1 16c0 10.5 15 25 15 25s15-14.5 15-25C31 7.716 24.284 1 16 1Z" fill="#22c55e" stroke="#ffffff" stroke-width="2.5"/><circle cx="16" cy="16" r="5.5" fill="#ffffff"/></svg>`;
  return el;
}

function createPickupPin(showLabel = false): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "indrive-pickup-pin";
  el.innerHTML = `${showLabel ? `<span class="indrive-pickup-tag"><span>Pickup point</span><strong>Your location</strong></span>` : ""}<span class="indrive-pickup-card" aria-hidden="true"><svg data-wakeel-svg="" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5.5" r="2.2" fill="currentColor" stroke="none"/><path d="M8.5 19v-5.5L6.5 11a2 2 0 0 1 0-2.8l1.2-1.2"/><path d="M12 10.5v8.5"/><path d="M15.5 19v-5l2-4.5"/></svg></span><span class="indrive-pickup-stem" aria-hidden="true"></span><span class="indrive-pickup-dot" aria-hidden="true"></span>`;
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
  radiusCenter,
  route,
  onPick,
  tracking = false,
  appearance = "standard",
  overlayPanel = false,
  distanceSummary = null,
}: {
  meeting: Coordinates | null;
  lawyer?: Coordinates | null;
  nearbyLawyers?: NearbyLawyerPin[];
  clientRequests?: ClientRequestPin[];
  selectedClientRequestId?: string | null;
  onSelectClientRequest?: (id: string) => void;
  radiusKm?: number | null;
  radiusCenter?: Coordinates | null;
  route?: RoadRoute | null;
  onPick?: (point: Coordinates) => void;
  tracking?: boolean;
  appearance?: "standard" | "dispatch";
  overlayPanel?: boolean;
  distanceSummary?: string | null;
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
  const meetingKindRef = useRef<string>("");
  const lawyerMarkerRef = useRef<Marker | null>(null);
  const lawyerPosRef = useRef<[number, number] | null>(null);
  const lawyerAnimRef = useRef<number | null>(null);
  const nearbyMarkersRef = useRef<globalThis.Map<string, Marker>>(new globalThis.Map());
  const clientMarkersRef = useRef<globalThis.Map<string, Marker>>(new globalThis.Map());
  const hasFittedRef = useRef(false);
  const lastFitSignatureRef = useRef("");

  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [useRasterFallback, setUseRasterFallback] = useState(false);
  const [attempt, retry] = useState(0);
  const [mapLayout, updateMapLayout] = useState(0);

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
      const style: string | StyleSpecification = !useRasterFallback ? darkVectorStyleUrl : darkRasterStyle;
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
        if (!useRasterFallback && !instance.loaded()) {
          setReady(false);
          setUseRasterFallback(true);
        } else if (!instance.loaded()) {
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
  }, [attempt, useRasterFallback, dispatch, overlayPanel]);

  const editable = !!onPick;
  const meetingDraggable = editable && !tracking;

  useEffect(() => {
    if (ready && map.current) map.current.getCanvas().style.cursor = editable ? "crosshair" : "";
  }, [ready, editable]);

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
    const hasRoute = Boolean(route?.geometry?.coordinates && route.geometry.coordinates.length >= 2);
    const circleCenter = radiusCenter ?? meeting;
    if (!hasRoute && circleCenter && radiusKm) {
      const poly = circlePolygon(circleCenter, radiusKm);
      for (const pt of (poly.features[0]?.geometry as GeoJSON.Polygon | undefined)?.coordinates[0] ?? []) {
        bounds.extend(pt as [number, number]);
        hasBounds = true;
      }
    }
    for (const point of route?.geometry?.coordinates ?? []) {
      bounds.extend(point);
      hasBounds = true;
    }

    if (hasBounds && (hasRoute || (meeting && (lawyer || (nearbyLawyers?.length ?? 0) > 0 || radiusKm)) || (lawyer && (meeting || (clientRequests?.length ?? 0) > 0 || radiusKm)) || ((clientRequests?.length ?? 0) > 0))) {
      instance.fitBounds(bounds, { padding: hasRoute ? 58 : 48, maxZoom: hasRoute ? 15 : 14, duration });
    } else if (meeting) {
      instance.easeTo({ center: [meeting.longitude, meeting.latitude], zoom: 14, duration });
    } else if (lawyer) {
      instance.easeTo({ center: [lawyer.longitude, lawyer.latitude], zoom: 13, duration });
    }
  }, [ready, meeting, lawyer, nearbyLawyers, clientRequests, radiusKm, radiusCenter, route]);

  useEffect(() => {
    const instance = map.current;
    if (!ready || !instance) return;
    let active = true;

    import("maplibre-gl").then(({ Marker, Popup }) => {
      if (!active) return;

      // 1. Meeting / Client Pin
      if (meeting) {
        const nextKind = tracking ? "meeting" : dispatch ? (overlayPanel ? "pickup-label" : "pickup") : "meeting";
        if (meetingMarkerRef.current && meetingKindRef.current !== nextKind) {
          meetingMarkerRef.current.remove();
          meetingMarkerRef.current = null;
        }
        if (!meetingMarkerRef.current) {
          const element = tracking
            ? createMeetingPin()
            : dispatch
              ? createPickupPin(overlayPanel)
              : createMeetingPin();
          const marker = new Marker({
            element,
            anchor: "bottom",
            ...(dispatch && !tracking ? { offset: [0, 8] as [number, number] } : {}),
            color: "#22c55e",
            draggable: meetingDraggable,
          })
            .setLngLat([meeting.longitude, meeting.latitude])
            .setPopup(new Popup({ offset: 24 }).setText(tracking ? "Client meeting point" : "Your location"))
            .addTo(instance);
          marker.getElement().setAttribute("aria-label", tracking ? "Client meeting point" : "Your location pin");
          marker.on("dragend", () => {
            const point = marker.getLngLat().wrap();
            pick.current?.({ longitude: point.lng, latitude: point.lat });
          });
          meetingMarkerRef.current = marker;
          meetingKindRef.current = nextKind;
        } else {
          meetingMarkerRef.current.setLngLat([meeting.longitude, meeting.latitude]);
          meetingMarkerRef.current.setDraggable(meetingDraggable);
          meetingMarkerRef.current.getPopup()?.setText(tracking ? "Client meeting point" : "Your location");
          meetingMarkerRef.current.getElement().setAttribute("aria-label", tracking ? "Client meeting point" : "Your location pin");
        }
      } else if (meetingMarkerRef.current) {
        meetingMarkerRef.current.remove();
        meetingMarkerRef.current = null;
        meetingKindRef.current = "";
      }

      // 2. Live Lawyer Marker (smoothly interpolated in-place)
      if (lawyer) {
        const nextPos: [number, number] = [lawyer.longitude, lawyer.latitude];
        if (!lawyerMarkerRef.current) {
          const element = createJusticePin(false, true);
          const marker = new Marker({ element, anchor: "bottom" })
            .setLngLat(nextPos)
            .setPopup(new Popup({ offset: 22 }).setText("WakeelNow advocate live location"))
            .addTo(instance);
          marker.getElement().setAttribute("aria-label", "WakeelNow advocate live location");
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
      const circleCenter = radiusCenter ?? meeting;
      const radiusCollection: GeoJSON.FeatureCollection = circleCenter && radiusKm
        ? circlePolygon(circleCenter, radiusKm)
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
          paint: { "fill-color": "#3b82f6", "fill-opacity": dispatch ? 0.14 : 0.1 },
        });
        instance.addLayer({
          id: "urgent-radius-line",
          type: "line",
          source: "urgent-radius",
          paint: { "line-color": "#60a5fa", "line-width": 1.8, "line-dasharray": [3, 2], "line-opacity": 0.75 },
        });
      }

      // 6. Road Route GeoJSON Layer
      const geometry = route?.geometry;
      const roadCollection: GeoJSON.FeatureCollection = {
        type: "FeatureCollection",
        features: geometry && !route?.approximate ? [{ type: "Feature", properties: {}, geometry }] : [],
      };
      const approxCollection: GeoJSON.FeatureCollection = {
        type: "FeatureCollection",
        features: geometry && route?.approximate ? [{ type: "Feature", properties: {}, geometry }] : [],
      };
      const source = instance.getSource<GeoJSONSource>("urgent-road");
      if (source) {
        source.setData(roadCollection);
      } else {
        instance.addSource("urgent-road", { type: "geojson", data: roadCollection });
        instance.addLayer({
          id: "urgent-road-casing",
          type: "line",
          source: "urgent-road",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": "#1d4ed8", "line-width": 10.5, "line-opacity": 0.95 },
        });
        instance.addLayer({
          id: "urgent-road",
          type: "line",
          source: "urgent-road",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": "#4d90fe", "line-width": 5.5 },
        });
      }
      const approxSource = instance.getSource<GeoJSONSource>("urgent-road-approx");
      if (approxSource) {
        approxSource.setData(approxCollection);
      } else {
        instance.addSource("urgent-road-approx", { type: "geojson", data: approxCollection });
        instance.addLayer({
          id: "urgent-road-approx",
          type: "line",
          source: "urgent-road-approx",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": "#60a5fa", "line-width": 4.5, "line-dasharray": [2, 1.5], "line-opacity": 0.85 },
        });
      }

      // 7. Auto-fit only on initial data appearance, target/route appearance, radius change, or explicit Recenter
      const routeStart = route?.geometry?.coordinates?.[0];
      const routeEnd = route?.geometry?.coordinates?.[route.geometry.coordinates.length - 1];
      const routeSig = route && routeStart && routeEnd
        ? `${routeStart[0].toFixed(3)},${routeStart[1].toFixed(3)}->${routeEnd[0].toFixed(3)},${routeEnd[1].toFixed(3)}:${route.approximate ? 1 : 0}`
        : "";
      const meetingSig = meeting ? `${meeting.latitude.toFixed(3)},${meeting.longitude.toFixed(3)}` : "";
      const fitSignature = `${meetingSig}-${Boolean(lawyer)}-${radiusKm ?? 0}-${(nearbyLawyers?.length ?? 0) > 0}-${(clientRequests?.length ?? 0) > 0}-${routeSig}-${mapLayout}`;
      if (!hasFittedRef.current || lastFitSignatureRef.current !== fitSignature) {
        hasFittedRef.current = true;
        lastFitSignatureRef.current = fitSignature;
        void fitCurrentBounds(dispatch ? 0 : 350);
      }
    }).catch(() => { if (active) setFailed(true); });

    return () => { active = false; };
  }, [ready, meeting, lawyer, nearbyLawyers, clientRequests, selectedClientRequestId, radiusKm, radiusCenter, route, meetingDraggable, tracking, dispatch, overlayPanel, mapLayout, fitCurrentBounds]);

  useEffect(() => {
    if (!ready || !map.current || !selectedClientRequestId || route || lawyer) return;
    const match = clientRequests?.find((item) => item.id === selectedClientRequestId);
    if (match) {
      map.current.easeTo({ center: [match.longitude, match.latitude], zoom: Math.max(map.current.getZoom(), 13), duration: 450 });
    }
  }, [ready, selectedClientRequestId, clientRequests, route, lawyer]);

  const hasAnyPoint = Boolean(meeting || lawyer || (nearbyLawyers?.length ?? 0) > 0 || (clientRequests?.length ?? 0) > 0);

  return (
    <section className={dispatch ? "dispatch-location-map" : "emergency-map-wrap"} aria-label="Emergency location map">
      <div ref={container} aria-label="Interactive map" style={{ height: "var(--urgent-map-height, 340px)", maxWidth: "100%" }} />
      {ready && distanceSummary && (
        <div className="tracking-distance-pill" role="status" aria-live="polite">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#ffb20e" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
            <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
            <path d="M7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
          </svg>
          <span>{distanceSummary}</span>
        </div>
      )}
      {ready && hasAnyPoint && !overlayPanel && (
        <button
          type="button"
          data-no-loading
          className="dispatch-recenter-btn"
          aria-label="Recenter map"
          onClick={() => void fitCurrentBounds()}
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
      {editable && !dispatch && (
        <p className="emergency-map-hint">
          {tracking ? "Click anywhere on the map to set your lawyer location pin." : "Click anywhere on the map or drag your pin to set your exact location."}
        </p>
      )}
    </section>
  );
}
