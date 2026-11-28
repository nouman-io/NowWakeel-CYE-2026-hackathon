"use client";

import Link from "next/link";
import {useRouter} from "next/navigation";
import {useCallback,useEffect,useRef,useState,type FormEvent,type ReactNode} from "react";
import styles from "./restrictions.module.css";
import clientStyles from "@/app/client/client-records.module.css";
import { InputField, TextField } from "@/components/form-fields";

export const DEMO="DEMO — NO REAL MONEY";
const pkr=(amount:number|string)=>`PKR ${(Number(amount)/100).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}`;
const stamp=(value:string)=>new Date(value).toLocaleString("en-PK",{timeZone:"Asia/Karachi"});
const resource="/api/demo-finance/";
type Payment={id:string;booking_id:string|null;urgent_id:string|null;service_name:string;scope:string;
  amount_minor:number;commission_minor:number;commission_bps:number;state:string;created_at:string;receipt:string|null;refunds?:Refund[];enabled?:boolean};
type Refund={id:string;payment_id:string;amount_minor:number;reason:string;state:string;decision_reason?:string};
type Notice={id:string;reason:string;resolution?:string;case_id?:string};
type Review={id:string;body:string;rating:number;hidden:boolean;reports?:number;report_reasons?:string[]};
type Ledger={id:number;payment_id:string;platform_minor:number;lawyer_minor:number;refund_id:string|null;
  eligibility:string;service_name:string;created_at:string};
type Audit={id:number;actor_id:string;subject_id:string;action:string;detail:{reason?:string};created_at:string};
type Restriction={id:string;user_id:string;scope:string;reason:string};
type Quote={lawyer:string;service:string;scope:string;amountMinor:number;commissionMinor:number;state:string;
  enabled:boolean;terms:string;payment:Payment|null};
type Overview={payments:Payment[];refunds:Refund[];ledger:Ledger[];totals:Ledger;
  lawyers:{lawyer_id:string;name:string;lawyer_minor:number}[];reviews:Review[];disputes:Notice[];restrictions:Restriction[];audit:Audit[];
  accounts:{id:string;display_name:string|null;status:string;roles:string[]}[]};

