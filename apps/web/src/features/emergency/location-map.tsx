"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type { Map as LibreMap, Marker, GeoJSONSource } from "maplibre-gl";
import type { Coordinates, RoadRoute } from "./locations";

const tileKey = process.env.NEXT_PUBLIC_MAPTILER_KEY;

export function LocationMap({ meeting, lawyer, route, onPick, tracking = false }: {
  meeting: Coordinates | null; lawyer?: Coordinates | null; route?: RoadRoute | null;
  onPick?: (point: Coordinates) => void;
  tracking?: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<LibreMap | null>(null);
  const pick = useRef(onPick);
  const initialPoint = useRef(meeting);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => { pick.current = onPick }, [onPick]);

  useEffect(() => {
    if (!tileKey || !container.current) return;
    const target = container.current;
    let active = true;
    import("maplibre-gl").then(({ Map, NavigationControl }) => {
      if (!active) return;
      const point = initialPoint.current;
      const instance = new Map({
        container: target,
        style: `https://api.maptiler.com/maps/streets-v2/style.json?key=${encodeURIComponent(tileKey)}`,
        center: point ? [point.longitude, point.latitude] : [69.3, 30.4],
        zoom: point ? 15 : 5,
        cooperativeGestures: true,
      });
      map.current = instance;
      instance.addControl(new NavigationControl({ showCompass: false }));
      instance.on("load", () => { if (active) setReady(true) });
      instance.on("error", () => { if (active) setFailed(true) });
      instance.on("click", ({ lngLat }) => pick.current?.({ longitude: lngLat.wrap().lng, latitude: lngLat.lat }));
    }).catch(() => { if (active) setFailed(true) });
    return () => { active = false; map.current?.remove(); map.current = null };
  }, [attempt]);

  const editable = !!onPick;
  useEffect(() => {
    const instance = map.current;
    if (!ready || !instance) return;
    let active = true;
    const markers: Marker[] = [];
    import("maplibre-gl").then(({ Marker, LngLatBounds }) => {
      if (!active) return;
      if (meeting) {
        const marker = new Marker({ color: tracking ? "#b52028" : "#20549a", draggable: editable })
          .setLngLat([meeting.longitude, meeting.latitude]).addTo(instance);
        marker.getElement().setAttribute("aria-label", "Meeting point");
        marker.on("dragend", () => {
          const point = marker.getLngLat().wrap();
          pick.current?.({ longitude: point.lng, latitude: point.lat });
        });
        markers.push(marker);
      }
      if (lawyer) {
        const marker = new Marker({ color: tracking ? "#b38600" : "#1b7757" }).setLngLat([lawyer.longitude, lawyer.latitude]).addTo(instance);
        marker.getElement().setAttribute("aria-label", "Shared lawyer location");
        markers.push(marker);
      }
      const geometry = route?.geometry;
      const collection: GeoJSON.FeatureCollection = {
        type: "FeatureCollection", features: geometry ? [{ type: "Feature", properties: {}, geometry }] : [],
      };
      const source = instance.getSource<GeoJSONSource>("urgent-road");
      if (source) source.setData(collection);
      else {
        instance.addSource("urgent-road", { type: "geojson", data: collection });
        instance.addLayer({ id: "urgent-road", type: "line", source: "urgent-road",
          paint: { "line-color": tracking ? "#c29500" : "#225baa", "line-width": 5 } });
      }
      if (meeting && lawyer) {
        const bounds = new LngLatBounds([meeting.longitude, meeting.latitude], [lawyer.longitude, lawyer.latitude]);
        for (const point of geometry?.coordinates ?? []) bounds.extend(point);
        instance.fitBounds(bounds, { padding: 45, maxZoom: 15, duration: 0 });
      } else if (meeting) instance.jumpTo({ center: [meeting.longitude, meeting.latitude], zoom: 15 });
    }).catch(() => { if (active) setFailed(true) });
    return () => { active = false; markers.forEach((marker) => marker.remove()) };
  }, [ready, meeting, lawyer, route, editable, tracking]);

  if (!tileKey) return <p role="status">Map tiles are unavailable. Location fields still work without a map.</p>;
  return <section aria-label="Emergency location map">
    <div ref={container} aria-label="Interactive map" style={{ height: "var(--urgent-map-height, 330px)", maxWidth: "100%" }} />
    {!ready && !failed && <p role="status">Loading map tiles…</p>}
    {failed && <p role="status">Some map data could not load. <button type="button" onClick={() => {
      setReady(false); setFailed(false); retry((value) => value + 1);
    }}>Retry map</button></p>}
    {editable && <p>Select the meeting point on the map or drag the blue pin.</p>}
  </section>;
}
