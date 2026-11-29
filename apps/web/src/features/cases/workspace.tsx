"use client";

import Link from "next/link";
import { Navigation } from "@/components/navigation";
import { useCallback,useEffect,useRef,useState,type FormEvent } from "react";
import { startUrgentPolling } from "@/features/emergency/polling";
import { UrgentLive } from "@/features/emergency/live";
import { caseEvent,urgentConnectedEvent } from "@/features/emergency/events";
import { CaseDisputes } from "@/features/finance/demo";
import { LegalArt } from "@/components/legal-art";
import clientStyles from "@/app/client/client-records.module.css";
import "@/features/emergency/portal.css";

type Case={id:string;summary:string;status:string;lawyer_name:string|null;client_name:string|null;
  starts_at:string|null;ends_at:string|null;booking_state:string|null;appointment_mode:string|null;booking_id:string|null;urgent_id:string|null};
type Entry={id:number;kind:string;created_at:string;read_at?:string|null;case_id?:string;body?:string;mine?:boolean};
type Document={id:string;filename:string;created_at:string;mine:boolean;byte_count:number};
type Page<T>={items:T[];nextBefore:number|null;nextOffset?:number|null};
type Detail={case:Case;activity:Page<Entry>;messages:Page<Entry>;documents:Document[]};
type View="list"|"overview"|"messages"|"documents"|"notifications";
const api="/api/case-workspace";
const timestamp=(value:string)=>new Date(value).toLocaleString("en-PK",{timeZone:"Asia/Karachi"});
const label=(value:string)=>value.replaceAll("_"," ").toLowerCase();

class CaseRequestError extends Error {
  constructor(message:string,readonly status:number){super(message)}
}

