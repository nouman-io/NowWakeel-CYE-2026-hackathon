"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { startUrgentPolling } from "./polling";
import { LocationMap } from "./location-map";
import {
  deviceLocation,
  directRouteFallback,
  locationRequest,
  LocationRequestError,
  osrmBrowserFallback,
  type Coordinates,
  type RoadRoute,
} from "./locations";
import { movement, watchSharing, type PositionView } from "./gps";
import { urgentConnectedEvent, urgentPositionEvent, urgentSignal } from "./events";

function readPresencePin(): Coordinates | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem("wakeelnow:lawyer-presence-loc");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { coords?: { latitude?: unknown; longitude?: unknown } | null };
    const lat = parsed?.coords?.latitude;
    const lon = parsed?.coords?.longitude;
    if (typeof lat === "number" && typeof lon === "number" && Number.isFinite(lat) && Number.isFinite(lon)) {
      return { latitude: lat, longitude: lon };
    }
  } catch {
    // Ignore storage access errors.
  }
  return null;
}

export function CoordinationMap({ requestId, viewer, meeting, tracking = false, initialLawyer = null }: {
  requestId: string; viewer: "client" | "lawyer"; meeting: Coordinates | null; tracking?: boolean; initialLawyer?: Coordinates | null;
}) {
  const query = useMemo(() => new URLSearchParams({ requestId }), [requestId]);
  const [position, setPosition] = useState<PositionView | null>(null);
  const [route, setRoute] = useState<RoadRoute | null>(null);
  const routed = useRef<{ point: Coordinates; target: Coordinates; at: number; refresh: number } | null>(null);
  const stopWatch = useRef<(() => void) | null>(null);
  const stopKeepalive = useRef<(() => void) | null>(null);
  const activeSharingId = useRef<string | null>(null);
  const generation = useRef(0);
  const [sharing, setSharing] = useState(false);
  const [pinMode, setPinMode] = useState(false);
  const [offline, setOffline] = useState(false);
  const [positionError, setPositionError] = useState("");
  const [needsConsent, setNeedsConsent] = useState(false);
  const [routeStatus, setRouteStatus] = useState("");
  const [sharingStatus, setSharingStatus] = useState("");
  const [requested, setRequested] = useState(Boolean(tracking));
  const [showRoute, setShowRoute] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [allowRouting, setAllowRouting] = useState(Boolean(meeting ?? true));
  const [busy, setBusy] = useState(false);
  const autoStarted = useRef(false);
  useEffect(()=>{
    const stop=()=>{generation.current++;stopKeepalive.current?.();stopKeepalive.current=null;stopWatch.current?.();stopWatch.current=null;activeSharingId.current=null};
    const leave=()=>{stop();setSharing(false);setBusy(false)};
    const disconnected=()=>setOffline(true);
    const connected=()=>setOffline(false);
    window.addEventListener("pagehide",leave);
    window.addEventListener("offline",disconnected);
    window.addEventListener("online",connected);
    return ()=>{
      stop();
      window.removeEventListener("pagehide",leave);
      window.removeEventListener("offline",disconnected);
      window.removeEventListener("online",connected);
    };
  },[query]);
  useEffect(() => {
    let pending: AbortController | undefined;
    let queued=false;
    const load = async () => {
      if (document.visibilityState !== "visible" || !navigator.onLine) return;
      if (pending) { queued=true;return }
      const controller = new AbortController();
      pending = controller;
      try {
        const result = await locationRequest<PositionView>("position", query, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setPosition((old) =>
          old?.lawyer?.version === result.lawyer?.version &&
          old?.lawyer?.observedAt === result.lawyer?.observedAt &&
          old?.lawyer?.latitude === result.lawyer?.latitude &&
          old?.lawyer?.longitude === result.lawyer?.longitude &&
          old?.routingAllowed === result.routingAllowed
            ? old
            : result
        );
        if (!result.lawyer) setRoute(null);
        setPositionError("");
        setNeedsConsent(false);
      } catch (error) {
        if (!controller.signal.aborted) {
          setPosition(null);
          setRoute(null);
          setPositionError((error as Error).message);
          setNeedsConsent(error instanceof LocationRequestError && error.code==="GPS_CLIENT_CONSENT_REQUIRED");
        }
      } finally {
        pending=undefined;
        if (queued && !controller.signal.aborted) { queued=false;void load() }
      }
    };
    void load();
    const stopPolling = startUrgentPolling(() => void load(), { fallbackMs: 12000, connectedMs: 30000 });
    const reload = () => void load();
    let version=0;
    const signal=(event:Event)=>{
      const data=urgentSignal((event as CustomEvent<unknown>).detail);
      if(data?.requestId===requestId&&data.version>version){version=data.version;void load()}
    };
    window.addEventListener(urgentPositionEvent,signal);
    window.addEventListener(urgentConnectedEvent,reload);
    window.addEventListener("online", reload);
    document.addEventListener("visibilitychange", reload);
    return () => {
      pending?.abort(); stopPolling();
      window.removeEventListener(urgentPositionEvent,signal);
      window.removeEventListener(urgentConnectedEvent,reload);
      window.removeEventListener("online", reload); document.removeEventListener("visibilitychange", reload);
    };
  }, [query, refresh, requestId]);

  const expiry = position?.lawyer?.expiresAt;
  useEffect(() => {
    if (!expiry) return;
    const timer = window.setTimeout(() => {
      setPosition(null);
      setRoute(null);
    }, Math.max(0, Date.parse(expiry) - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiry]);

  const meetingLat = meeting?.latitude ?? null;
  const meetingLon = meeting?.longitude ?? null;
  const lawyerLat = position?.lawyer?.latitude ?? null;
  const lawyerLon = position?.lawyer?.longitude ?? null;
  const canRoute = meetingLat !== null && meetingLon !== null && Boolean(position?.routingAllowed);
  const routeEnabled = showRoute && (tracking || requested);
  useEffect(() => {
    if (!routeEnabled || !canRoute || lawyerLat === null || lawyerLon === null || meetingLat === null || meetingLon === null || offline) {
      routed.current = null;
      return;
    }
    const point: Coordinates = { latitude: lawyerLat, longitude: lawyerLon };
    const target: Coordinates = { latitude: meetingLat, longitude: meetingLon };
    const previous = routed.current;
    if (
      previous &&
      previous.refresh === refresh &&
      previous.target.latitude === target.latitude &&
      previous.target.longitude === target.longitude &&
      Date.now() - previous.at < 15_000 &&
      movement(previous.point, point) < 40
    ) {
      return;
    }
    const controller = new AbortController();
    locationRequest<RoadRoute>("route", query, { signal: controller.signal }).then((result) => {
      if (!controller.signal.aborted) {
        routed.current = { point, target, at: Date.now(), refresh };
        setRoute(result);
        setRouteStatus("");
      }
    }).catch(async () => {
      if (controller.signal.aborted) return;
      try {
        const fallback = await osrmBrowserFallback(point, target, controller.signal);
        if (!controller.signal.aborted) {
          routed.current = { point, target, at: Date.now(), refresh };
          setRoute(fallback);
          setRouteStatus("");
        }
      } catch {
        if (!controller.signal.aborted) {
          routed.current = { point, target, at: Date.now(), refresh };
          setRoute(directRouteFallback(point, target));
          setRouteStatus("Showing direct distance while live road routing reconnects.");
        }
      }
    });
    return () => controller.abort();
  }, [routeEnabled, canRoute, meetingLat, meetingLon, lawyerLat, lawyerLon, offline, query, refresh]);

  const publishPin = useCallback(async (point: Coordinates) => {
    if (offline || needsConsent) return;
    setBusy(true);
    setSharingStatus("");
    try {
      stopKeepalive.current?.();
      stopKeepalive.current = null;
      let sharingId = activeSharingId.current;
      if (!sharingId) {
        const created = await locationRequest<{ sharingId: string }>("position", query, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ allowRouting }),
        });
        sharingId = created.sharingId;
        activeSharingId.current = sharingId;
        stopWatch.current = () => {
          stopKeepalive.current?.();
          stopKeepalive.current = null;
          const currentId = activeSharingId.current;
          activeSharingId.current = null;
          if (currentId) {
            void locationRequest("position", new URLSearchParams({ requestId, sharingId: currentId }), {
              method: "DELETE",
              keepalive: true,
            }).catch(() => {});
          }
        };
      }
      const pushPinFix = async () => {
        if (!sharingId) return null;
        return await locationRequest<PositionView>("position", query, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            latitude: point.latitude,
            longitude: point.longitude,
            sharingId,
            observedAt: new Date().toISOString(),
            accuracyM: 25,
          }),
        });
      };
      const updated = await pushPinFix();
      if (updated) setPosition(updated);
      const timer = window.setInterval(() => {
        if (document.visibilityState !== "visible" || !navigator.onLine || !activeSharingId.current) return;
        void pushPinFix().then((pos) => { if (pos) setPosition(pos); }).catch(() => {});
      }, 25_000);
      stopKeepalive.current = () => window.clearInterval(timer);
      setSharing(true);
      setPinMode(false);
      setSharingStatus("Pinned location active for client route tracking.");
    } catch (error) {
      setSharingStatus((error as Error).message);
    } finally {
      setBusy(false);
    }
  }, [allowRouting, needsConsent, offline, query, requestId]);

  async function share(stop=false, auto=false) {
    if(stop){
      generation.current++;
      stopKeepalive.current?.();
      stopKeepalive.current=null;
      stopWatch.current?.();
      stopWatch.current=null;
      activeSharingId.current=null;
      setSharing(false);
      setPinMode(false);
      setPosition(null);
      setRoute(null);
      setSharingStatus("Location collection stopped.");
      return;
    }
    const attempt=++generation.current;
    setBusy(true);
    setSharingStatus("");
    try {
      if (navigator.geolocation) {
        try {
          const initialFix = await deviceLocation();
          if (generation.current !== attempt) return;
          const {sharingId}=await locationRequest<{sharingId:string}>("position",query,{
            method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({allowRouting}),
          });
          activeSharingId.current = sharingId;
          const revoke=()=>void locationRequest("position",new URLSearchParams({requestId,sharingId}),
            {method:"DELETE",keepalive:true}).catch(()=>{});
          if(generation.current!==attempt){activeSharingId.current=null;revoke();return}
          const initialPos = await locationRequest<PositionView>("position", query, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              latitude: initialFix.latitude,
              longitude: initialFix.longitude,
              sharingId,
              observedAt: new Date().toISOString(),
              accuracyM: initialFix.accuracyM ?? 25,
            }),
          });
          if (generation.current !== attempt) {activeSharingId.current=null;revoke();return}
          setPosition(initialPos);
          const stopGps=watchSharing(query,sharingId,setPosition,setSharingStatus,()=>{
            stopWatch.current?.();stopWatch.current=null;activeSharingId.current=null;setSharing(false);
          });
          stopWatch.current=()=>{stopGps();revoke()};
          setSharing(true);
          setPinMode(false);
          setSharingStatus("Sharing live GPS while this page is visible.");
          return;
        } catch {
          // Fall back to saved driver-console pin, server presence, or manual map pin if GPS is unavailable.
        }
      }
      if (generation.current !== attempt) return;
      const savedPin = readPresencePin() ?? initialLawyer;
      if (savedPin) {
        await publishPin(savedPin);
        return;
      }
      if (auto) {
        setPinMode(true);
        setSharingStatus("Device GPS unavailable — tap the map to place or update your pin.");
      } else {
        setPinMode(true);
        setSharingStatus("Device GPS unavailable. Tap anywhere on the map to set your lawyer pin.");
      }
    } catch (error) { if(generation.current===attempt)setSharingStatus((error as Error).message) }
    finally { if(generation.current===attempt)setBusy(false) }
  }

  useEffect(() => {
    if (viewer !== "lawyer" || !meeting || needsConsent || offline || sharing || busy || autoStarted.current) return;
    autoStarted.current = true;
    const timer = window.setTimeout(() => {
      void share(false, true);
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewer, meeting, needsConsent, offline, sharing, busy]);

  const displayedRoute = useMemo(() => {
    if (!meeting || !position?.lawyer || offline) return null;
    if (canRoute && route) return route;
    if (tracking) return directRouteFallback(position.lawyer, meeting);
    return null;
  }, [canRoute, meeting, offline, position, route, tracking]);

  const distanceSummary = displayedRoute
    ? displayedRoute.approximate
      ? `~${displayedRoute.distanceKm.toFixed(1)} km direct · ~${Math.max(1, Math.round(displayedRoute.durationSeconds / 60))} min`
      : `${displayedRoute.distanceKm.toFixed(1)} km · ${Math.max(1, Math.round(displayedRoute.durationSeconds / 60))} min`
    : null;

  return <div className="emergency-map-layout">
    {tracking && (
      <div className="emergency-tracking-bar">
        <div className="emergency-tracking-legend" aria-label="Map legend">
          <span>● Client meeting point</span><span>● WakeelNow advocate</span>
        </div>
        <div className="emergency-tracking-actions">
          <button
            type="button"
            data-no-loading
            className={`emergency-route-toggle${showRoute ? " emergency-route-toggle--active" : ""}`}
            onClick={() => {
              if (!showRoute) {
                setShowRoute(true);
                setRequested(true);
                setRefresh((n) => n + 1);
              } else {
                setShowRoute(false);
              }
            }}
          >
            {showRoute ? "Route visible" : "Show route"}
          </button>
          {meeting && position?.lawyer && showRoute && (
            <button
              type="button"
              data-no-loading
              className="emergency-route-refresh"
              onClick={() => {
                setRequested(true);
                setRouteStatus("Calculating the road route…");
                setRefresh((n) => n + 1);
              }}
            >
              Refresh route
            </button>
          )}
        </div>
      </div>
    )}
    <LocationMap
      meeting={meeting}
      lawyer={offline ? null : position?.lawyer}
      route={showRoute ? displayedRoute : null}
      tracking={tracking}
      distanceSummary={showRoute ? distanceSummary : null}
      onPick={viewer === "lawyer" && pinMode ? (point) => void publishPin(point) : undefined}
    />
    <div className="emergency-map-controls">
    {positionError && <p role="status">{positionError} <button type="button" onClick={()=>setRefresh(n=>n+1)}>Retry</button></p>}
    {viewer==="client" && needsConsent && <button type="button" onClick={()=>{
      void locationRequest("position-consent",query,{method:"POST"}).then(()=>setRefresh(n=>n+1))
        .catch((error:Error)=>setPositionError(error.message));
    }}>Confirm meeting location for live tracking</button>}
    {!position?.lawyer && !positionError && <p>Waiting for the lawyer to share a current location.</p>}
    {offline && <p role="status">Network disconnected. Location updates resume when the connection returns.</p>}
    {position?.lawyer && <p>Last location update <time dateTime={position.lawyer.observedAt}>
      {new Date(position.lawyer.observedAt).toLocaleTimeString("en-PK",{timeZone:"Asia/Karachi"})}
      </time> Pakistan time. Reported accuracy ±{position.lawyer.accuracyM} m.</p>}
    {viewer === "lawyer" && <>
      <p><label><input type="checkbox" disabled={sharing||busy} checked={allowRouting} onChange={event=>setAllowRouting(event.target.checked)}/>
        Allow sending my location to the road routing provider.</label></p>
      <button type="button" disabled={busy||sharing||offline||needsConsent} onClick={()=>void share()}>Start sharing live location</button>{" "}
      <button type="button" disabled={busy||offline||needsConsent} onClick={()=>setPinMode(v=>!v)}>
        {pinMode ? "Tap map to set pin" : "Set pin on map"}
      </button>{" "}
      <button type="button" disabled={!sharing} onClick={()=>void share(true)}>Stop sharing</button>
      {sharingStatus && <p role="status">{sharingStatus}</p>}
    </>}
    {canRoute && <button type="button" onClick={()=>{
      setRequested(true);setRouteStatus("Calculating the road route…");setRefresh(value=>value+1);
    }}>{routeEnabled?"Recalculate road route":"Calculate road route"}</button>}
    {canRoute && routeStatus && <p role="status">{routeStatus}</p>}
    {displayedRoute && (
      <div className="emergency-trip-metrics" role="status">
        <span>{displayedRoute.approximate ? "Direct distance:" : "Road distance:"} <strong>{displayedRoute.distanceKm.toFixed(1)} km</strong></span>
        <span>Estimated ETA: <strong>{Math.max(1, Math.round(displayedRoute.durationSeconds / 60))} min</strong></span>
      </div>
    )}
    {position?.lawyer && !canRoute && <p>Direct distance shown. Road routing requires routing consent from both participants.</p>}
    </div>
  </div>;
}
