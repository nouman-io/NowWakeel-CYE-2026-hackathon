"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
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

export function LocationMap({
  meeting,
  lawyer,
  nearbyLawyers,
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
  const initialPoint = useRef(meeting);
  useEffect(() => { initialPoint.current = meeting; }, [meeting]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [useOsm, setUseOsm] = useState(!tileKey);
  const [attempt, retry] = useState(0);
  const [mapLayout, updateMapLayout] = useState(0);

  useEffect(() => { pick.current = onPick; }, [onPick]);

  useEffect(() => {
    if (!container.current) return;
    const target = container.current;
    let active = true;
    let stopWatching: (() => void) | undefined;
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
    return () => { active = false; stopWatching?.(); map.current?.remove(); map.current = null; };
  }, [attempt, useOsm, dispatch, overlayPanel]);

  const editable = !!onPick;
  useEffect(() => {
    const instance = map.current;
    if (!ready || !instance) return;
    let active = true;
    const markers: Marker[] = [];
    import("maplibre-gl").then(({ Marker, Popup, LngLatBounds }) => {
      if (!active) return;
      const bounds = new LngLatBounds();
      let hasBounds = false;

      if (meeting) {
        const element = dispatch ? document.createElement("div") : undefined;
        if (element) element.className = "dispatch-selected-pin";
        const marker = new Marker({ element, color: tracking ? "#b52028" : "#141b2b", draggable: editable })
          .setLngLat([meeting.longitude, meeting.latitude])
          .setPopup(new Popup({ offset: 18 }).setText("Your location"))
          .addTo(instance);
        marker.getElement().setAttribute("aria-label", "Your location pin");
        marker.on("dragend", () => {
          const point = marker.getLngLat().wrap();
          pick.current?.({ longitude: point.lng, latitude: point.lat });
        });
        markers.push(marker);
        bounds.extend([meeting.longitude, meeting.latitude]);
        hasBounds = true;
      }

      if (lawyer) {
        const marker = new Marker({ color: tracking ? "#b38600" : "#1b7757" })
          .setLngLat([lawyer.longitude, lawyer.latitude])
          .setPopup(new Popup({ offset: 18 }).setText("Lawyer live location"))
          .addTo(instance);
        marker.getElement().setAttribute("aria-label", "Shared lawyer location");
        markers.push(marker);
        bounds.extend([lawyer.longitude, lawyer.latitude]);
        hasBounds = true;
      }

      for (const pin of nearbyLawyers ?? []) {
        const feeText = pin.amountMinor !== undefined ? ` · PKR ${Math.round(pin.amountMinor / 100).toLocaleString("en-PK")}` : "";
        const distText = typeof pin.distanceKm === "number" ? ` · ${pin.distanceKm.toFixed(1)} km` : "";
        const element = dispatch ? document.createElement("div") : undefined;
        if (element) element.className = "dispatch-advocate-pin";
        const marker = new Marker({ element, color: pin.responded ? "#d97706" : "#15803d" })
          .setLngLat([pin.longitude, pin.latitude])
          .setPopup(new Popup({ offset: 18 }).setText(`${pin.name}${distText}${feeText}`))
          .addTo(instance);
        marker.getElement().setAttribute("aria-label", `${pin.name}${distText}`);
        markers.push(marker);
        bounds.extend([pin.longitude, pin.latitude]);
        hasBounds = true;
      }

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
      if (meeting && radiusKm) {
        for (const pt of (radiusCollection.features[0]?.geometry as GeoJSON.Polygon | undefined)?.coordinates[0] ?? []) {
          bounds.extend(pt as [number, number]);
        }
      }

      const geometry = route?.geometry;
      const collection: GeoJSON.FeatureCollection = {
        type: "FeatureCollection",
        features: geometry ? [{ type: "Feature", properties: {}, geometry }] : [],
      };
      const source = instance.getSource<GeoJSONSource>("urgent-road");
      if (source) source.setData(collection);
      else {
        instance.addSource("urgent-road", { type: "geojson", data: collection });
        instance.addLayer({
          id: "urgent-road",
          type: "line",
          source: "urgent-road",
          paint: { "line-color": tracking ? "#c29500" : "#225baa", "line-width": 5 },
        });
      }
      for (const point of geometry?.coordinates ?? []) {
        bounds.extend(point);
        hasBounds = true;
      }

      if (hasBounds && ((meeting && (lawyer || (nearbyLawyers?.length ?? 0) > 0 || radiusKm)) || (lawyer && meeting))) {
        instance.fitBounds(bounds, { padding: 42, maxZoom: 14, duration: 0 });
      } else if (meeting) {
        instance.jumpTo({ center: [meeting.longitude, meeting.latitude], zoom: 14 });
      }
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; markers.forEach((marker) => marker.remove()); };
  }, [ready, meeting, lawyer, nearbyLawyers, radiusKm, route, editable, tracking, dispatch, mapLayout]);

  return (
    <section className={dispatch ? "dispatch-location-map" : undefined} aria-label="Emergency location map">
      <div ref={container} aria-label="Interactive map" style={{ height: "var(--urgent-map-height, 340px)", maxWidth: "100%" }} />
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
