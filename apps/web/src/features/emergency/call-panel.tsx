"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { urgentCallEvent, urgentConnectedEvent, urgentSignal } from "./events";

type Mode = "voice" | "video";
type Call = {id:string; mode:Mode; state:string; incoming:boolean; participant:string; version:number};
type Signal = {cursor:number; kind:"offer"|"answer"|"ice"; payload:string};
const mediaStates = new Set(["connecting","connected","reconnecting"]);
const ended = new Set(["ended","failed","missed","rejected"]);

const iceServers: RTCIceServer[] = (process.env.NEXT_PUBLIC_WEBRTC_STUN_URLS ?? "")
  .split(",").map(url=>url.trim()).filter(url=>/^stuns?:/.test(url)).map(urls=>({urls}));

class CallApiError extends Error {
  constructor(message:string,readonly status:number,readonly code?:string){super(message)}
}

async function callApi<T>(base:string,path="",method="GET",body?:object,keepalive=false):Promise<T>{
  const response=await fetch(base+path,{
    method,keepalive,cache:"no-store",signal:AbortSignal.timeout(9000),
    ...(body ? {headers:{"Content-Type":"application/json"},body:JSON.stringify(body)} : {}),
  });
  if(!response.ok){
    const result=await response.json().catch(()=>null);
    throw new CallApiError(result?.code==="CALL_ALREADY_ACTIVE"?"A call is already open for this request."
      :result?.code==="CALL_ENGAGEMENT_UNAVAILABLE"?"Calling is unavailable because this request is no longer active."
      :result?.code==="CALL_RATE_LIMIT"?"Too many calls. Wait a minute and try again."
      :response.status===401||response.status===403?"Call access ended. Check your session."
      :"Call service unavailable or the call state changed.", response.status,result?.code);
  }
  return response.status===204 ? undefined as T : await response.json() as T;
}

function mediaError(error:unknown){
  const name=(error as Error).name;
  if(name==="NotAllowedError")return "Microphone or camera permission was denied.";
  if(name==="NotFoundError"||name==="NotReadableError")return "A required microphone or camera is unavailable.";
  if(name==="OperationError"||name==="InvalidStateError")return "Media negotiation failed. End the call and try again.";
  return (error as Error).message;
}

