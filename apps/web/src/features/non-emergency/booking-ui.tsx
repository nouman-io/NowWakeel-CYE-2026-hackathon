import { randomUUID } from "node:crypto";
import Link from "next/link";
import { CaseLink } from "@/features/cases/case-link";
import { AuthForm } from "@/components/auth-form";
import { SelectField, TextField } from "@/components/form-fields";
import { exactPkr, localTime } from "@/lib/catalog/format";
import { bookingAction, draftBooking } from "./booking-actions";
import type { Booking, Slot } from "./booking";
import styles from "./booking-ui.module.css";

function SlotOptions({ slots }: { slots: Slot[] }) {
  return <SelectField name="slot" label="Available appointment (Pakistan time)" required options={slots.map(slot=>({
    value:`${slot.windowId}|${slot.startsAt}|${slot.mode}`,
    label:`${localTime(slot.startsAt)} to ${localTime(slot.endsAt)} · ${slot.mode.replaceAll("_"," ")}`,
  }))} />;
}

export function AppointmentSelection({ slots, intakeId, lawyerId, serviceId }: {
  slots:Slot[]; intakeId:string; lawyerId:string; serviceId:string;
}) {
  return <AuthForm action={draftBooking} label="Review selected appointment">
    <input type="hidden" name="key" value={randomUUID()} />
    <input type="hidden" name="intakeId" value={intakeId} />
    <input type="hidden" name="lawyerId" value={lawyerId} />
    <input type="hidden" name="serviceId" value={serviceId} />
    <SlotOptions slots={slots} />
  </AuthForm>;
}

function Action({ row, operation, label, children }: {
  row:Booking; operation:string; label:string; children?:React.ReactNode;
}) {
  return <AuthForm action={bookingAction} label={label}>
    <input type="hidden" name="id" value={row.id} />
    <input type="hidden" name="version" value={row.version} />
    <input type="hidden" name="key" value={randomUUID()} />
    <input type="hidden" name="operation" value={operation} />
    {children}
  </AuthForm>;
}

export function BookingSummary({ row }: { row:Booking }) {
  return <dl className={styles.summary}>
    <div><dt>Status</dt><dd><span className={styles.badge}>{row.state.replaceAll("_"," ").toLowerCase()}</span></dd></div>
    <div><dt>Appointment (Pakistan time)</dt><dd>{localTime(row.startsAt)} to {localTime(row.endsAt)} · {row.mode.replaceAll("_"," ")}</dd></div>
    <div><dt>Service</dt><dd>{row.quote.serviceName}</dd></div>
    <div><dt>Quoted fee</dt><dd>{exactPkr(row.quote.amountMinor)}</dd></div>
    <div><dt>Payment</dt><dd>{row.paymentStatus.replaceAll("_"," ").toLowerCase()}</dd></div>
    {row.expiresAt && <div><dt>Hold expires (Pakistan time)</dt><dd>{localTime(row.expiresAt)}</dd></div>}
    <div className={styles.full}><dt>Scope</dt><dd>{row.quote.scope}</dd></div>
    <div className={styles.full}><dt>Confirmed brief</dt><dd>{row.brief}</dd></div>
    {row.cancellationReason && <div className={styles.full}><dt>Cancellation reason</dt><dd>{row.cancellationReason}</dd></div>}
  </dl>;
}

export function BookingReview({ row }: { row:Booking }) {
  return <>
    <BookingSummary row={row} />
    <Action row={row} operation="submit" label="Submit booking request">
      <input type="hidden" name="feeVersionId" value={row.quote.feeVersionId} />
      <p>The request holds the slot for up to 30 minutes while the selected lawyer responds. You can cancel before the appointment starts.</p>
      <label className={styles.agreement}><input type="checkbox" name="agreed" value="yes" required /> I accept the displayed scope, fee and development appointment terms.</label>
    </Action>
    <CancelAction row={row} />
  </>;
}

function CancelAction({ row }: { row:Booking }) {
  return <Action row={row} operation="cancel" label={row.state==="DRAFT" ? "Cancel draft" : "Cancel booking"}>
    <TextField name="reason" label="Cancellation reason" maxLength={500} required />
  </Action>;
}

export function BookingDetail({ row, slots }: { row:Booking; slots?:Slot[] }) {
  const lawyer = row.viewer === "lawyer";
  const pending = row.state === "REQUESTED" || row.state === "RESCHEDULE_PROPOSED";
  return <>
    <BookingSummary row={row} />
    {row.state === "DRAFT" && <p><Link href={`/client/non-emergency/review?id=${row.id}`}>Review and submit draft</Link></p>}
    {lawyer && row.state === "REQUESTED" && <>
      <Action row={row} operation="accept" label="Accept booking" />
      {slots?.length ? <Action row={row} operation="reschedule" label="Propose new appointment"><SlotOptions slots={slots} /></Action>
        : <p>No alternative appointments are available in the next 14 days.</p>}
    </>}
    {lawyer && pending && <Action row={row} operation="decline" label="Decline request" />}
    {row.proposal && <>
      <p>Proposed time {localTime(row.proposal.startsAt)} to {localTime(row.proposal.endsAt)}. Respond by {localTime(row.proposal.expiresAt)}.</p>
      {!lawyer && <>
        <Action row={row} operation="reschedule-response" label="Accept proposed time"><input type="hidden" name="accept" value="yes" /></Action>
        <Action row={row} operation="reschedule-response" label="Reject proposed time"><input type="hidden" name="accept" value="no" /></Action>
      </>}
    </>}
    {row.canCancel && <CancelAction row={row} />}
    {row.canComplete && <Action row={row} operation="complete" label="Mark completed" />}
    {!lawyer && ["DECLINED","EXPIRED","CANCELLED"].includes(row.state) &&
      <p><Link href={`/client/non-emergency/lawyers?intakeId=${row.intakeId}`}>Choose another lawyer</Link></p>}
    {row.caseHandoff.status === "READY" && <CaseLink kind="planned" id={row.id} viewer={row.viewer}/>}
    {row.caseHandoff.status === "AWAITING_PAYMENT" && <p>Demo payment is required before the case opens.</p>}
    {!lawyer && ["PAYMENT_REQUIRED","ACTIVE"].includes(row.state) &&
      <p><Link href={`/client/payments?kind=planned&id=${row.id}`}>Open demo checkout</Link></p>}
    <h2>Status history</h2>
    {row.history.length ? <ol className={styles.history}>{row.history.map(item=><li key={item.version}>
      <strong>{item.state.replaceAll("_"," ").toLowerCase()}</strong>
      <time dateTime={item.occurredAt}>{localTime(item.occurredAt)}</time>
    </li>)}</ol> : <p>No status changes recorded.</p>}
  </>;
}

export function BookingList({ items, lawyer }: { items:Booking[]; lawyer?:boolean }) {
  if (!items.length) return <p>{lawyer ? "No planned requests assigned to you." : "No planned requests yet."}</p>;
  return (
    <ul className="workspace-records">
      {items.map(row => (
        <li key={row.id}>
          <Link href={`${lawyer ? "/lawyer/requests" : "/client/non-emergency/requests"}/${row.id}`}>
            <span><strong>{row.quote.serviceName}</strong><small>{localTime(row.startsAt)}</small></span>
            <span className="workspace-record-status">{row.state.replaceAll("_", " ").toLowerCase()}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
