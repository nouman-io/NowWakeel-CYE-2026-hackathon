"use client";

import { useCallback, useEffect, useState } from "react";
import { AuthForm } from "@/components/auth-form";
import { setAvailability } from "./actions";
import type { Presence } from "./api";
import { categories, urgentModes } from "./constants";
import { UrgentLive } from "./live";
import { LocationMap } from "./location-map";
import { deviceLocation, type Coordinates } from "./locations";

export function PresencePanel({ presence }: { presence: Presence }) {
  const [coords, setCoords] = useState<Coordinates | null>(
    presence.latitude !== null && presence.longitude !== null
      ? { latitude: presence.latitude, longitude: presence.longitude }
      : null
  );
  const [locationFresh, setLocationFresh] = useState(presence.locationFresh);
  const [locStatus, setLocStatus] = useState("");
  const [showPicker, setShowPicker] = useState(false);

  const sendHeartbeatWithLocation = useCallback(async (point: Coordinates, accuracyM: number | null) => {
    try {
      const response = await fetch("/api/urgent-heartbeat", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latitude: point.latitude,
          longitude: point.longitude,
          accuracyM: accuracyM ?? 25,
        }),
      });
      if (response.ok) {
        const updated = (await response.json()) as Presence;
        setLocationFresh(updated.locationFresh);
        setCoords(
          updated.latitude !== null && updated.longitude !== null
            ? { latitude: updated.latitude, longitude: updated.longitude }
            : point
        );
        setLocStatus(
          `Location ON (${point.latitude.toFixed(4)}, ${point.longitude.toFixed(4)}) — discoverable within 5–10 km.`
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
      await sendHeartbeatWithLocation(point, fix.accuracyM);
    } catch (error) {
      setLocStatus(`${(error as Error).message} You can set your pin manually on the map below.`);
      setShowPicker(true);
    }
  }, [sendHeartbeatWithLocation]);

  useEffect(() => {
    if (!presence.accepting) return;
    let active = true;
    let watchId: number | null = null;

    const pushCurrent = async () => {
      if (document.visibilityState !== "visible" || !active) return;
      if (coords) {
        await sendHeartbeatWithLocation(coords, presence.accuracyM ?? 25);
        return;
      }
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          ({ coords: c }) => {
            if (!active) return;
            const point = { latitude: c.latitude, longitude: c.longitude };
            setCoords(point);
            const acc = Number.isFinite(c.accuracy) ? Math.min(1000, Math.max(0, Math.round(c.accuracy))) : 25;
            void sendHeartbeatWithLocation(point, acc);
          },
          () => {
            if (active) setLocStatus("Browser location is off. Click “Set location on map” or enable GPS to appear in 5–10 km client searches.");
          },
          { maximumAge: 15000, timeout: 8000 }
        );
      }
    };

    void pushCurrent();
    if (navigator.geolocation && !coords) {
      watchId = navigator.geolocation.watchPosition(
        ({ coords: c }) => {
          if (!active) return;
          const point = { latitude: c.latitude, longitude: c.longitude };
          setCoords(point);
          const acc = Number.isFinite(c.accuracy) ? Math.min(1000, Math.max(0, Math.round(c.accuracy))) : 25;
          void sendHeartbeatWithLocation(point, acc);
        },
        undefined,
        { maximumAge: 15000, enableHighAccuracy: true }
      );
    }
    const interval = window.setInterval(() => { void pushCurrent(); }, 20000);
    return () => {
      active = false;
      window.clearInterval(interval);
      if (watchId !== null && navigator.geolocation) navigator.geolocation.clearWatch(watchId);
    };
  }, [presence.accepting, presence.accuracyM, coords, sendHeartbeatWithLocation]);

  return (
    <section className="emergency-card">
      <h2>Urgent availability &amp; live location</h2>
      <p>
        {presence.fresh && locationFresh
          ? "Online with live location ON. Clients within 5–10 km can see you and receive your offers."
          : presence.fresh
            ? "Heartbeat is active, but your location is OFF. Turn on GPS or pin your location to receive 5–10 km broadcasts."
            : "This account is currently offline. Save availability and turn on location to receive nearby requests."}
      </p>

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

      {presence.accepting && (
        <div className="emergency-actions" style={{ marginTop: "1rem" }}>
          <button type="button" className="emergency-action" onClick={() => void captureDeviceLocation()}>
            Share live GPS location
          </button>
          <button type="button" className="emergency-exit" onClick={() => setShowPicker((v) => !v)}>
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
              void sendHeartbeatWithLocation(point, 25);
            }}
          />
        </div>
      )}

      <UrgentLive heartbeat={presence.accepting} />
    </section>
  );
}
