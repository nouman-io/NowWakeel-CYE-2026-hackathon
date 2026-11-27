"use client";

import { useCallback, useEffect, useState } from "react";
import { AuthForm } from "@/components/auth-form";
import { setAvailability } from "./actions";
import type { Presence } from "./api";
import { categories, urgentModes } from "./constants";
import { UrgentLive } from "./live";
import { LocationMap } from "./location-map";
import { deviceLocation, type Coordinates } from "./locations";

const PRESENCE_LOC_STORAGE = "wakeelnow:lawyer-presence-loc";

type StoredLocation = { source: "gps" | "pin"; coords?: Coordinates | null };

function readStoredLocation(): StoredLocation | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(PRESENCE_LOC_STORAGE);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredLocation;
    if (parsed.source === "gps" || parsed.source === "pin") return parsed;
  } catch {
    // Ignore storage access errors.
  }
  return null;
}

export function PresencePanel({ presence }: { presence: Presence }) {
  const [coords, setCoords] = useState<Coordinates | null>(() => {
    const saved = readStoredLocation();
    if (saved?.source === "pin" && saved.coords) return saved.coords;
    return presence.latitude !== null && presence.longitude !== null
      ? { latitude: presence.latitude, longitude: presence.longitude }
      : null;
  });
  const [locationFresh, setLocationFresh] = useState(presence.locationFresh);
  const [locStatus, setLocStatus] = useState("");
  const [showPicker, setShowPicker] = useState(false);
  const [locationSource, setLocationSource] = useState<"gps" | "pin" | null>(() => {
    if (!presence.accepting) return null;
    return readStoredLocation()?.source ?? null;
  });

  useEffect(() => {
    try {
      if (!presence.accepting || !locationSource) {
        if (!presence.accepting) window.sessionStorage.removeItem(PRESENCE_LOC_STORAGE);
        return;
      }
      window.sessionStorage.setItem(
        PRESENCE_LOC_STORAGE,
        JSON.stringify({ source: locationSource, coords: locationSource === "pin" ? coords : null })
      );
    } catch {
      // Ignore storage access errors.
    }
  }, [presence.accepting, locationSource, coords]);

  const sendHeartbeatWithLocation = useCallback(async (point: Coordinates, accuracyM: number | null, source: "gps" | "pin") => {
    try {
      const response = await fetch("/api/urgent-heartbeat", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latitude: point.latitude,
          longitude: point.longitude,
          accuracyM,
        }),
      });
      if (response.ok) {
        const updated = (await response.json()) as Presence;
        setLocationFresh(updated.locationFresh);
        if (source === "gps") setCoords(point);
        setLocStatus(
          updated.locationFresh ? (source === "gps" ? "Live GPS is active." : "Your selected service pin is active.") : "Waiting for a fresh location."
        );
      } else {
        setLocStatus("Save your urgent availability above first before turning on live location.");
      }
    } catch {
      setLocStatus("Could not send live location heartbeat. Retrying…");
    }
  }, []);

  const captureDeviceLocation = useCallback(async () => {
    setLocStatus("Requesting browser GPS location…");
    try {
      const fix = await deviceLocation();
      const point = { latitude: fix.latitude, longitude: fix.longitude };
      setCoords(point);
      setLocationSource("gps");
      if (document.visibilityState === "visible") await sendHeartbeatWithLocation(point, fix.accuracyM, "gps");
    } catch (error) {
      setLocStatus(`${(error as Error).message} You can set your pin manually on the map below.`);
      setShowPicker(true);
    }
  }, [sendHeartbeatWithLocation]);

  const pin = locationSource === "pin" ? coords : null;
  useEffect(() => {
    if (!presence.accepting || !locationSource) return;
    let active = true;

    async function publish() {
      if (!active || document.visibilityState !== "visible") return;
      if (locationSource === "pin" && pin) {
        await sendHeartbeatWithLocation(pin, null, "pin");
        return;
      }
      try {
        const fix = await deviceLocation();
        if (!active || document.visibilityState !== "visible") return;
        await sendHeartbeatWithLocation({ latitude: fix.latitude, longitude: fix.longitude }, fix.accuracyM, "gps");
      } catch {
        if (active) {
          setLocationFresh(false);
          setLocStatus("GPS could not be refreshed. Try sharing again or choose a stationary pin.");
        }
      }
    }

    if (locationSource === "pin") void publish();
    const timer = window.setInterval(() => void publish(), 20000);
    const onVisibility = () => { if (document.visibilityState === "visible") void publish(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [presence.accepting, locationSource, pin, sendHeartbeatWithLocation]);

  return (
    <section className="emergency-card">
      <h2>Urgent availability &amp; live location</h2>
      <p>
        {presence.accepting && locationFresh
          ? "Location is active. Matching clients can discover your availability."
          : presence.fresh
            ? "Heartbeat is active, but your location is OFF. Turn on GPS or pin your location to receive 5–10 km broadcasts."
            : "This account is currently offline. Save availability and turn on location to receive nearby requests."}
      </p>

      <details open={!presence.accepting || undefined}>
        <summary>Availability settings</summary>
        <AuthForm action={setAvailability} label="Save urgent availability">
          <p>
            <label>
              <input name="accepting" type="checkbox" value="yes" defaultChecked={presence.accepting} />{" "}
              Go online &amp; accept urgent requests while this page is visible
            </label>
          </p>
          <fieldset>
            <legend>Supported categories</legend>
            {categories.map(([value, label]) => (
              <p key={value}>
                <label>
                  <input type="checkbox" name="categories" value={value} defaultChecked={presence.categories.includes(value)} />{" "}
                  {label}
                </label>
              </p>
            ))}
          </fieldset>
          <fieldset>
            <legend>Supported modes</legend>
            {urgentModes.map(([value, label]) => (
              <p key={value}>
                <label>
                  <input type="checkbox" name="modes" value={value} defaultChecked={presence.modes.includes(value)} />{" "}
                  {label}
                </label>
              </p>
            ))}
          </fieldset>
        </AuthForm>
      </details>

      {presence.accepting && (
        <div className="emergency-actions" style={{ marginTop: "1rem" }}>
          <button type="button" data-no-loading className="emergency-action" onClick={() => void captureDeviceLocation()}>
            Share live GPS location
          </button>
          <button type="button" data-no-loading className="emergency-exit" onClick={() => setShowPicker((v) => !v)}>
            {showPicker ? "Hide location map" : "Set pin on map"}
          </button>
        </div>
      )}

      {locStatus && <p className="emergency-live" role="status">{locStatus}</p>}

      {presence.accepting && showPicker && (
        <div style={{ marginTop: ".75rem" }}>
          <LocationMap
            meeting={coords}
            onPick={(point) => {
              setCoords(point);
              setLocationSource("pin");
            }}
          />
        </div>
      )}

      <UrgentLive heartbeat={presence.accepting} />
    </section>
  );
}
