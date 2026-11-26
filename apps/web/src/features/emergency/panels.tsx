import { randomUUID } from "node:crypto";
import Link from "next/link";
import { CaseLink } from "@/features/cases/case-link";
import { AuthForm } from "@/components/auth-form";
import { fee,localTime } from "@/lib/catalog/api";
import { sendRequest,setAvailability,updateRequest } from "./actions";
import { categoryLabel,modeLabel,urgentRoot,type Intake,type Presence,type Quote,type Summary,type UrgentRequest } from "./api";
import { categories,urgentModes } from "./constants";
import { UrgentLive } from "./live";
import { CallPanel } from "./call-panel";
import { CoordinationMap } from "./coordination-map";
import { CancelUrgentDialog } from "./cancel-dialog";
import { EmergencyHeading } from "./portal";

export function Safety(){
  return <p><strong>If someone is in immediate danger, contact local police or rescue services now.</strong> WakeelNow coordinates legal assistance and does not dispatch emergency responders.</p>;
}

export function QuoteDetails({quote}:{quote:Quote}){
  return <><h3>{quote.displayName}</h3><p>{quote.serviceName}</p><p>{quote.scope}</p>
    <p><strong className="emergency-fee">{fee(quote.amountMinor)}</strong>Published fee · {quote.durationMinutes} minutes</p></>;
}

export function ConfirmUrgent({intake,quote}:{intake:Intake;quote:Quote}){
  return <AuthForm action={sendRequest} label="Send request to this lawyer">
    {Object.entries({intakeId:intake.id,version:intake.version,lawyerId:quote.lawyerId,serviceId:quote.serviceId,
      feeVersionId:quote.feeVersionId,key:randomUUID()}).map(([name,value])=><input key={name} type="hidden" name={name} value={value}/>)}
    <p><label><input name="agreed" value="yes" type="checkbox" required/> I reviewed the fee and want to contact this lawyer.</label></p>
  </AuthForm>;
}

export function UrgentList({items,lawyer=false}:{items:Summary[];lawyer?:boolean}){
  if(!items.length)return <p>{lawyer?"No urgent requests assigned to you.":"No urgent requests yet."}</p>;
  return <ul className="emergency-roster">{items.map(item=><li className="emergency-inset" key={item.id}>
    <Link href={`${lawyer?"/lawyer/urgent":`${urgentRoot}/requests`}/${item.id}`}>{categoryLabel(item.category)}</Link>
    {" · "}{item.city}{" · "}{item.state.replaceAll("_"," ").toLowerCase()}
  </li>)}</ul>;
}

export function PresencePanel({presence}:{presence:Presence}){
  return <>
    <h2>Urgent availability</h2>
    <p>{presence.fresh?"Heartbeat is fresh. Matching still depends on eligibility and capacity.":"This account is not currently discoverable through a fresh heartbeat."}</p>
    <AuthForm action={setAvailability} label="Save urgent availability">
      <p><label><input name="accepting" type="checkbox" value="yes" defaultChecked={presence.accepting}/> Accept urgent requests while this page is visible</label></p>
      <fieldset><legend>Supported categories</legend>{categories.map(([value,label])=><p key={value}><label>
        <input type="checkbox" name="categories" value={value} defaultChecked={presence.categories.includes(value)}/> {label}
      </label></p>)}</fieldset>
      <fieldset><legend>Supported modes</legend>{urgentModes.map(([value,label])=><p key={value}><label>
        <input type="checkbox" name="modes" value={value} defaultChecked={presence.modes.includes(value)}/> {label}
      </label></p>)}</fieldset>
    </AuthForm>
    <UrgentLive heartbeat={presence.accepting}/>
  </>;
}

function Action({row,label,operation,step}:{row:UrgentRequest;label:string;operation:string;step?:string}){
  return <AuthForm action={updateRequest} label={label}>
    <input type="hidden" name="id" value={row.id}/><input type="hidden" name="version" value={row.version}/>
    <input type="hidden" name="operation" value={operation}/>
    {step&&<input type="hidden" name="step" value={step}/>}
  </AuthForm>;
}