export function CallPanel({requestId,mode}:{requestId:string;mode:Mode}){
  const base=`/api/emergency-calls/${requestId}`;
  const [call,setCall]=useState<Call|null>(null);
  const [local,setLocal]=useState<MediaStream|null>(null);
  const [remote,setRemote]=useState<MediaStream|null>(null);
  const [relay,setRelay]=useState<RTCIceServer[]>([]);
  const [link,setLink]=useState("idle");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [inactiveRequest,setInactiveRequest]=useState<string|null>(null);
  const [muted,setMuted]=useState(false);
  const [camera,setCamera]=useState(true);
  const current=useRef<Call|null>(null);
  const devices=useRef<MediaStream|null>(null);
  const connection=useRef<RTCPeerConnection|null>(null);
  const mounted=useRef(false);
  const localView=useRef<HTMLVideoElement>(null);
  const remoteView=useRef<HTMLVideoElement>(null);
  const audioView=useRef<HTMLAudioElement>(null);

  const release=useCallback(()=>{
    const peer=connection.current;
    connection.current=null;
    peer?.close();
    devices.current?.getTracks().forEach(track=>track.stop());
    devices.current=null;
  },[]);
  const apply=useCallback((next:Call|null)=>{
    const old=current.current;
    if(!next&&old)return;
    if(next && old?.id===next.id && old.version>next.version)return;
    current.current=next;
    setCall(next);
    if(!next || ended.has(next.state)){
      release();setLocal(null);setRemote(null);setLink("idle");
    }
  },[release]);
  useEffect(()=>{
    mounted.current=true;
    let alive=true, pending=false, queued=false, unavailable=false;
    let recheck:number|undefined;
    const disconnect=()=>{release();setLocal(null);setRemote(null);setLink("disconnected")};
    async function refresh(){
      if(!alive||unavailable)return;
      if(pending){queued=true;return}
      pending=true;
      try{
        const next=await callApi<Call|null>(base);
        if(alive){
          if(recheck!==undefined){
            window.clearTimeout(recheck);recheck=undefined;setError("");
            if(connection.current?.connectionState==="connected")setLink("connected");
          }
          apply(next);
        }
      }catch(failure){
        if(!alive)return;
        if(failure instanceof CallApiError&&failure.code==="CALL_ENGAGEMENT_UNAVAILABLE"){
          unavailable=true;
          apply(null);
          setInactiveRequest(requestId);
          setError(failure.message);
          return;
        }
        setError(mediaError(failure));
        if(failure instanceof CallApiError&&[401,403,404,409].includes(failure.status))disconnect();
        else if(connection.current&&recheck===undefined){
          setLink("reconnecting");
          recheck=window.setTimeout(disconnect,15000);
        }
      }
      finally{pending=false;if(queued){queued=false;void refresh()}}
    }
    const receive=(event:Event)=>{
      if(urgentSignal((event as CustomEvent<unknown>).detail)?.requestId===requestId)void refresh();
    };
    const recover=()=>void refresh();
    const leave=()=>{
      if(devices.current && current.current && !ended.has(current.current.state)){
        void callApi(base,"/end","POST",{callId:current.current.id},true).catch(()=>{});
      }
      release();
    };
    const timer=window.setInterval(recover,2500);
    window.addEventListener(urgentCallEvent,receive);
    window.addEventListener(urgentConnectedEvent,recover);
    window.addEventListener("online",recover);
    window.addEventListener("pagehide",leave);
    void refresh();
    return ()=>{
      mounted.current=false;alive=false;window.clearInterval(timer);window.clearTimeout(recheck);leave();
      window.removeEventListener(urgentCallEvent,receive);
      window.removeEventListener(urgentConnectedEvent,recover);
      window.removeEventListener("online",recover);
      window.removeEventListener("pagehide",leave);
    };
  },[base,requestId,apply,release]);

  const sessionId=call && mediaStates.has(call.state) ? call.id : null;
  const incoming=call?.incoming;
  useEffect(()=>{
    if(!sessionId||!local)return;
    const peer=new RTCPeerConnection({iceServers:[...iceServers,...relay]});
    connection.current=peer;
    let alive=true,cursor=0,pending=false,restarted=false;
    let recovery:number|undefined;
    const buffered:RTCIceCandidateInit[]=[];
    let outgoing=Promise.resolve();
    const send=(kind:Signal["kind"],payload:string)=>{
      const messageId=crypto.randomUUID();
      outgoing=outgoing.then(async()=>{
        if(alive)await callApi(base,"/signals","PUT",{callId:sessionId,messageId,kind,payload});
      });
      return outgoing;
    };
    const report=(state:string)=>void callApi(base,"/link","PUT",{callId:sessionId,state}).catch(()=>{});
    const fail=(failure:unknown)=>{
      if(!alive)return;
      setError(mediaError(failure));setLink("failed");report("failed");release();setLocal(null);setRemote(null);
    };
    const offer=async(restart=false)=>{
      const sdp=await peer.createOffer({iceRestart:restart});
      await peer.setLocalDescription(sdp);
      await send("offer",sdp.sdp ?? "");
    };
    peer.onicecandidate=({candidate})=>{
      if(candidate?.candidate)void send("ice",JSON.stringify(candidate.toJSON())).catch(fail);
    };
    const received=new MediaStream();
    peer.ontrack=({track})=>{
      received.addTrack(track);
      setRemote(received);
    };
    peer.onconnectionstatechange=()=>{
      if(!alive||connection.current!==peer)return;
      const state=peer.connectionState;
      if(state==="connected"){
        window.clearTimeout(recovery);recovery=undefined;restarted=false;setLink("connected");report("connected");
      }else if(state==="disconnected"||state==="failed"){
        setLink("reconnecting");report("reconnecting");
        if(!incoming&&!restarted&&peer.signalingState==="stable"){
          restarted=true;void offer(true).catch(fail);
        }
        if(recovery===undefined)recovery=window.setTimeout(()=>fail(Error("The peer connection could not recover.")),35000);
      }
    };
    local.getTracks().forEach(track=>peer.addTrack(track,local));
    const refresh=async()=>{
      if(!alive||pending)return;
      pending=true;
      try{
        const signals=await callApi<Signal[]>(base,`/signals?callId=${sessionId}&after=${cursor}`);
        for(const message of signals){
          if(!alive)return;
          if(message.kind==="ice"){
            const candidate=JSON.parse(message.payload) as RTCIceCandidateInit;
            if(peer.remoteDescription){
              await peer.addIceCandidate(candidate).catch(error=>{if(error.name!=="OperationError")throw error});
            }else buffered.push(candidate);
          }else{
            await peer.setRemoteDescription(new RTCSessionDescription({type:message.kind,sdp:message.payload}));
            for(const candidate of buffered.splice(0))await peer.addIceCandidate(candidate);
            if(message.kind==="offer"){
              const answer=await peer.createAnswer();
              await peer.setLocalDescription(answer);
              await send("answer",answer.sdp ?? "");
            }
          }
          cursor=message.cursor;
        }
      }catch(failure){if(alive)setError(mediaError(failure))}
      finally{pending=false}
    };
    const receivedSignal=(event:Event)=>{
      if(urgentSignal((event as CustomEvent<unknown>).detail)?.requestId===requestId)void refresh();
    };
    const recover=()=>void refresh();
    window.addEventListener(urgentCallEvent,receivedSignal);
    window.addEventListener(urgentConnectedEvent,recover);
    const timer=window.setInterval(recover,1300);
    if(!incoming)void offer().catch(fail);
    void refresh();
    return ()=>{
      alive=false;window.clearInterval(timer);window.clearTimeout(recovery);peer.close();
      window.removeEventListener(urgentCallEvent,receivedSignal);
      window.removeEventListener(urgentConnectedEvent,recover);
      if(connection.current===peer)connection.current=null;
    };
  },[base,incoming,local,requestId,sessionId,release,relay]);

  useEffect(()=>{
    if(localView.current)localView.current.srcObject=local;
    if(remoteView.current)remoteView.current.srcObject=remote;
    if(audioView.current)audioView.current.srcObject=remote;
  },[local,remote]);

  async function operate(action:"session"|"accept"|"reject"|"end"){
    setBusy(true);setError("");
    try{
      if(action==="session"||action==="accept"){
        if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection)throw Error("Calls require a supported browser and HTTPS or localhost.");
        const servers=await callApi<RTCIceServer[]>(base,"/relay");
        const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:mode==="video"});
        if(!mounted.current){stream.getTracks().forEach(track=>track.stop());return}
        setRelay(servers);
        devices.current=stream;setLocal(stream);setMuted(false);setCamera(true);setLink("connecting");
      }
      if(action==="end"){release();setLocal(null);setRemote(null);setLink("idle")}
      const payload=action==="session"?{mode,attemptId:crypto.randomUUID()}:{callId:current.current?.id};
      const result=await callApi<Call>(base,`/${action}`,"POST",payload);
      if(mounted.current)apply(result);
      else if(action==="session"||action==="accept"){
        await callApi(base,"/end","POST",{callId:result.id},true).catch(()=>{});
      }
    }catch(failure){
      if(action==="session"||action==="accept"){release();setLocal(null);setRemote(null);setLink("idle")}
      setError(mediaError(failure));
    }finally{setBusy(false)}
  }
  async function switchCamera(){
    const old=local?.getVideoTracks()[0];
    if(!old||!local)return;
    let replacement:MediaStreamTrack|undefined;
    try{
      const cameras=(await navigator.mediaDevices.enumerateDevices()).filter(device=>device.kind==="videoinput");
      if(cameras.length<2)throw Error("A second camera is unavailable.");
      const index=cameras.findIndex(device=>device.deviceId===old.getSettings().deviceId);
      replacement=(await navigator.mediaDevices.getUserMedia({
        video:{deviceId:{exact:cameras[(index+1)%cameras.length].deviceId}},audio:false,
      })).getVideoTracks()[0];
      if(devices.current!==local){replacement.stop();return}
      replacement.enabled=camera;
      const sender=connection.current?.getSenders().find(item=>item.track===old);
      if(sender)await sender.replaceTrack(replacement);
      if(devices.current!==local){replacement.stop();return}
      local.removeTrack(old);local.addTrack(replacement);old.stop();
      if(localView.current)localView.current.srcObject=local;
    }catch(failure){replacement?.stop();setError(mediaError(failure))}
  }
  const ringing=call?.state==="ringing";
  const active=!!call&&mediaStates.has(call.state);
  const idle=!call||ended.has(call.state);
  return <section aria-label="Emergency call">
    <h2>{mode==="video"?"Video call":"Voice call"}</h2>
    {call&&<p>{call.participant} · Emergency request</p>}
    {ringing&&<p role="status">{call.incoming?"Incoming call · Ringing":"Calling · Ringing"}</p>}
    {active&&<p role="status">{!local?"Media disconnected. End this session to start another call."
      :link==="connected"?"Media connected":link==="reconnecting"?"Reconnecting media":"Connecting media"}</p>}
    {call&&ended.has(call.state)&&<p role="status">Call {call.state}.</p>}
    {error&&<p role="alert">{error}</p>}
    {idle&&<button type="button" disabled={busy||inactiveRequest===requestId} onClick={()=>void operate("session")}>
      {mode==="video"?"Start video call":"Start voice call"}</button>}
    {ringing&&call.incoming&&<>
      <button type="button" disabled={busy} onClick={()=>void operate("accept")}>Accept call</button>{" "}
      <button type="button" disabled={busy} onClick={()=>void operate("reject")}>Reject call</button>
    </>}
    {(active||ringing&&!call?.incoming)&&<button type="button" disabled={busy} onClick={()=>void operate("end")}>End call</button>}
    {local&&<>
      <button type="button" onClick={()=>{
        local.getAudioTracks().forEach(track=>{track.enabled=muted});setMuted(!muted);
      }}>{muted?"Unmute microphone":"Mute microphone"}</button>
      {mode==="video"&&<>
        <video ref={localView} autoPlay muted playsInline aria-label="Local camera preview" style={{maxWidth:"100%"}}/>
        <button type="button" onClick={()=>{
          local.getVideoTracks().forEach(track=>{track.enabled=!camera});setCamera(!camera);
        }}>{camera?"Turn camera off":"Turn camera on"}</button>
        <button type="button" onClick={()=>void switchCamera()}>Switch camera</button>
      </>}
    </>}
    {mode==="video" ? <video ref={remoteView} autoPlay playsInline controls hidden={!remote} aria-label="Remote video and audio" style={{maxWidth:"100%"}}/>
      : <audio ref={audioView} autoPlay controls hidden={!remote} aria-label="Remote audio"/>}
  </section>;
}