async function request<T>(path:string,body?:object):Promise<T>{
  const response=await fetch(resource+path,{cache:"no-store",...(body?{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),
  }:{})});
  if(!response.ok){
    const value=await response.json().catch(()=>null);
    const errors:Record<string,string>={
      DEMO_SIMULATOR_DISABLED:"The development simulator is disabled.",DEMO_ENGAGEMENT_NOT_PAYABLE:"This engagement is not eligible for demo checkout.",
      DEMO_REFUND_INELIGIBLE:"This amount or engagement status is ineligible for a demo refund.",
      DEMO_REFUND_ALREADY_OPEN:"A refund request is already open for this transaction.",
      REVIEW_INELIGIBLE:"Complete the engagement before reviewing.",REVIEW_ALREADY_EXISTS:"This engagement already has a review.",
    };
    throw Error(errors[value?.code]??(response.status===401||response.status===403||response.status===404
      ?"This resource is unavailable to your account.":"The operation could not be completed. Review the current status and retry."));
  }
  return response.status===204?undefined as T:await response.json() as T;
}
function useResource<T>(path:string){
  const [data,setData]=useState<T|null>(null), [error,setError]=useState(""), [busy,setBusy]=useState(false);
  const load=useCallback(async()=>{
    try{setData(await request<T>(path));setError("")}catch(failure){setError((failure as Error).message)}
  },[path]);
  useEffect(()=>{
    const timer=window.setTimeout(()=>void load(),0);
    window.addEventListener("online",load);
    return()=>{window.clearTimeout(timer);window.removeEventListener("online",load)};
  },[load]);
  async function send<TBody>(target:string,body:object){
    setBusy(true);
    try{const result=await request<TBody>(target,body);await load();return result}
    catch(failure){setError((failure as Error).message);return null}
    finally{setBusy(false)}
  }
  return {data,error,busy,load,send};
}
function Status({error,loading,retry,loadingLabel="Loading…"}:{error:string;loading:boolean;retry:()=>void;loadingLabel?:string}){
  return <>{error&&<p role="alert">{error} <button type="button" onClick={retry}>Retry</button></p>}
    {!error&&loading&&<p role="status">{loadingLabel}</p>}</>;
}
function Disclosure(){return <p><strong>{DEMO}</strong></p>}
function Breakdown({amount,share}:{amount:number;share:number}){
  return <dl className={clientStyles.feeBreakdown}>
    <div><dt>Published fee</dt><dd>{pkr(amount)}</dd></div>
    <div><dt>Platform share</dt><dd>{pkr(share)}</dd></div>
    <div><dt>Lawyer simulated earnings</dt><dd>{pkr(amount-share)}</dd></div>
  </dl>;
}
function PaymentLink({row}:{row:Payment}){
  return <Link href={`/client/payments/${row.id}`}>{row.service_name} · {pkr(row.amount_minor)} · {row.state.toLowerCase()}</Link>;
}
export function PaymentHistory(){
  const state=useResource<Payment[]>("demo-payments");
  return <><Disclosure/><Status error={state.error} loading={!state.data} retry={state.load} loadingLabel="Loading transactions…"/>
    {state.data?.length===0&&<p className={clientStyles.empty}>No demo transactions yet.</p>}
    {!!state.data?.length && <ul className={clientStyles.payments} aria-label="Demo transactions">{state.data.map(row=><li key={row.id}>
      <Link href={`/client/payments/${row.id}`}>
        <strong>{row.service_name}</strong><strong>{pkr(row.amount_minor)}</strong>
        <time dateTime={row.created_at}>{stamp(row.created_at)}</time>
        <span className="workspace-record-status">{row.state.replaceAll("_", " ").toLowerCase()}</span>
      </Link>
    </li>)}</ul>}</>;
}
export function Checkout({kind,id}:{kind:"planned"|"urgent";id:string}){
  const router=useRouter();
  const path=`demo-checkout/${kind}/${id}`;
  const state=useResource<Quote>(path);
  const attempt=useRef<string|null>(null);
  async function begin(){
    attempt.current??=crypto.randomUUID();
    const result=await state.send<Payment>(path,{attemptId:attempt.current});
    if(result)router.push(`/client/payments/${result.id}`);
  }
  const row=state.data;
  return <><Disclosure/><Status error={state.error} loading={!row} retry={state.load}/>
    {row&&<>
      <h2>{row.service}</h2><p>Selected lawyer: {row.lawyer}</p><p>{row.scope}</p>
      <Breakdown amount={row.amountMinor} share={row.payment?.commission_minor??row.commissionMinor}/>
      <p>{row.terms}</p>
      {row.payment?<p><PaymentLink row={row.payment}/></p>:row.enabled&&["ACTIVE","PAYMENT_REQUIRED"].includes(row.state)
        ?<button type="button" disabled={state.busy} onClick={()=>void begin()}>Initiate demo payment</button>
        :<p>Checkout is unavailable for this engagement or environment.</p>}
    </>}</>;
}
export function PaymentDetail({id}:{id:string}){
  const path=`demo-payments/${id}`;
  const state=useResource<Payment>(path);
  const refundAttempt=useRef<{amount:number;reason:string;id:string}|null>(null);
  async function refund(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const form=event.currentTarget;
    const fields=new FormData(form);
    const [whole,fraction=""]=String(fields.get("amount")).split(".");
    const amount=Number(whole)*100+Number(fraction.padEnd(2,"0"));
    if(!Number.isSafeInteger(amount)||amount<=0)return;
    const reason=String(fields.get("reason")).trim();
    if(refundAttempt.current?.amount!==amount||refundAttempt.current.reason!==reason){
      refundAttempt.current={amount,reason,id:crypto.randomUUID()};
    }
    if(await state.send<Refund>(path+"/refunds",{attemptId:refundAttempt.current.id,amountMinor:amount,reason})){
      form.reset();refundAttempt.current=null;
    }
  }
  const row=state.data;
  const kind=row?.booking_id?"planned":"urgent";
  const source=row?.booking_id??row?.urgent_id;
  return <><Disclosure/><Status error={state.error} loading={!row} retry={state.load}/>
    {row&&<>
      <h2>{row.service_name}</h2><p>{row.scope}</p><p>Status: {row.state.toLowerCase()}</p>
      <Breakdown amount={row.amount_minor} share={row.commission_minor}/>
      <p>Commission rate {row.commission_bps/100}%</p>
      {source&&<p><Link href={`${kind==="planned"?"/client/non-emergency/requests":"/client/emergency/requests"}/${source}`}>Open engagement</Link>
        {" · "}<Link href="/client/cases">My cases</Link></p>}
      {row.state==="PENDING"&&!row.enabled&&<p>The development simulator is disabled.</p>}
      {row.state==="PENDING"&&row.enabled&&<div>{(["SUCCESS","FAILED","CANCELLED"] as const).map(outcome=>
        <button key={outcome} type="button" disabled={state.busy} onClick={()=>void state.send(path+"/simulate",{outcome})}>
          {outcome==="CANCELLED"?"Cancel demo payment":`Simulate ${outcome.toLowerCase()}`}
        </button>)}</div>}
      {(row.state==="FAILED"||row.state==="CANCELLED")&&source&&
        <Link href={`/client/payments?kind=${kind}&id=${source}`}>Retry demo checkout</Link>}
      {row.receipt&&<>
        <h2>Demo receipt</h2><p>{row.receipt} · {stamp(row.created_at)}</p>
        <button type="button" onClick={()=>window.print()}>Print demo receipt</button>
        <h2>Demo refunds</h2><p>No bank or wallet transfer occurs.</p>
        <ul>{row.refunds?.map(item=><li key={item.id}>{pkr(item.amount_minor)} · {item.state.toLowerCase()} · {item.reason}
          {item.decision_reason&&` · ${item.decision_reason}`}</li>)}</ul>
        {row.enabled&&<form className={clientStyles.refundForm} onSubmit={refund}>
          <InputField label="Refund amount (PKR)" required name="amount" inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,2})?" />
          <TextField label="Reason" required name="reason" maxLength={500} />
          <button type="submit" disabled={state.busy}>Request demo refund</button>
        </form>}
      </>}
    </>}
  </>;
}
export function Earnings(){
  const state=useResource<Ledger[]>("lawyer/demo-earnings");
  const total=(bucket?:string)=>state.data?.filter(row=>!bucket||row.eligibility===bucket)
    .reduce((sum,row)=>sum+Number(row.lawyer_minor),0)??0;
  return <><Disclosure/><Status error={state.error} loading={!state.data} retry={state.load}/>
    {state.data&&<>
      <dl className={clientStyles.feeBreakdown}>
        <div><dt>Total simulated earnings</dt><dd>{pkr(total())}</dd></div>
        <div><dt>Eligible</dt><dd>{pkr(total("ELIGIBLE"))}</dd></div>
        <div><dt>Pending</dt><dd>{pkr(total("PENDING"))}</dd></div>
      </dl>
      {!state.data.length && <p className={clientStyles.empty}>No simulated earnings yet.</p>}
      {!!state.data.length && <ul className={clientStyles.ledger}>{state.data.map(row => <li key={row.id}>
        <div><strong>{row.service_name}</strong><p>{row.refund_id ? "Refund adjustment" : "Service credit"} · Commission {pkr(row.platform_minor)}</p>
          <time dateTime={row.created_at}>{stamp(row.created_at)}</time></div>
        <div><strong>{pkr(row.lawyer_minor)}</strong><p>{row.eligibility.toLowerCase()}</p></div>
      </li>)}</ul>}
    </>}</>;
}
export function CaseReview({id}:{id:string}){
  const path=`cases/${id}/review`,state=useResource<{eligible:boolean;review:Review|null}>(path);
  return <><Status error={state.error} loading={!state.data} retry={state.load}/>
    {state.data?.review?<p>Your review · {state.data.review.rating} / 5 · {state.data.review.body}</p>
      :state.data?.eligible?<form onSubmit={event=>{
        event.preventDefault();const data=new FormData(event.currentTarget);
        void state.send(path,{rating:Number(data.get("rating")),body:String(data.get("body"))});
      }}><label>Rating <select name="rating" defaultValue="5">{[1,2,3,4,5].map(value=><option key={value}>{value}</option>)}</select></label>
        <label>Feedback <textarea name="body" required maxLength={2000}/></label>
        <button disabled={state.busy} type="submit">Submit review</button>
      </form>:state.data&&<p>Reviews open once the engagement is completed.</p>}
  </>;
}
export function CaseDisputes({id}:{id:string}){
  const path=`cases/${id}/disputes`,state=useResource<Notice[]>(path);
  return <section><h2>Case disputes</h2><Status error={state.error} loading={!state.data} retry={state.load}/>
    {state.data?.length===0&&<p>No disputes raised.</p>}
    <ul>{state.data?.map(row=><li key={row.id}>{row.reason} · {row.resolution??"Awaiting review"}</li>)}</ul>
    {state.data&&<form onSubmit={event=>{
      event.preventDefault();const form=event.currentTarget;const fields=new FormData(form);
      void state.send(path,{reason:String(fields.get("reason"))}).then(result=>{if(result)form.reset()});
    }}><label>Dispute reason <textarea required name="reason" maxLength={500}/></label>
      <button type="submit" disabled={state.busy}>Raise dispute</button></form>}
  </section>;
}
export function ReportReview({id}:{id:string}){
  const [status,setStatus]=useState("");
  return <form onSubmit={event=>{
    event.preventDefault();const data=new FormData(event.currentTarget);
    void request(`lawyer-reviews/${id}/report`,{reason:String(data.get("reason"))})
      .then(()=>setStatus("Report submitted.")).catch(error=>setStatus(error.message));
  }}><label>Report reason <input name="reason" required maxLength={500}/></label>
    <button type="submit">Report review</button>{status&&<p role="status">{status}</p>}</form>;
}

