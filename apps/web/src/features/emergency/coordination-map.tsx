"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { startUrgentPolling } from "./polling";
import { LocationMap } from "./location-map";
import { locationRequest, LocationRequestError, type Coordinates, type RoadRoute } from "./locations";
import { movement, watchSharing, type PositionView } from "./gps";
import { urgentConnectedEvent, urgentPositionEvent, urgentSignal } from "./events";

export function CoordinationMap({ requestId, viewer, meeting, tracking = false }: {
  requestId: string; viewer: "client" | "lawyer"; meeting: Coordinates | null; tracking?: boolean;
}) {
  const query = useMemo(() => new URLSearchParams({ requestId }), [requestId]);
  const [position, setPosition] = useState<PositionView | null>(null);
  const [route, setRoute] = useState<RoadRoute | null>(null);
  const routed = useRef<{ point: Coordinates; at: number; refresh: number } | null>(null);
  const stopWatch = useRef<(() => void) | null>(null);
  const generation = useRef(0);
  const [sharing, setSharing] = useState(false);
  const [offline, setOffline] = useState(false);
  const [positionError, setPositionError] = useState("");
  const [needsConsent, setNeedsConsent] = useState(false);
  const [routeStatus, setRouteStatus] = useState("");
  const [sharingStatus, setSharingStatus] = useState("");
  const [requested, setRequested] = useState(Boolean(tracking));
  const [refresh, setRefresh] = useState(0);
  const [allowRouting, setAllowRouting] = useState(Boolean(meeting));
  const [busy, setBusy] = useState(false);
  const autoStarted = useRef(false);
  useEffect(()=>{
    const stop=()=>{generation.current++;stopWatch.current?.();stopWatch.current=null};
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
        setPosition((old) => old?.lawyer?.expiresAt === result.lawyer?.expiresAt &&
          old?.routingAllowed === result.routingAllowed ? old : result);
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

  const canRoute = !!(meeting && position?.routingAllowed);
  const routeEnabled = tracking || requested;
  useEffect(() => {
    const point=position?.lawyer;
    if (!routeEnabled || !canRoute || !point || offline) {routed.current=null;return}
    const previous=routed.current;
    if(previous?.refresh===refresh && (Date.now()-previous.at<30_000 || movement(previous.point,point)<80))return;
    const controller = new AbortController();
    locationRequest<RoadRoute>("route", query, { signal: controller.signal }).then((result) => {
      if (!controller.signal.aborted) { routed.current={point,at:Date.now(),refresh};setRoute(result); setRouteStatus("") }
    }).catch((error: Error) => {
      if (!controller.signal.aborted) { routed.current={point,at:Date.now(),refresh};setRoute(null); setRouteStatus(error.message) }
    });
    return () => controller.abort();
  }, [routeEnabled, canRoute, position, offline, query, refresh]);

  async function share(stop=false) {
    if(stop){
      generation.current++;
      stopWatch.current?.();
      stopWatch.current=null;
      setSharing(false);
      setPosition(null);
      setRoute(null);
      setSharingStatus("Location collection stopped.");
      return;
    }
    if(!navigator.geolocation){setSharingStatus("Device location is unavailable.");return}
    const attempt=++generation.current;
    setBusy(true);
    setSharingStatus("");
    try {
      const {sharingId}=await locationRequest<{sharingId:string}>("position",query,{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({allowRouting}),
      });
      const revoke=()=>void locationRequest("position",new URLSearchParams({requestId,sharingId}),
        {method:"DELETE",keepalive:true}).catch(()=>{});
      if(generation.current!==attempt){revoke();return}
      const stopGps=watchSharing(query,sharingId,setPosition,setSharingStatus,()=>{
        stopWatch.current?.();stopWatch.current=null;setSharing(false);setPosition(null);setRoute(null);
      });
      stopWatch.current=()=>{stopGps();revoke()};
      setSharing(true);
      setSharingStatus("Waiting for the first GPS fix.");
    } catch (error) { if(generation.current===attempt)setSharingStatus((error as Error).message) }
    finally { if(generation.current===attempt)setBusy(false) }
  }

  useEffect(() => {
    if (viewer !== "lawyer" || !meeting || needsConsent || offline || sharing || busy || autoStarted.current) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    autoStarted.current = true;
    const timer = window.setTimeout(() => {
      void share(false);
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewer, meeting, needsConsent, offline, sharing, busy]);

  const displayedRoute = canRoute && position?.lawyer && !offline ? route : null;
  return <div className="emergency-map-layout">
    {tracking && <div className="emergency-tracking-legend" aria-label="Map legend">
      <span>● Meeting point</span><span>● Lawyer’s shared location</span>
    </div>}
    <LocationMap meeting={meeting} lawyer={offline ? null : position?.lawyer} route={displayedRoute} tracking={tracking}/>
    <div className="emergency-map-controls">
    {positionError && <p role="status">{positionError} <button type="button" onClick={()=>setRefresh(n=>n+1)}>Retry</button></p>}
    {viewer==="client" && needsConsent && <button type="button" onClick={()=>{
      void locationRequest("position-consent",query,{method:"POST"}).then(()=>setRefresh(n=>n+1))
        .catch((error:Error)=>setPositionError(error.message));
    }}>Confirm meeting location for live tracking</button>}
    {!position?.lawyer && !positionError && <p>Waiting for the lawyer to share a current location.</p>}
    {offline && <p role="status">Network disconnected. Location updates resume when the connection returns.</p>}
    {position?.lawyer && <p>Last GPS update <time dateTime={position.lawyer.observedAt}>
      {new Date(position.lawyer.observedAt).toLocaleTimeString("en-PK",{timeZone:"Asia/Karachi"})}
      </time> Pakistan time. Reported accuracy ±{position.lawyer.accuracyM} m.</p>}
    {viewer === "lawyer" && <>
      <p><label><input type="checkbox" disabled={sharing||busy} checked={allowRouting} onChange={event=>setAllowRouting(event.target.checked)}/>
        Allow sending my location to the road routing provider.</label></p>
      <button type="button" disabled={busy||sharing||offline||needsConsent} onClick={()=>void share()}>Start sharing live location</button>{" "}
      <button type="button" disabled={!sharing} onClick={()=>void share(true)}>Stop sharing</button>
      {sharingStatus && <p role="status">{sharingStatus}</p>}
    </>}
    {canRoute && <button type="button" onClick={()=>{
      setRequested(true);setRouteStatus("Calculating the road route…");setRefresh(value=>value+1);
    }}>{routeEnabled?"Recalculate road route":"Calculate road route"}</button>}
    {canRoute && routeStatus && <p role="status">{routeStatus}</p>}
    {displayedRoute && (
      <div className="emergency-trip-metrics" role="status">
        <span>Road distance: <strong>{displayedRoute.distanceKm.toFixed(1)} km</strong></span>
        <span>Estimated ETA: <strong>{Math.max(1, Math.round(displayedRoute.durationSeconds / 60))} min</strong></span>
      </div>
    )}
    {position?.lawyer && !canRoute && <p>Road routing requires a meeting pin and consent from both participants.</p>}
    </div>
  </div>;
}
