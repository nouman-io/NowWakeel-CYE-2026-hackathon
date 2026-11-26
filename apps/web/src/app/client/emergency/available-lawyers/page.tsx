import Link from "next/link";
import { ErrorState } from "@/components/shell";
import { getCatalog, uuid } from "@/lib/catalog/api";
import { categoryLabel, intakeLookup, modeLabel, urgentRoot, type Quote } from "@/features/emergency/api";
import { QuoteDetails } from "@/features/emergency/panels";
import { LocationMap } from "@/features/emergency/location-map";
import { EmergencyHeading } from "@/features/emergency/portal";

export default async function Page({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const id = (await searchParams).id;
  const valid = typeof id === "string" && uuid.test(id);
  const [result, context] = valid ? await Promise.all([
    getCatalog<Quote[]>(`/emergency/available-lawyers?intakeId=${id}`, true), intakeLookup(id),
  ]) : [null, null];
  const intake = context?.data;
  const meeting = intake?.mode === "ON_SITE" && intake.latitude !== null && intake.longitude !== null
    ? { latitude: intake.latitude, longitude: intake.longitude } : null;
  const edit = valid ? `${urgentRoot}/location?id=${id}` : `${urgentRoot}/start`;
  const empty = result?.data?.length === 0;
  return <>
    <EmergencyHeading title={empty ? "No available lawyer matches yet" : "Available urgent lawyers"}
      description="Choose a lawyer directly. Results reflect current opt-in, coverage, fresh presence and capacity." />
    <div className={meeting ? "emergency-columns emergency-discovery" : "emergency-stack"}>
      <div className="emergency-stack">
        <div className="emergency-card">
          {intake && <div className="emergency-inset"><strong>{categoryLabel(intake.category)}</strong>
            <p>{modeLabel(intake.mode)} · {intake.city}{intake.district && ` · ${intake.district}`}</p></div>}
          <div className="emergency-actions">
            <Link href={edit}>{valid ? "Try another city or district" : "Start urgent intake"}</Link>
            <Link href={`${urgentRoot}/requests`}>Your urgent requests</Link>
          </div>
          {!valid ? <p>Complete your urgent intake first.</p> : !result?.data
            ? <ErrorState>Availability could not be checked. Reload to retry.</ErrorState>
            : empty && <><p>No eligible lawyer is available now. You can change the service area or mode.</p>
              <Link className="emergency-action" href={edit}>Update search options</Link></>}
        </div>
        {!!result?.data?.length && <ul className="emergency-roster">{result.data.map(quote =>
          <li className="emergency-card" key={quote.serviceId}>
            <QuoteDetails quote={quote} />
            <Link className="emergency-action"
              href={`${urgentRoot}/lawyers/${quote.lawyerId}?intakeId=${id}&serviceId=${quote.serviceId}`}>Review this lawyer and service</Link>
          </li>)}</ul>}
      </div>
      {meeting && <section className="emergency-card"><h2>Meeting location</h2><LocationMap meeting={meeting} /></section>}
    </div>
  </>;
}