function AdminAction({label,disabled,onAction,alternative}:{label:string;disabled:boolean;
  onAction:(reason:string,approve:boolean)=>void;alternative?:string}){
  return <form aria-label={label} onSubmit={event=>{
    event.preventDefault();const fields=new FormData(event.currentTarget);
    const button=(event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement|null;
    onAction(String(fields.get("reason")),button?.value!=="no");
  }}><label>Decision reason <textarea required name="reason" maxLength={500} rows={2}/></label>
    <div className={styles.actionButtons}>
      <button type="submit" value="yes" disabled={disabled}>{label}</button>
      {alternative&&<button className={styles.secondaryAction} type="submit" value="no" disabled={disabled}>{alternative}</button>}
    </div>
  </form>;
}
type AdminFinanceView = "payments" | "reviews" | "disputes" | "accounts" | "audit";

export function AdminFinance({ view }: { view: AdminFinanceView }) {
  return <AdminFinanceContent key={view} view={view} />;
}

function AdminFinanceContent({ view }: { view: AdminFinanceView }) {
  const state=useResource<Overview>(`admin/demo-finance?view=${view}`),data=state.data;
  if (view === "accounts") return <AccountRestrictions state={state} />;
  if (view === "payments") return <AdminPayments state={state} />;
  const section = {
    reviews: { href: "/admin/content", title: "Reviews", empty: "No reviews to moderate." },
    disputes: { href: "/admin/disputes", title: "Dispute records", empty: "No case disputes recorded." },
    audit: { href: "/admin/audit", title: "Audit events", empty: "No demo operations recorded." },
  }[view];

  return <div className={styles.workspace}>
    <FinanceToolbar active={section.href} />
    <Status error={state.error} loading={!data} retry={state.load} loadingLabel={`Loading ${section.title.toLowerCase()}…`} />
    {data && <FinanceRecords id={`demo-${view}`} title={section.title} empty={section.empty} rows={{
      reviews: () => data.reviews.map(row => <li key={row.id}>
        <div className={styles.recordHeader}><strong>{row.rating}/5 rating</strong>
          <span className={styles.count}>{row.hidden ? "Hidden" : "Visible"}</span>
          <span>{row.reports ?? 0} reports</span></div>
        <p>{row.body}</p>
        {!!row.report_reasons?.length && <ul>{row.report_reasons.map((reason, index) => <li key={index}>{reason}</li>)}</ul>}
        <AdminAction label={row.hidden ? "Restore review" : "Hide review"} disabled={state.busy}
          onAction={reason => void state.send(`admin/demo-reviews/${row.id}/moderate`, { reason, approve: row.hidden })} />
      </li>),
      disputes: () => data.disputes.map(row => <li key={row.id}>
        <div className={styles.recordHeader}><strong>{row.resolution ? "Resolved" : "Open dispute"}</strong>
          {row.case_id && <code>{row.case_id}</code>}</div>
        <p>{row.reason}</p>
        {row.resolution ? <p>{row.resolution}</p> : <AdminAction label="Resolve dispute" disabled={state.busy}
          onAction={reason => void state.send(`admin/demo-disputes/${row.id}/resolve`, { reason })} />}
      </li>),
      audit: () => data.audit.map(row => <li key={row.id}>
        <div className={styles.recordHeader}><strong>{row.action}</strong>
          <time dateTime={row.created_at}>{stamp(row.created_at)}</time></div>
        <dl className={styles.recordDetails}>
          <div><dt>Actor</dt><dd><code>{row.actor_id}</code></dd></div>
          <div><dt>Subject</dt><dd><code>{row.subject_id}</code></dd></div>
          {row.detail.reason && <div><dt>Reason</dt><dd>{row.detail.reason}</dd></div>}
        </dl>
      </li>),
    }[view]()} />}
  </div>;
}

function FinanceToolbar({ active }: { active: string }) {
  return <div className={styles.toolbar}>
    <strong className={styles.badge}>{DEMO}</strong>
    <nav aria-label="Demo operations">
      {[
        ["/admin/payments", "Payments"], ["/admin/content", "Reviews"], ["/admin/disputes", "Disputes"],
        ["/admin/users", "Restrictions"], ["/admin/audit", "Audit"],
      ].map(([href, label]) => <Link key={href} href={href} aria-current={active === href ? "page" : undefined}>{label}</Link>)}
    </nav>
  </div>;
}

function FinanceRecords({ id, title, empty, rows }: { id: string; title: string; empty: string; rows: ReactNode[] }) {
  return <section className={styles.card} aria-labelledby={id}>
    <h2 id={id}>{title} <span className={styles.count}>{rows.length}</span></h2>
    {rows.length ? <ul className={styles.records}>{rows}</ul> : <p className={styles.empty}>{empty}</p>}
  </section>;
}

function AdminPayments({ state }: { state: ReturnType<typeof useResource<Overview>> }) {
  const { data, error, busy, load, send } = state;
  return <div className={styles.workspace}>
    <FinanceToolbar active="/admin/payments" />
    <Status error={error} loading={!data} retry={load} loadingLabel="Loading demo payments…" />
    {data && <>
      <dl className={styles.metrics}>
        <div><dt>Simulated platform revenue</dt><dd>{pkr(data.totals.platform_minor)}</dd></div>
        <div><dt>Simulated lawyer earnings</dt><dd>{pkr(data.totals.lawyer_minor)}</dd></div>
      </dl>
      <div className={styles.paymentSections}>
        <FinanceRecords id="transactions" title="Transactions" empty="No demo transactions." rows={data.payments.map(row => (
          <li key={row.id}>
            <div className={styles.recordHeader}>
              <strong>{row.service_name}</strong>
              <span className={styles.state} data-state={row.state}>{row.state.replaceAll("_", " ").toLowerCase()}</span>
            </div>
            <dl className={styles.recordDetails}>
              <div><dt>Amount</dt><dd>{pkr(row.amount_minor)}</dd></div>
              <div><dt>Recorded</dt><dd><time dateTime={row.created_at}>{stamp(row.created_at)}</time></dd></div>
              <div><dt>Transaction reference</dt><dd><code>{row.id}</code></dd></div>
            </dl>
          </li>
        ))} />
        <FinanceRecords id="refunds" title="Refund requests" empty="No demo refund requests." rows={data.refunds.map(item => (
          <li key={item.id}>
            <div className={styles.recordHeader}>
              <strong>{pkr(item.amount_minor)}</strong>
              <span className={styles.state} data-state={item.state}>{item.state.replaceAll("_", " ").toLowerCase()}</span>
            </div>
            <dl className={styles.recordDetails}>
              <div><dt>Payment reference</dt><dd><code>{item.payment_id}</code></dd></div>
              <div><dt>Request reason</dt><dd>{item.reason}</dd></div>
            </dl>
            {item.state === "REQUESTED" && <AdminAction label="Approve demo refund" alternative="Reject refund"
              disabled={busy} onAction={(reason, approve) => void send(`admin/demo-refunds/${item.id}/decision`, { reason, approve })} />}
          </li>
        ))} />
        <FinanceRecords id="lawyer-earnings" title="Lawyer earnings" empty="No simulated earnings recorded." rows={data.lawyers.map(row => (
          <li key={row.lawyer_id}><strong>{row.name}</strong><p>{pkr(row.lawyer_minor)}</p></li>
        ))} />
        <FinanceRecords id="ledger" title="Ledger" empty="No ledger entries recorded." rows={data.ledger.map(row => (
          <li key={row.id}><strong>{row.refund_id ? "Refund" : "Demo payment"}</strong> · <time dateTime={row.created_at}>{stamp(row.created_at)}</time>
            <p>Platform {pkr(row.platform_minor)} · Lawyer {pkr(row.lawyer_minor)}</p><code>{row.payment_id}</code>
          </li>
        ))} />
      </div>
    </>}
  </div>;
}

function AccountRestrictions({ state }: { state: ReturnType<typeof useResource<Overview>> }) {
  const { data, error, busy, load, send } = state;

  function applyRestriction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    void send("admin/demo-restrictions", {
      userId: fields.get("userId"),
      scope: fields.get("scope"),
      reason: fields.get("reason"),
    });
  }

  return (
    <div className={styles.workspace}>
      <FinanceToolbar active="/admin/users" />
      <Status error={error} loading={!data} retry={load} loadingLabel="Loading account restrictions…" />
      {data && <>
        <section className={styles.card} aria-labelledby="apply-restriction">
          <h2 id="apply-restriction">Apply a restriction</h2>
          <form className={styles.form} onSubmit={applyRestriction}>
            <label>Account <input name="userId" required list="demo-restriction-accounts" placeholder="Search or enter an account ID" /></label>
            <datalist id="demo-restriction-accounts">{data.accounts.map(account => (
              <option key={account.id} value={account.id}>
                {account.display_name ?? "Account"} · {account.status} · {account.roles.join(", ")}
              </option>
            ))}</datalist>
            <label>Restriction <select name="scope">
              <option value="ACCOUNT">Suspend account access</option>
              <option value="BOOKINGS">Restrict booking activity</option>
            </select></label>
            <label>Reason <input name="reason" required maxLength={500} placeholder="Why is this restriction needed?" /></label>
            <button type="submit" disabled={busy}>Apply restriction</button>
          </form>
        </section>
        <section className={styles.card} aria-labelledby="active-restrictions">
          <h2 id="active-restrictions">Active restrictions <span className={styles.count}>{data.restrictions.length}</span></h2>
          {data.restrictions.length === 0 ? <p className={styles.empty}>No active restrictions.</p> : (
            <ul className={styles.records}>{data.restrictions.map(row => {
              const account = data.accounts.find(item => item.id === row.user_id);
              return <li key={row.id}>
                <div className={styles.recordHeader}>
                  <strong>{account?.display_name || "Restricted account"}</strong>
                  <span className={styles.state}>{row.scope === "ACCOUNT" ? "Account access suspended" : row.scope === "BOOKINGS" ? "Booking activity restricted" : row.scope}</span>
                </div>
                <dl className={styles.recordDetails}>
                  <div><dt>Account reference</dt><dd><code>{row.user_id}</code></dd></div>
                  {!!account?.roles.length && <div><dt>Roles</dt><dd>{account.roles.join(", ")}</dd></div>}
                  <div><dt>Restriction reason</dt><dd>{row.reason}</dd></div>
                </dl>
                <AdminAction label="Revoke restriction" disabled={busy}
                  onAction={reason => void send(`admin/demo-restrictions/${row.id}/revoke`, { reason })} />
              </li>;
            })}</ul>
          )}
        </section>
      </>}
    </div>
  );
}