async function request<T>(path="",options?:RequestInit):Promise<T>{
  const response=await fetch(api+path,{...options,cache:"no-store"});
  if(!response.ok){
    const data=await response.json().catch(()=>null);
    const messages:Record<string,string>={
      DOCUMENT_SCAN_REJECTED:"The scanner rejected this file.", DOCUMENT_SCANNER_UNAVAILABLE:"Scanning is unavailable. Try again later.",
      PRIVATE_STORAGE_UNAVAILABLE:"Private storage is unavailable. Try again later.", DOCUMENT_CONTENT_MISMATCH:"The file content does not match its type.",
      DOCUMENT_TOO_LARGE:"Choose a file up to 20 MiB.", CASE_READ_ONLY:"This case is read-only.",
    };
    throw new CaseRequestError(messages[data?.code]??(response.status===401?"Sign in again to open this workspace."
      :response.status===403||response.status===404?"You do not have access to this resource."
      :"The case service could not complete this request. Try again."),response.status);
  }
  return response.status===204?undefined as T:await response.json() as T;
}
const json=(method:string,body?:object):RequestInit=>({
  method,headers:{"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{}),
});

export function CaseWorkspace({role,view,id}:{role:"client"|"lawyer";view:View;id?:string}){
  const base=`/${role}/cases`;
  const path=id?`/${id}`:"";
  const [data,setData]=useState<Detail|null>(null);
  const [list,setList]=useState<Page<Case>|null>(null);
  const [notices,setNotices]=useState<Page<Entry>|null>(null);
  const [older,setOlder]=useState<Entry[]>([]);
  const [before,setBefore]=useState<number|null>(null);
  const [offset,setOffset]=useState(0);
  const [filter,setFilter]=useState("ALL");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const operation=useRef<{body:string;id:string}|null>(null);
  const readThrough=useRef(0);
  const running=useRef(false);
  const recover=useCallback(async()=>{
    if(running.current)return;
    running.current=true;
    try{
      if(view==="list")setList(await request<Page<Case>>(`?offset=${offset}${filter==="ALL"?"":`&status=${filter}`}`));
      else if(view==="notifications")setNotices(await request<Page<Entry>>("/notifications"));
      else{
        const [current,activity,messages,documents]=await Promise.all([
          request<Case>(path),
          view==="overview"?request<Page<Entry>>(path+"/activity"):Promise.resolve({items:[],nextBefore:null}),
          view==="messages"?request<Page<Entry>>(path+"/messages"):Promise.resolve({items:[],nextBefore:null}),
          view==="documents"?request<Document[]>(path+"/documents"):Promise.resolve([]),
        ]);
        setData({case:current,activity,messages,documents});
        const newest=messages.items.find(entry=>!entry.mine&&!entry.read_at)?.id??0;
        if(newest>readThrough.current){
          await request(path+"/messages/read",json("PUT",{through:newest}));
          readThrough.current=newest;
          window.dispatchEvent(new Event("wakeel:notifications-updated"));
        }
      }
      setError("");
    }catch(failure){
      if(failure instanceof CaseRequestError&&[401,403,404].includes(failure.status)){
        setData(null);setList(null);setNotices(null);setOlder([]);
      }
      setError((failure as Error).message);
    }
    finally{running.current=false}
  },[filter,offset,path,view]);
  useEffect(()=>{
    const reload=()=>{if(!document.hidden)void recover()};
    reload();
    const stopPolling=startUrgentPolling(reload,{fallbackMs:12000,connectedMs:30000});
    document.addEventListener("visibilitychange",reload);
    for(const name of [caseEvent,urgentConnectedEvent,"online"])window.addEventListener(name,reload);
    return ()=>{
      stopPolling();
      document.removeEventListener("visibilitychange",reload);
      for(const name of [caseEvent,urgentConnectedEvent,"online"])window.removeEventListener(name,reload);
    };
  },[recover]);
  async function mutate(target:string,options:RequestInit){
    setBusy(true);
    try{
      await request(target,options);
      await recover();
      if(target==="/notifications/read")window.dispatchEvent(new Event("wakeel:notifications-updated"));
      return true;
    }
    catch(failure){setError((failure as Error).message);return false}
    finally{setBusy(false)}
  }
  async function send(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const body=message.trim();
    if(!body)return;
    if(operation.current?.body!==body)operation.current={body,id:crypto.randomUUID()};
    if(await mutate(path+"/messages",json("POST",{body,operationId:operation.current.id}))){
      setMessage("");operation.current=null;
    }
  }
  async function upload(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const form=event.currentTarget;
    const file=new FormData(form).get("document");
    if(!(file instanceof File)||!file.size)return;
    if(file.size>20*1024*1024){setError("Choose a file up to 20 MiB.");return}
    if(await mutate(path+"/documents",{method:"POST",body:file,
      headers:{"Content-Type":file.type,"X-Filename":encodeURIComponent(file.name)}}))form.reset();
  }
  const history=view==="notifications"?notices : view==="messages"?data?.messages : data?.activity;
  async function more(){
    const cursor=before??history?.nextBefore;
    if(!cursor)return;
    const target=view==="notifications"?"/notifications":path+(view==="messages"?"/messages":"/activity");
    setBusy(true);
    try{
      const page=await request<Page<Entry>>(`${target}?before=${cursor}`);
      setOlder(old=>[...old,...page.items]);setBefore(page.nextBefore??0);
    }catch(failure){setError((failure as Error).message)}
    finally{setBusy(false)}
  }
  const active=data?.case.status==="ACTIVE";
  const entries=[...new Map([...(history?.items??[]),...older].map(entry=>[entry.id,entry])).values()];
  const polished = !id || (data && !data.case.urgent_id);
  return <div className={data?.case.urgent_id ? "emergency-case" : polished ? clientStyles.surface : undefined} data-case-view={view}>
    <UrgentLive refreshRoute={false}/>
    {error&&<p role="alert">{error} <button type="button" onClick={()=>void recover()}>Retry</button></p>}
    {!error&&!data&&!notices&&!list&&<p role="status">Loading case workspace…</p>}
    {view==="list"&&list&&<>
      <label>Case status <select value={filter} onChange={event=>{
        setFilter(event.target.value);setOffset(0);
      }}>
        <option value="ALL">My cases</option><option value="ACTIVE">Active</option>
        <option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option>
      </select></label>
      {list.items.filter(entry=>filter==="ALL"||entry.status===filter).length===0&&<p>No cases match this view.</p>}
      <ul>{list.items.filter(entry=>filter==="ALL"||entry.status===filter).map(entry=><li key={entry.id}>
        <Link href={`${base}/${entry.id}`}>{entry.summary.slice(0,120)}</Link> · {label(entry.status)}
        {entry.starts_at&&entry.booking_state==="ACTIVE"&&<> · Appointment {timestamp(entry.starts_at)} Pakistan time</>}
      </li>)}</ul>
      {offset>0&&<button type="button" onClick={()=>setOffset(offset-30)}>Previous cases</button>}
      {list.nextOffset!=null&&<button type="button" onClick={()=>setOffset(list.nextOffset!)}>Next cases</button>}
    </>}
    {data&&id&&<>
      <Navigation label="Case pages" links={[
        { href: base, label: "Case list" },
        { href: `${base}/${id}`, label: "Overview" },
        { href: `${base}/${id}/messages`, label: "Messages" },
        { href: `${base}/${id}/documents`, label: "Documents" },
      ]} />
      <p className={data.case.urgent_id ? "emergency-inset" : undefined}>{data.case.urgent_id && <><span className="emergency-tag">Emergency case</span>{" "}</>}Case status: {label(data.case.status)}</p>
      {view==="overview"&&<section className={clientStyles.caseSection}>
        <h2>Legal issue summary</h2><p className={data.case.urgent_id ? "emergency-inset" : undefined}>{data.case.summary}</p>
        <p>{role==="client"?"Assigned lawyer":"Client"}: {role==="client"?data.case.lawyer_name??"Selected lawyer":data.case.client_name??"Requesting client"}</p>
        {data.case.starts_at&&data.case.ends_at&&<>
          <h2>Appointment</h2><p>{label(data.case.appointment_mode??"Appointment")} · {data.case.booking_state==="ACTIVE"?"Booked":label(data.case.booking_state??"Unavailable")}</p>
          <p>{timestamp(data.case.starts_at)} to {timestamp(data.case.ends_at)} Pakistan time</p>
          {data.case.booking_id&&<Link href={`${role==="lawyer"?"/lawyer/requests":"/client/non-emergency/requests"}/${data.case.booking_id}`}>Open booking and appointment actions</Link>}
        </>}
        {active&&role==="lawyer"&&<button disabled={busy} type="button"
          onClick={()=>void mutate(path+"/complete",json("POST"))}>Complete case</button>}
      </section>}
      {view==="messages"&&active&&<form className={clientStyles.messageComposer} onSubmit={send}>
        <label>Message <textarea required maxLength={4000} value={message} onChange={event=>setMessage(event.target.value)}/></label>
        <button disabled={busy} type="submit">Send message</button>
      </form>}
      {view==="documents"&&<>
        {active&&<form onSubmit={upload}><label>Case document <input type="file" name="document" required accept="application/pdf,image/jpeg,image/png"/></label>
          <button disabled={busy} type="submit">Upload and scan</button></form>}
        {!data.documents.length&&<p>No case documents.</p>}
        <ul>{data.documents.map(doc=><li key={doc.id}>
          {data.case.status==="CANCELLED"?doc.filename:<a href={api+path+"/documents/"+doc.id}>{doc.filename}</a>}
          {" · "}{timestamp(doc.created_at)} · {doc.byte_count} bytes{" "}
          {active&&doc.mine&&<button disabled={busy} type="button"
            onClick={()=>void mutate(path+"/documents/"+doc.id,{method:"DELETE"})}>Remove</button>}
        </li>)}</ul>
      </>}
    </>}
    {history&&<div className={view==="overview" ? clientStyles.caseTimeline : view==="messages" ? clientStyles.conversation : undefined}>
      {view==="overview"&&<h2>Activity timeline</h2>}
      {!entries.length&&(view==="messages" ? <div className={clientStyles.conversationEmpty}>
        <LegalArt motif="messages" size={76} />
        <div>
          <h2>No messages yet</h2>
          <p>{active ? "Use the message field to start the conversation." : "Messages can only be sent while a case is active."}</p>
        </div>
      </div> : <p>{view==="notifications"?"No notifications yet.":"No activity yet."}</p>)}
      {view==="notifications"&&notices?.items.some(entry=>!entry.read_at)&&<button type="button" disabled={busy}
        onClick={()=>void mutate("/notifications/read",json("PUT",{through:notices.items[0].id}))}>Mark notifications read</button>}
      {!!entries.length&&<ol>{entries.map(entry=><li key={entry.id} data-own-message={entry.mine}>
        {polished || view==="overview" || view==="messages" ? <div className={clientStyles.event}>
          <strong>{view === "notifications" && entry.case_id ? <Link href={`${base}/${entry.case_id}`}>{label(entry.kind)}</Link>
            : entry.body ? entry.mine ? "You" : "Other participant" : label(entry.kind)}</strong>
          <time dateTime={entry.created_at}>{timestamp(entry.created_at)}</time>
          {entry.body && <p>{entry.body}</p>}
          {view !== "overview" && <span className={clientStyles.readState} data-unread={!entry.read_at}>{entry.read_at ? "Read" : "Unread"}</span>}
        </div> : <>
        {view==="notifications"&&entry.case_id?<Link href={`${base}/${entry.case_id}`}>{label(entry.kind)}</Link>
          :entry.body?<>{entry.mine?"You":"Other participant"}: {entry.body}</>:label(entry.kind)}
        {" · "}{timestamp(entry.created_at)}
        {view!=="overview"&&(!entry.read_at?" · Unread":" · Read")}
        </>}
      </li>)}</ol>}
      {!!(before??history.nextBefore)&&<button disabled={busy} type="button" onClick={()=>void more()}>Load older entries</button>}
    </div>}
    {data&&id&&view==="overview"&&<div className={clientStyles.caseSection}>
      {role==="client"&&<Link className={clientStyles.caseFeedback} href={`${base}/${id}/feedback`}>Case feedback →</Link>}
      <CaseDisputes id={id}/>
    </div>}
  </div>;
}
