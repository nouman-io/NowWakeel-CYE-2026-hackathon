import Link from "next/link";
import { ErrorState } from "@/components/shell";
import { getCatalog, uuid } from "@/lib/catalog/api";
import { exactPkr } from "@/lib/catalog/format";
import { requireUuid } from "@/lib/route-params";
import { categoryLabel, modeLabel, urgentRoot, type Intake, type Quote } from "@/features/emergency/api";
import { ConfirmUrgent } from "@/features/emergency/panels";
import { EmergencyHeading } from "@/features/emergency/portal";
import { LocationMap } from "@/features/emergency/location-map";

export default async function Page({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ intakeId?: string; serviceId?: string }>;
}) {
  const [{ id }, { intakeId, serviceId }] = await Promise.all([params, searchParams]);
  const lawyer = requireUuid(id);
  const valid = typeof intakeId === "string" && uuid.test(intakeId) && typeof serviceId === "string" && uuid.test(serviceId);
  const result = valid ? await getCatalog<{ intake: Intake; quote: Quote | null }>(
    `/emergency/intakes/${intakeId}/selected-lawyer?lawyerId=${lawyer}&serviceId=${serviceId}`, true,
  ) : null;
  const quote = result?.data?.quote;
  const brief = result?.data?.intake;
  const meeting = brief?.mode === "ON_SITE" && brief.latitude !== null && brief.longitude !== null
    ? { latitude: brief.latitude, longitude: brief.longitude } : null;
  return <>
    <EmergencyHeading title="Review urgent request" description="Review the selected lawyer, your intake and the published fee before sending." />
    <div className="emergency-actions"><Link href={valid ? `${urgentRoot}/available-lawyers?id=${intakeId}` : `${urgentRoot}/start`}>Back to urgent search</Link></div>
    {brief && quote ? <div className="emergency-columns">
      <div className="emergency-stack">
        <section className="emergency-card"><h2>Selected lawyer</h2><p>{quote.displayName}</p><p>{quote.serviceName}</p></section>
        <section className="emergency-card"><h2>Situation</h2><span className="emergency-tag">{categoryLabel(brief.category)}</span><p className="emergency-inset">{brief.situation}</p></section>
        <section className="emergency-card"><h2>Assistance and location</h2><p>{modeLabel(brief.mode)} · {brief.city}{brief.district && ` · ${brief.district}`}</p>{brief.address && <p>{brief.address}</p>}{meeting && <LocationMap meeting={meeting}/>}</section>
      </div>
      <section className="emergency-card"><h2>Published fee</h2><p className="emergency-fee">{exactPkr(quote.amountMinor)}</p>
        <p>{quote.durationMinutes} minutes</p><p className="emergency-inset">{quote.scope}</p>
        <ConfirmUrgent intake={brief} quote={quote} />
      </section>
    </div> : <ErrorState>A current matching lawyer and completed intake are required.</ErrorState>}
  </>;
}
