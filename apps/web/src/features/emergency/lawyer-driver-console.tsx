"use client";

import { startUrgentPolling } from "./polling";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { fee } from "@/lib/catalog/format";
import type { BroadcastFeedItem, Presence, RadarView, Summary } from "./api";
import { categories, categoryLabel, modeLabel, urgentModes } from "./constants";
import { urgentCallEvent, urgentConnectedEvent, urgentRefreshEvent } from "./events";
import { UrgentLive } from "./live";
import { LocationMap, type ClientRequestPin } from "./location-map";
import { deviceLocation, fetchPreviewRoute, type Coordinates, type RoadRoute } from "./locations";
import styles from "./driver.module.css";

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

function countdown(expiresAt: string, nowMs: number) {
  const diff = Math.max(0, Math.floor((Date.parse(expiresAt) - nowMs) / 1000));
  const mins = Math.floor(diff / 60);
  const secs = diff % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function LawyerDriverConsole({
  initialRadar,
  assigned,
  offset,
  incomingCalls,
}: {
  initialRadar: RadarView;
  assigned: Promise<AssignedPage>;
  offset: number;
  incomingCalls?: ReactNode;
}) {
  const router = useRouter();
  const [radar, setRadar] = useState<RadarView>(initialRadar);
  const [presence, setPresence] = useState<Presence>(initialRadar.presence);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    initialRadar.presence.categories.length ? initialRadar.presence.categories : [categories[0][0]]
  );
  const [selectedModes, setSelectedModes] = useState<string[]>(
    initialRadar.presence.modes.length ? initialRadar.presence.modes : ["ON_SITE", "PHONE", "VIDEO"]
  );
  const [coords, setCoords] = useState<Coordinates | null>(() => {
    const saved = readStoredLocation();
    if (saved?.source === "pin" && saved.coords) return saved.coords;
    return initialRadar.presence.latitude !== null && initialRadar.presence.longitude !== null
      ? { latitude: initialRadar.presence.latitude, longitude: initialRadar.presence.longitude }
      : null;
  });
  const [locationSource, setLocationSource] = useState<"gps" | "pin" | null>(() => {
    if (!initialRadar.presence.accepting) return null;
    return readStoredLocation()?.source ?? null;
  });
  const [locStatus, setLocStatus] = useState("");
  const [pinMode, setPinMode] = useState(false);
  const [radarRadiusKm, setRadarRadiusKm] = useState<number>(400);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [tab, setTab] = useState<"radar" | "assigned">(offset > 0 ? "assigned" : "radar");
  const [selectedId, setSelectedId] = useState<string | null>(initialRadar.items[0]?.intakeId ?? null);
  const [togglingOnline, setTogglingOnline] = useState(false);
  const [counterOpen, setCounterOpen] = useState<string | null>(null);
  const [counterPkr, setCounterPkr] = useState<Record<string, string>>({});
  const [counterNote, setCounterNote] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [feedUnavailable, setFeedUnavailable] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [previewRoute, setPreviewRoute] = useState<RoadRoute | null>(null);

  const current = useRef(initialRadar);
  const refreshing = useRef(false);
  const responseRevision = useRef(0);
  const initialActiveTripId = useRef(initialRadar.activeTrip?.requestId ?? null);
  const redirectedTripId = useRef<string | null>(null);
  const routedPairRef = useRef<{ key: string; at: number } | null>(null);

  useEffect(() => {
    try {
      if (!presence.accepting || !locationSource) {
        if (!presence.accepting) window.sessionStorage.removeItem(PRESENCE_LOC_STORAGE);
        return;
      }
      window.sessionStorage.setItem(
        PRESENCE_LOC_STORAGE,
        JSON.stringify({ source: locationSource, coords: coords ?? null })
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
        setPresence(updated);
        if (source === "gps") setCoords(point);
        setLocStatus(
          updated.locationFresh
            ? source === "gps"
              ? "Live GPS active"
              : "Service pin active"
            : "Waiting for a fresh location"
        );
      } else {
        setLocStatus("Go online first to share your live location.");
      }
    } catch {
      setLocStatus("Could not send location heartbeat. Retrying…");
    }
  }, []);

  const captureDeviceLocation = useCallback(async () => {
    setLocStatus("Detecting GPS…");
    try {
      const fix = await deviceLocation();
      const point = { latitude: fix.latitude, longitude: fix.longitude };
      setCoords(point);
      setLocationSource("gps");
      setPinMode(false);
      if (document.visibilityState === "visible") await sendHeartbeatWithLocation(point, fix.accuracyM, "gps");
    } catch (error) {
      setLocStatus(`${(error as Error).message} Tap "Move pin" and click the map.`);
      setPinMode(true);
    }
  }, [sendHeartbeatWithLocation]);

  const pin = locationSource === "pin" ? coords : null;
  useEffect(() => {
    if (!presence.accepting) return;
    let active = true;

    async function publish() {
      if (!active || document.visibilityState !== "visible") return;
      if (locationSource === "pin" && pin) {
        await sendHeartbeatWithLocation(pin, null, "pin");
        return;
      }
      if (locationSource === "gps") {
        try {
          const fix = await deviceLocation();
          if (!active || document.visibilityState !== "visible") return;
          await sendHeartbeatWithLocation({ latitude: fix.latitude, longitude: fix.longitude }, fix.accuracyM, "gps");
          return;
        } catch {
          if (active) setLocStatus("GPS unavailable — tap the map to set your location pin.");
        }
      }
      try {
        const res = await fetch("/api/urgent-heartbeat", { method: "POST", cache: "no-store" });
        if (res.ok && active) {
          const updated = (await res.json()) as Presence;
          setPresence(updated);
        }
      } catch {
        // Retry on next interval.
      }
    }

    void publish();
    const timer = window.setInterval(() => void publish(), 20000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") void publish();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [presence.accepting, locationSource, pin, sendHeartbeatWithLocation]);

  const refreshRadar = useCallback(async () => {
    if (refreshing.current) return;
    refreshing.current = true;
    const revision = responseRevision.current;
    try {
      const res = await fetch("/api/emergency-dispatch/radar", { cache: "no-store" });
      if (!res.ok) {
        setFeedUnavailable(true);
        return;
      }
      const next = (await res.json()) as RadarView;
      if (revision !== responseRevision.current) return;
      const visible = new Set(next.items.map((item) => item.intakeId));
      const previous = current.current;
      current.current = next;
      setRadar(next);
      setPresence(next.presence);
      setFeedUnavailable(false);
      if (previous.items.some((item) => item.myOffer?.state === "PENDING" && !visible.has(item.intakeId))) {
        router.refresh();
      }
    } catch {
      setFeedUnavailable(true);
    } finally {
      refreshing.current = false;
    }
  }, [router]);

  useEffect(() => {
    const refreshVisible = () => {
      if (document.visibilityState === "visible") void refreshRadar();
    };
    const refreshIncoming = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const stopPolling = startUrgentPolling(refreshVisible);
    const tick = window.setInterval(() => setNowMs(Date.now()), 1000);
    window.addEventListener(urgentRefreshEvent, refreshVisible);
    window.addEventListener(urgentCallEvent, refreshIncoming);
    window.addEventListener(urgentConnectedEvent, refreshVisible);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      stopPolling();
      window.clearInterval(tick);
      window.removeEventListener(urgentRefreshEvent, refreshVisible);
      window.removeEventListener(urgentCallEvent, refreshIncoming);
      window.removeEventListener(urgentConnectedEvent, refreshVisible);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [refreshRadar, router]);

  async function saveAvailability(nextAccepting: boolean, cats = selectedCategories, modes = selectedModes) {
    if (nextAccepting && (cats.length === 0 || modes.length === 0)) {
      setPrefsOpen(true);
      setErrorMsg("Select at least one category and one mode to go online.");
      return;
    }
    setTogglingOnline(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/emergency-dispatch/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accepting: nextAccepting,
          categories: cats,
          modes,
          ...(nextAccepting && coords ? { latitude: coords.latitude, longitude: coords.longitude } : {}),
        }),
      });
      if (!res.ok) {
        setErrorMsg("Could not update availability. Ensure your professional profile is approved.");
        return;
      }
      const updated = (await res.json()) as Presence;
      setPresence(updated);
      setPrefsOpen(false);
      if (updated.accepting && !locationSource) {
        void captureDeviceLocation();
      }
      await refreshRadar();
    } catch {
      setErrorMsg("Network error while updating online status.");
    } finally {
      setTogglingOnline(false);
    }
  }

  async function respond(item: BroadcastFeedItem, kind: "ACCEPT" | "COUNTER" | "DECLINED") {
    setBusyId(item.intakeId);
    setErrorMsg("");
    let amountMinor: number | null = null;
    if (kind === "COUNTER") {
      const val = Number(counterPkr[item.intakeId] ?? Math.round(item.publishedAmountMinor / 100));
      if (!Number.isFinite(val) || val <= 0) {
        setErrorMsg("Enter a valid counter-offer fee in PKR.");
        setBusyId(null);
        return;
      }
      amountMinor = Math.round(val * 100);
    }
    try {
      const res = await fetch(`/api/emergency-dispatch/respond?intakeId=${item.intakeId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          amountMinor,
          note: (counterNote[item.intakeId] ?? "").trim() || null,
        }),
      });
      if (!res.ok) {
        const info = await res.json().catch(() => null);
        setErrorMsg(
          (info?.code ?? info?.detail) === "URGENT_LAWYER_OR_QUOTE_UNAVAILABLE"
            ? "Make sure your live location is ON and you are not busy with another active request."
            : "Could not send response. Refreshing radar…"
        );
      } else {
        setCounterOpen(null);
        const offer = (await res.json()) as NonNullable<BroadcastFeedItem["myOffer"]>;
        responseRevision.current += 1;
        const previous = current.current;
        const items =
          kind === "DECLINED"
            ? previous.items.filter((row) => row.intakeId !== item.intakeId)
            : previous.items.map((row) => (row.intakeId === item.intakeId ? { ...row, myOffer: offer } : row));
        const next = { ...previous, items };
        current.current = next;
        setRadar(next);
      }
      await refreshRadar();
    } catch {
      setErrorMsg("Network error while sending your response.");
    } finally {
      setBusyId(null);
    }
  }

  const activeTrip = radar.activeTrip ?? null;

  useEffect(() => {
    const nextTripId = activeTrip?.requestId ?? null;
    if (!nextTripId) return;
    if (nextTripId !== initialActiveTripId.current && redirectedTripId.current !== nextTripId) {
      redirectedTripId.current = nextTripId;
      router.push(`/lawyer/urgent/${nextTripId}`);
    }
  }, [activeTrip?.requestId, router]);

  const lawyerCoords = useMemo(() => {
    if (coords) return coords;
    return typeof presence.latitude === "number" && typeof presence.longitude === "number"
      ? { latitude: presence.latitude, longitude: presence.longitude }
      : null;
  }, [coords, presence.latitude, presence.longitude]);

  const selectedRadarItem = useMemo(
    () => radar.items.find((item) => item.intakeId === selectedId) ?? radar.items[0] ?? null,
    [radar.items, selectedId]
  );

  const routeDestination = useMemo<Coordinates | null>(() => {
    if (activeTrip?.clientLatitude != null && activeTrip?.clientLongitude != null) {
      return { latitude: activeTrip.clientLatitude, longitude: activeTrip.clientLongitude };
    }
    if (selectedRadarItem?.clientLatitude != null && selectedRadarItem?.clientLongitude != null) {
      return { latitude: selectedRadarItem.clientLatitude, longitude: selectedRadarItem.clientLongitude };
    }
    return null;
  }, [activeTrip, selectedRadarItem]);

  useEffect(() => {
    if (!lawyerCoords || !routeDestination) {
      routedPairRef.current = null;
      return;
    }
    const pairKey = `${lawyerCoords.latitude.toFixed(4)},${lawyerCoords.longitude.toFixed(4)}->${routeDestination.latitude.toFixed(4)},${routeDestination.longitude.toFixed(4)}`;
    const prev = routedPairRef.current;
    if (prev && prev.key === pairKey && Date.now() - prev.at < 20_000) return;

    const controller = new AbortController();
    fetchPreviewRoute(lawyerCoords, routeDestination, controller.signal)
      .then((nextRoute) => {
        if (controller.signal.aborted) return;
        routedPairRef.current = { key: pairKey, at: Date.now() };
        setPreviewRoute(nextRoute);
      })
      .catch(() => {
        // Retry cleanly on next coordinate update.
      });
    return () => controller.abort();
  }, [lawyerCoords, routeDestination]);

  const activePreviewRoute = lawyerCoords && routeDestination ? previewRoute : null;
  const previewDistanceSummary = activePreviewRoute
    ? `${activePreviewRoute.approximate ? "~" : ""}${activePreviewRoute.distanceKm.toFixed(1)} km · ${Math.max(1, Math.round(activePreviewRoute.durationSeconds / 60))} min`
    : null;

  const clientPins = useMemo<ClientRequestPin[]>(
    () =>
      radar.items
        .filter((item) => typeof item.clientLatitude === "number" && typeof item.clientLongitude === "number")
        .map((item) => ({
          id: item.intakeId,
          label: `${categoryLabel(item.category)} · ${modeLabel(item.mode)}${
            typeof item.distanceKm === "number" ? ` · ${item.distanceKm.toFixed(1)} km` : ""
          }`,
          latitude: item.clientLatitude as number,
          longitude: item.clientLongitude as number,
          radiusKm: item.radiusKm,
          amountMinor: item.offeredAmountMinor ?? item.publishedAmountMinor,
          responded: Boolean(item.myOffer),
        })),
    [radar.items]
  );

  function toggleCategory(value: string) {
    setSelectedCategories((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]));
  }

  function toggleMode(value: string) {
    setSelectedModes((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]));
  }

  return (
    <div className={styles.driverWorkspace}>
      <div className={styles.driverLiveStrip}>
        <UrgentLive refreshRoute={tab === "assigned"} />
        <div className={styles.driverLiveMeta}>
          <span>{selectedModes.map((m) => modeLabel(m)).join(" · ")}</span>
          <span>•</span>
          <span>{radarRadiusKm} km radar</span>
        </div>
      </div>

      {incomingCalls}

      <div className={styles.driverShell}>
        <div className={styles.driverToolbar}>
          <div className={styles.driverTopGroup}>
            <button
              type="button"
              data-no-loading
              disabled={togglingOnline}
              className={`${styles.driverOnlineBtn} ${presence.accepting ? styles.driverOnlineBtnOn : styles.driverOnlineBtnOff}`}
              onClick={() => void saveAvailability(!presence.accepting)}
            >
              <span className={`${styles.driverDot} ${presence.accepting ? styles.driverDotOn : ""}`} />
              {togglingOnline ? "Updating…" : presence.accepting ? "Online · Taking Requests" : "Offline · Go Online"}
            </button>
            <button
              type="button"
              data-no-loading
              className={`${styles.driverPillBtn} ${prefsOpen ? styles.driverPillBtnActive : ""}`}
              onClick={() => setPrefsOpen((v) => !v)}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
                <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" strokeLinecap="round" />
              </svg>
              Preferences ({selectedCategories.length})
            </button>
          </div>
          {presence.accepting && (
            <div className={styles.driverTopGroup}>
              <label className={styles.driverRangeSelect}>
                <span>Range</span>
                <select
                  aria-label="Radar display range"
                  value={radarRadiusKm}
                  onChange={(e) => setRadarRadiusKm(Number(e.target.value))}
                >
                  {[10, 25, 50, 100, 200, 400].map((km) => (
                    <option key={km} value={km}>
                      {km} km
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                data-no-loading
                className={styles.driverPillBtn}
                onClick={() => void captureDeviceLocation()}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M12 2v3M12 19v3M2 12h3M19 12h3" strokeLinecap="round" />
                </svg>
                Use GPS
              </button>
              <button
                type="button"
                data-no-loading
                className={`${styles.driverPillBtn} ${pinMode ? styles.driverPillBtnActive : ""}`}
                onClick={() => setPinMode((v) => !v)}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
                  <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z" />
                  <circle cx="12" cy="11" r="2" />
                </svg>
                {pinMode ? "Tap map to place pin" : "Move pin"}
              </button>
            </div>
          )}
        </div>

        <div className={styles.driverMapPane}>
          {prefsOpen && (
            <div className={styles.driverPrefsDrawer} role="dialog" aria-label="Availability preferences">
              <div className={styles.driverPrefsHead}>
                <div>
                  <h3>Dispatch preferences</h3>
                  <p>Select urgent matters and consultation modes to receive.</p>
                </div>
              </div>
              <div className={styles.driverPrefsGroup}>
                <span className={styles.driverPrefsGroupLabel}>Urgent categories ({selectedCategories.length})</span>
                <div className={styles.driverPrefsChips}>
                  {categories.map(([value, label]) => {
                    const checked = selectedCategories.includes(value);
                    return (
                      <label key={value} className={`${styles.driverPrefChip} ${checked ? styles.driverPrefChipActive : ""}`}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCategory(value)}
                        />
                        {label}
                      </label>
                    );
                  })}
                </div>
              </div>
              <div className={styles.driverPrefsGroup}>
                <span className={styles.driverPrefsGroupLabel}>Consultation modes ({selectedModes.length})</span>
                <div className={styles.driverPrefsChips}>
                  {urgentModes.map(([value, label]) => {
                    const checked = selectedModes.includes(value);
                    return (
                      <label key={value} className={`${styles.driverPrefChip} ${checked ? styles.driverPrefChipActive : ""}`}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleMode(value)}
                        />
                        {label}
                      </label>
                    );
                  })}
                </div>
              </div>
              <div className={styles.driverPrefsActions}>
                <button
                  type="button"
                  data-no-loading
                  className={styles.driverAcceptBtn}
                  disabled={togglingOnline}
                  onClick={() => void saveAvailability(presence.accepting, selectedCategories, selectedModes)}
                >
                  Save preferences
                </button>
                <button type="button" data-no-loading className={styles.driverCounterBtn} onClick={() => setPrefsOpen(false)}>
                  Close
                </button>
              </div>
            </div>
          )}

          <LocationMap
            appearance="dispatch"
            meeting={activeTrip && routeDestination ? routeDestination : null}
            lawyer={lawyerCoords}
            radiusCenter={lawyerCoords}
            radiusKm={presence.accepting && lawyerCoords && !activeTrip ? radarRadiusKm : null}
            clientRequests={presence.accepting && !activeTrip ? clientPins : []}
            selectedClientRequestId={selectedId}
            route={activePreviewRoute}
            tracking={Boolean(activeTrip)}
            distanceSummary={previewDistanceSummary}
            onSelectClientRequest={(id) => {
              setSelectedId(id);
              setTab("radar");
            }}
            onPick={
              presence.accepting && (pinMode || !lawyerCoords)
                ? (point) => {
                    setCoords(point);
                    setLocationSource("pin");
                    setPinMode(false);
                    void sendHeartbeatWithLocation(point, null, "pin");
                  }
                : undefined
            }
          />

          {!previewDistanceSummary && (
            <div className={styles.driverMapHeader} aria-live="polite">
              <span className={styles.driverMapHeaderDot} aria-hidden="true" />
              <span>
                {activeTrip
                  ? `Active trip · ${activeTrip.city}`
                  : !presence.accepting
                    ? "Offline radar"
                    : presence.locationFresh
                      ? `Your location · ${radarRadiusKm} km`
                      : "Tap map to set pin"}
              </span>
            </div>
          )}

          {presence.accepting && (
            <button
              type="button"
              data-no-loading
              className={styles.driverFloatingGps}
              aria-label="Center on current GPS location"
              onClick={() => void captureDeviceLocation()}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
                <circle cx="12" cy="12" r="3" />
                <path d="M12 2v3M12 19v3M2 12h3M19 12h3" strokeLinecap="round" />
              </svg>
            </button>
          )}

          <div className={styles.driverMapBanner} role="status">
            <span>
              {activeTrip
                ? `Active ${modeLabel(activeTrip.mode)} trip · ${activeTrip.city}${previewDistanceSummary ? ` · ${previewDistanceSummary}` : ""}`
                : !presence.accepting
                  ? "Offline — switch Online to broadcast your radar presence."
                  : presence.locationFresh
                    ? `${locStatus || "Location active"} · ${clientPins.length} nearby broadcast${clientPins.length === 1 ? "" : "s"}${previewDistanceSummary ? ` · Route ${previewDistanceSummary}` : ""}`
                    : locStatus || "Location OFF — tap Use GPS or Move pin to appear in 5–10 km radar."}
            </span>
            {feedUnavailable && <span className={styles.driverBannerReconnecting}>Reconnecting…</span>}
          </div>
        </div>

        <aside className={styles.driverSidePane} aria-label="Driver request feed">
          <div className={styles.driverTabsWrap}>
            <div className={styles.driverTabs}>
              <button
                type="button"
                data-no-loading
                className={`${styles.driverTab} ${tab === "radar" ? styles.driverTabActive : ""}`}
                onClick={() => setTab("radar")}
              >
                <span>Live Radar</span>
                <span className={`${styles.driverTabCount} ${radar.items.length > 0 ? styles.driverTabCountHot : ""}`}>
                  {radar.items.length}
                </span>
              </button>
              <button
                type="button"
                data-no-loading
                className={`${styles.driverTab} ${tab === "assigned" ? styles.driverTabActive : ""}`}
                onClick={() => setTab("assigned")}
              >
                <span>Assigned</span>
                <Suspense fallback={null}><AssignedCount requests={assigned} /></Suspense>
              </button>
            </div>
          </div>

          <div className={styles.driverFeedScroll}>
            {errorMsg && (
              <p className="emergency-live" role="alert" style={{ margin: 0 }}>
                {errorMsg}
              </p>
            )}

            {activeTrip && (
              <div className={styles.driverActiveTripCard}>
                <div className={styles.driverCardHead}>
                  <div>
                    <span className={styles.driverActiveTripTag}>Active Trip</span>
                    <div className={styles.driverMetaRow} style={{ marginTop: "6px", color: "#e2e8f0" }}>
                      <strong>{categoryLabel(activeTrip.category)}</strong>
                      <span>{modeLabel(activeTrip.mode)}</span>
                      <span>{activeTrip.city}</span>
                    </div>
                  </div>
                  <div className={styles.driverOfferPrice}>{fee(activeTrip.amountMinor)}</div>
                </div>
                {activeTrip.meetingAddress && (
                  <p className={styles.driverActiveTripAddr}>{activeTrip.meetingAddress}</p>
                )}
                {previewDistanceSummary && (
                  <p className={styles.driverActiveTripEta}>Estimated route: {previewDistanceSummary}</p>
                )}
                <Link className={styles.driverChosenBanner} href={`/lawyer/urgent/${activeTrip.requestId}`}>
                  Open Live Navigation & Controls →
                </Link>
              </div>
            )}

            {tab === "radar" ? (
              !presence.accepting ? (
                <div className={styles.driverEmptyState}>
                  <span className={styles.driverRadarIcon} aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 12l4-4" strokeLinecap="round" />
                      <circle cx="12" cy="12" r="2" fill="currentColor" />
                    </svg>
                  </span>
                  <h3 className={styles.driverEmptyTitle}>Ready to take urgent cases?</h3>
                  <p className={styles.driverEmptyCopy}>
                    Go online to appear on nearby clients&apos; emergency maps and receive real-time consultation offers.
                  </p>
                  <button
                    type="button"
                    data-no-loading
                    disabled={togglingOnline}
                    className={styles.driverAcceptBtn}
                    onClick={() => void saveAvailability(true)}
                  >
                    {togglingOnline ? "Going online…" : "Go Online Now"}
                  </button>
                </div>
              ) : (
                <>
                  {!presence.locationFresh && (
                    <div className={`${styles.driverEmptyState} ${styles.driverEmptyStateAccent}`}>
                      <h3 className={styles.driverEmptyTitle}>Share your location for 5–10 km radar</h3>
                      <p className={styles.driverEmptyCopy}>
                        Use GPS or tap Move pin and click the map so nearby clients see your distance and exact availability.
                      </p>
                      <div className={styles.driverTopGroup}>
                        <button
                          type="button"
                          data-no-loading
                          className={styles.driverAcceptBtn}
                          onClick={() => void captureDeviceLocation()}
                        >
                          Use GPS now
                        </button>
                        <button
                          type="button"
                          data-no-loading
                          className={styles.driverCounterBtn}
                          onClick={() => setPinMode(true)}
                        >
                          Place pin on map
                        </button>
                      </div>
                    </div>
                  )}
                  {radar.items.length === 0 ? (
                    <div className={styles.driverEmptyState}>
                      <span className={styles.driverRadarIcon} aria-hidden="true">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                          <path d="M12 2a10 10 0 1 0 10 10" strokeLinecap="round" />
                          <path d="M12 6a6 6 0 1 0 6 6" strokeLinecap="round" />
                          <circle cx="12" cy="12" r="2" fill="currentColor" />
                        </svg>
                      </span>
                      <h3 className={styles.driverEmptyTitle}>Scanning nearby area…</h3>
                      <p className={styles.driverEmptyCopy}>
                        No matching client broadcasts right now. Incoming urgent requests appear here automatically.
                      </p>
                      <div className={styles.driverStatusPills}>
                        <span className={styles.driverStatusChip}>Radar {radarRadiusKm} km</span>
                        <span className={styles.driverStatusChip}>{selectedCategories.length} categories</span>
                        <span className={styles.driverStatusChip}>{presence.locationFresh ? "Location active" : "Location pending"}</span>
                      </div>
                    </div>
                  ) : (
                    radar.items.map((item) => {
                      const clientOffer = item.offeredAmountMinor ?? item.publishedAmountMinor;
                      const sent = item.myOffer;
                      const basePkr = Math.round(clientOffer / 100);
                      const isSelected = selectedId === item.intakeId;
                      return (
                        <article
                          key={item.intakeId}
                          className={`${styles.driverCard} ${isSelected ? styles.driverCardSelected : ""}`}
                          onClick={() => setSelectedId(item.intakeId)}
                        >
                          <div className={styles.driverCardHead}>
                            <div style={{ minWidth: 0 }}>
                              <span className="emergency-tag">{categoryLabel(item.category)}</span>
                              <div className={styles.driverMetaRow} style={{ marginTop: "6px" }}>
                                <strong>{modeLabel(item.mode)}</strong>
                                <span>
                                  {item.city}
                                  {item.district ? ` · ${item.district}` : ""}
                                </span>
                                <span>
                                  {typeof item.distanceKm === "number"
                                    ? `${item.distanceKm.toFixed(1)} km away`
                                    : "Service-area match"}
                                </span>
                              </div>
                            </div>
                            <div className={styles.driverOfferPrice}>{fee(clientOffer)}</div>
                          </div>

                          <p className={styles.driverSituation}>{item.situation}</p>

                          <div className={styles.driverMetaRow}>
                            <span>Published: {fee(item.publishedAmountMinor)}</span>
                            <span className={styles.driverCountdown}>Expires {countdown(item.broadcastExpiresAt, nowMs)}</span>
                          </div>

                          {item.acceptedRequestId ? (
                            <Link className={styles.driverChosenBanner} href={`/lawyer/urgent/${item.acceptedRequestId}`}>
                              Client chose you! Open Live Trip →
                            </Link>
                          ) : (
                            <>
                              {sent && (
                                <p className="emergency-live" role="status" style={{ margin: 0 }}>
                                  {sent.kind === "ACCEPT" ? "Accepted" : "Counter-offer"} at {fee(sent.offeredAmountMinor)} · Waiting for client…
                                </p>
                              )}
                              <div className={styles.driverActionRow}>
                                <button
                                  type="button"
                                  className={styles.driverAcceptBtn}
                                  data-no-loading
                                  disabled={busyId !== null}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void respond(item, "ACCEPT");
                                  }}
                                >
                                  Accept {fee(clientOffer)}
                                </button>
                                <button
                                  type="button"
                                  className={styles.driverCounterBtn}
                                  data-no-loading
                                  disabled={busyId !== null}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setCounterOpen((cur) => (cur === item.intakeId ? null : item.intakeId));
                                  }}
                                >
                                  Counter
                                </button>
                                <button
                                  type="button"
                                  className={styles.driverSkipBtn}
                                  data-no-loading
                                  disabled={busyId !== null}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void respond(item, "DECLINED");
                                  }}
                                >
                                  Skip
                                </button>
                              </div>

                              {counterOpen === item.intakeId && (
                                <div className={styles.driverCounterBox} onClick={(e) => e.stopPropagation()}>
                                  <div className={styles.driverQuickChips}>
                                    {[500, 1000, 2000].map((delta) => (
                                      <button
                                        key={delta}
                                        type="button"
                                        data-no-loading
                                        className={styles.driverChip}
                                        onClick={() =>
                                          setCounterPkr((prev) => ({
                                            ...prev,
                                            [item.intakeId]: String(basePkr + delta),
                                          }))
                                        }
                                      >
                                        +{delta.toLocaleString("en-PK")} PKR
                                      </button>
                                    ))}
                                  </div>
                                  <label>
                                    Counter-offer (PKR)
                                    <input
                                      type="number"
                                      min={500}
                                      max={1000000}
                                      step={100}
                                      value={counterPkr[item.intakeId] ?? String(Math.round(item.publishedAmountMinor / 100))}
                                      onChange={(e) =>
                                        setCounterPkr((prev) => ({ ...prev, [item.intakeId]: e.target.value }))
                                      }
                                    />
                                  </label>
                                  <label>
                                    Short note to client
                                    <input
                                      type="text"
                                      maxLength={200}
                                      placeholder="e.g. Can reach in 12 mins"
                                      value={counterNote[item.intakeId] ?? ""}
                                      onChange={(e) =>
                                        setCounterNote((prev) => ({ ...prev, [item.intakeId]: e.target.value }))
                                      }
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    className={styles.driverAcceptBtn}
                                    data-no-loading
                                    disabled={busyId !== null}
                                    onClick={() => void respond(item, "COUNTER")}
                                  >
                                    Send counter-offer
                                  </button>
                                </div>
                              )}
                            </>
                          )}
                        </article>
                      );
                    })
                  )}
                </>
              )
            ) : (
              <>
                <Suspense fallback={<p role="status">Loading assigned requests…</p>}>
                  <AssignedRequests requests={assigned} offset={offset} />
                </Suspense>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

type AssignedPage = { items: Summary[]; nextOffset: number | null };

function AssignedCount({ requests }: { requests: Promise<AssignedPage> }) {
  const { items } = use(requests);
  const active = items.filter(({ state }) => state === "ACTIVE" || state === "PENDING_ACCEPTANCE");
  return <span className={styles.driverTabCount}>{active.length || items.length}</span>;
}

function AssignedRequests({ requests, offset }: { requests: Promise<AssignedPage>; offset: number }) {
  const { items: assigned, nextOffset } = use(requests);
  return (
    <>
      {assigned.length === 0 ? (
        <div className={styles.driverCard}>
          <p className="emergency-muted" style={{ margin: 0 }}>No urgent requests assigned to you yet.</p>
        </div>
      ) : (
        assigned.map((item) => (
          <Link
            key={item.id}
            prefetch={false}
            href={`/lawyer/urgent/${item.id}`}
            className={styles.driverCard}
            style={{ textDecoration: "none", color: "inherit" }}
          >
            <div className={styles.driverCardHead}>
              <strong>{categoryLabel(item.category)}</strong>
              <span className="emergency-tag">{item.state.replaceAll("_", " ")}</span>
            </div>
            <div className={styles.driverMetaRow}>
              <span>{modeLabel(item.mode)}</span>
              <span>{item.city}</span>
              <span>Open Trip →</span>
            </div>
          </Link>
        ))
      )}
      <div className="emergency-actions">
        {offset > 0 && <Link href={`/lawyer/urgent?offset=${Math.max(0, offset - 20)}`}>Previous</Link>}
        {nextOffset !== null && <Link href={`/lawyer/urgent?offset=${nextOffset}`}>Next</Link>}
      </div>
    </>
  );
}