export function Coordination({row}:{row:UrgentRequest}){
  return <>
    <h2>On-site coordination</h2>
    <p>{row.progress?`Reported status: ${row.progress.replaceAll("_"," ").toLowerCase()}`:"The selected lawyer has not started on-site coordination."}</p>
    {row.meeting?<p>Meeting address: {row.meeting.address}
      {row.meeting.latitude!==null&&row.meeting.longitude!==null&&<><br/>Meeting coordinates: {row.meeting.latitude}, {row.meeting.longitude}</>}
    </p>:<p>Meeting details are unavailable to this view or location sharing ended.</p>}
    {row.meeting&&<CoordinationMap requestId={row.id} viewer={row.viewer}
      meeting={row.meeting.latitude!==null&&row.meeting.longitude!==null
        ?{latitude:row.meeting.latitude,longitude:row.meeting.longitude}:null}/>}
  </>;
}

const next:Record<string,string>={PREPARING:"EN_ROUTE",EN_ROUTE:"ARRIVED",ARRIVED:"IN_SESSION",IN_SESSION:"COMPLETED"};

export function RequestPanel({row}:{row:UrgentRequest}){
  const client=row.viewer==="client", pending=row.state==="PENDING_ACCEPTANCE",active=row.state==="ACTIVE";
  const step=row.mode==="ON_SITE"?next[row.progress??""]:"COMPLETED";
  const title = active ? client ? "Your request has been accepted" : "Request accepted"
    : pending ? client ? "Waiting for lawyer’s response" : "Legal assistance requested" : "Urgent request details";
  return <div className={pending ? "emergency-pending" : undefined}>
    <EmergencyHeading title={title} description={`${categoryLabel(row.category)} · ${modeLabel(row.mode)} · ${row.city}${row.district ? ` · ${row.district}` : ""}`}
      tone={active ? client ? "active" : "lawyer" : pending ? "pending" : undefined}/>
    <div className={active ? "emergency-columns" : "emergency-stack"}>
    <div className="emergency-stack">
    <section className="emergency-card">
      <div className="emergency-status"><strong>{row.state.replaceAll("_"," ")}</strong>
        {pending&&<p>Response deadline: {localTime(row.expiresAt)} Pakistan time.</p>}
      </div>
    {(pending||active)&&<UrgentLive heartbeat={!client&&pending}
      request={{requestId:row.id,version:row.version}} expiresAt={pending?row.expiresAt:undefined}/>}
    {row.situation&&<p className="emergency-inset">{row.situation}</p>}
    <div className="emergency-actions">
    {pending&&!client&&<>
      <Action row={row} label="Accept urgent request" operation="accept"/>
      <Action row={row} label="Decline urgent request" operation="decline"/>
    </>}
    {(active||(pending&&client))&&<CancelUrgentDialog key={row.version}><Action row={row} label="Confirm cancellation" operation="cancel"/></CancelUrgentDialog>}
    {row.mode==="ON_SITE"&&client&&row.meeting&&<Action row={row} label="Stop sharing meeting location" operation="location-consent"/>}
    {!client&&active&&step&&<Action row={row} label={step==="COMPLETED"?"Mark assistance completed":`Report ${step.replaceAll("_"," ").toLowerCase()}`} operation="progress" step={step}/>}
    {client&&["DECLINED","EXPIRED","CANCELLED"].includes(row.state)&&
      <p><Link href={`${urgentRoot}/available-lawyers?id=${row.intakeId}`}>Choose another lawyer</Link></p>}
    {client&&row.mode==="ON_SITE"&&active&&<Link className="emergency-action"
      href={`${urgentRoot}/requests/${row.id}/tracking`}>Track your lawyer live →</Link>}
    </div>
    </section>
    {row.mode==="ON_SITE"&&active&&<section className="emergency-card"><Coordination row={row}/></section>}
    {active&&(row.mode==="PHONE"||row.mode==="VIDEO")&&<section className="emergency-card"><CallPanel requestId={row.id} mode={row.mode==="PHONE"?"voice":"video"}/></section>}
    </div>
    <aside className="emergency-stack">
    <section className="emergency-card">
    <h2>Selected service</h2>
    <QuoteDetails quote={row.quote}/>
    {row.handoff==="READY"&&<CaseLink kind="urgent" id={row.id} viewer={row.viewer}/>}
    {client&&active&&<p><Link href={`/client/payments?kind=urgent&id=${row.id}`}>Open optional demo checkout</Link></p>}
    </section>
    <section className="emergency-card">
    <h2>Status history</h2><ol>{row.history.map((item,index)=><li key={`${item.event}-${index}`}>{item.event.replaceAll("_"," ")} · {localTime(item.occurredAt)}</li>)}</ol>
    </section>
    </aside>
    </div>
  </div>;
}
