import { locationRequest, LocationRequestError, type Coordinates, type Position } from "./locations";

export type PositionView = { lawyer: Position | null; routingAllowed: boolean };

export function movement(a: Coordinates, b: Coordinates) {
  return 111_195 * Math.hypot(a.latitude-b.latitude,
    (a.longitude-b.longitude)*Math.cos((a.latitude+b.latitude)*Math.PI/360));
}

export function watchSharing(query: URLSearchParams, sharingId: string,
  update: (position: PositionView) => void, status: (message: string) => void, ended: () => void) {
  let stopped = false;
  let pending = false;
  let last: { point: Coordinates; timestamp: number } | undefined;
  const options={enableHighAccuracy:false,maximumAge:5000,timeout:20000};
  const onFix: PositionCallback = async ({coords, timestamp}) => {
    if (stopped || pending || document.hidden || !navigator.onLine) return;
    const point={latitude:coords.latitude,longitude:coords.longitude};
    if (Date.now()-timestamp>30_000 || coords.accuracy>1000) {
      status("Waiting for an accurate, fresh GPS fix.");
      return;
    }
    if (last && (timestamp-last.timestamp<8000 ||
        (movement(last.point,point)<10 && timestamp-last.timestamp<30_000))) return;
    pending=true;
    try {
      const result=await locationRequest<PositionView>("position",query,{
        method:"PUT",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...point,sharingId,observedAt:new Date(timestamp).toISOString(),accuracyM:coords.accuracy}),
      });
      if (!stopped) { last={point,timestamp}; update(result); status("Sharing while this page is visible and GPS is available.") }
    } catch (error) {
      if(stopped)return;
      status((error as Error).message);
      if(error instanceof LocationRequestError && [401,403,404,409].includes(error.status))ended();
    } finally { pending=false }
  };
  const onError: PositionErrorCallback = error=>{
    if(stopped)return;
    status(error.code===1?"Location permission was denied.":"GPS unavailable. Waiting for a new fix.");
    if(error.code===1)ended();
  };
  const watch=navigator.geolocation.watchPosition(onFix,onError,options);
  const refresh=()=>{
    if (!stopped && !pending && !document.hidden && navigator.onLine &&
        (!last || Date.now()-last.timestamp>=30_000)) {
      navigator.geolocation.getCurrentPosition(onFix,onError,options);
    }
  };
  const timer=window.setInterval(refresh,30_000);
  window.addEventListener("online",refresh);
  document.addEventListener("visibilitychange",refresh);
  return ()=>{
    stopped=true;
    navigator.geolocation.clearWatch(watch);
    window.clearInterval(timer);
    window.removeEventListener("online",refresh);
    document.removeEventListener("visibilitychange",refresh);
  };
}
