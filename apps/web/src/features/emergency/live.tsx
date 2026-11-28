"use client";

import { startUrgentPolling, publishUrgentConnection } from "./polling";

import { useEffect,useRef,useState } from "react";
import { useRouter } from "next/navigation";
import { urgentSignal,urgentRefreshEvent,urgentPositionEvent,urgentCallEvent,urgentConnectedEvent,caseEvent,type UrgentSignal } from "./events";

export function UrgentLive({heartbeat=false,request,expiresAt,refreshRoute=true}:{
  heartbeat?:boolean;request?:UrgentSignal;expiresAt?:string;refreshRoute?:boolean;
}){
  const router=useRouter();
  const current=useRef(request);
  const [connected,setConnected]=useState(false);
  const [presence,setPresence]=useState<"idle"|"ok"|"unavailable">("idle");
  useEffect(()=>{current.current=request},[request]);
  useEffect(()=>{
    if(!expiresAt)return;
    const deadline=Date.parse(expiresAt);
    if(!Number.isFinite(deadline))return;
    const timer=window.setTimeout(()=>{
      if(refreshRoute&&document.visibilityState==="visible")router.refresh();
    },Math.max(0,deadline-Date.now())+250);
    return ()=>window.clearTimeout(timer);
  },[expiresAt,refreshRoute,router]);
  useEffect(()=>{
    const versions=new Map<string,number>();
    let scheduled:number|undefined;
    let reconnect:number|undefined;
    let channel:EventSource|undefined;
    let retryDelay=2500;
    const refresh=()=>{
      if(!refreshRoute||!navigator.onLine||document.visibilityState!=="visible"||scheduled!==undefined)return;
      scheduled=window.setTimeout(()=>{scheduled=undefined;router.refresh()},100);
    };
    const receive=(event:MessageEvent<string>)=>{
      let signal;
      try { signal=urgentSignal(JSON.parse(event.data)) } catch { return }
      if(!signal)return;
      window.dispatchEvent(new CustomEvent(urgentRefreshEvent,{detail:signal}));
      const {requestId,version}=signal;
      const rendered=current.current;
      if(rendered&&(requestId!==rendered.requestId||version<=rendered.version))return;
      if(version<=(versions.get(requestId)??0))return;
      versions.delete(requestId);
      versions.set(requestId,version);
      if(versions.size>128){
        const oldest=versions.keys().next();
        if(!oldest.done)versions.delete(oldest.value);
      }
      refresh();
    };
    const connect=()=>{
      if(channel||!navigator.onLine)return;
      const stream=new EventSource("/api/urgent-events");
      channel=stream;
      stream.addEventListener("ready",()=>{
        retryDelay=2500;
        setConnected(true);
        publishUrgentConnection(true);
        window.dispatchEvent(new Event(urgentConnectedEvent));
        refresh();
      });
      stream.addEventListener("position",(event:MessageEvent<string>)=>{
        try {
          const signal=urgentSignal(JSON.parse(event.data));
          if(signal)window.dispatchEvent(new CustomEvent(urgentPositionEvent,{detail:signal}));
        } catch { /* Ignore malformed invalidations. */ }
      });
      stream.addEventListener("case",()=>window.dispatchEvent(new Event(caseEvent)));
      stream.addEventListener("call",(event:MessageEvent<string>)=>{
        try {
          const signal=urgentSignal(JSON.parse(event.data));
          if(signal){
            window.dispatchEvent(new CustomEvent(urgentCallEvent,{detail:signal}));
            if(!current.current)refresh();
          }
        } catch { /* Ignore malformed invalidations. */ }
      });
      stream.addEventListener("refresh",receive);
      stream.onerror=()=>{
        stream.close();
        if(channel!==stream)return;
        publishUrgentConnection(false);
        channel=undefined;
        setConnected(false);
        reconnect=window.setTimeout(connect,retryDelay);
        retryDelay=Math.min(retryDelay*2,30000);
      };
    };
    const online=()=>{
      window.clearTimeout(reconnect);
      retryDelay=2500;
      connect();
      refresh();
    };
    const disconnect=()=>{
      const stream=channel;
      channel=undefined;
      stream?.close();
      publishUrgentConnection(false);
      window.clearTimeout(reconnect);
    };
    const offline=()=>{disconnect();setConnected(false)};
    connect();
    const stopPolling=startUrgentPolling(refresh,{fallbackMs:12000,connectedMs:30000});
    window.addEventListener("online",online);
    window.addEventListener("offline",offline);
    document.addEventListener("visibilitychange",refresh);
    return ()=>{
      disconnect();
      window.clearTimeout(scheduled);
      stopPolling();
      window.removeEventListener("online",online);
      window.removeEventListener("offline",offline);
      document.removeEventListener("visibilitychange",refresh);
    };
  },[refreshRoute,router]);
  useEffect(()=>{
    if(!heartbeat)return;
    let active=true;
    const beat=async()=>{
      if(document.visibilityState!=="visible")return;
      try{
        const response=await fetch("/api/urgent-heartbeat",{method:"POST",cache:"no-store"});
        if(active)setPresence(response.ok?"ok":"unavailable");
      }catch{if(active)setPresence("unavailable")}
    };
    void beat();
    const timer=window.setInterval(()=>void beat(),25000);
    return ()=>{active=false;window.clearInterval(timer)};
  },[heartbeat]);
  return <p className="emergency-live" role="status">{connected?"Private updates connected.":"Status refresh is active when this page is visible."}
    {heartbeat&&presence==="ok"?" Presence heartbeat sent.":heartbeat&&presence==="unavailable"?" Presence could not be refreshed.":""}</p>;
}
