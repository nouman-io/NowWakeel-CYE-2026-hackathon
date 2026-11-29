import Link from "next/link";
import { ErrorState } from "@/components/shell";
import { InteractiveLegalArt } from "@/components/workspace/workspace-heading-art";
import { requireUuid } from "@/lib/route-params";
import { requestLookup, urgentRoot } from "@/features/emergency/api";
import { CoordinationMap } from "@/features/emergency/coordination-map";
import { UrgentLive } from "@/features/emergency/live";
import { UrgentLiveChat } from "@/features/emergency/live-chat";

const milestones = [
  { step: "PREPARING", label: "Preparing to meet you", title: "Your lawyer is preparing" },
  { step: "EN_ROUTE", label: "On the way", title: "Your lawyer is on the way" },
  { step: "ARRIVED", label: "At the meeting point", title: "Your lawyer has arrived" },
  { step: "IN_SESSION", label: "Assistance in progress", title: "On-site assistance has started" },
];

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = requireUuid((await params).id);
  const { data: row } = await requestLookup(id);
  const back = `${urgentRoot}/requests/${id}`;
  if (row?.viewer !== "client" || row.mode !== "ON_SITE" || row.state !== "ACTIVE") {
    return <section className="emergency-card">
      <div className="emergency-art-title"><h1>Live on-site tracking</h1><InteractiveLegalArt motif="location" /></div>
      <ErrorState>There is no active on-site request to track.</ErrorState>
      <Link href={back}>Back to request</Link>
    </section>;
  }

  const current = milestones.findIndex(({ step }) => step === row.progress);
  const meeting = row.meeting?.latitude != null && row.meeting.longitude != null
    ? { latitude: row.meeting.latitude, longitude: row.meeting.longitude } : null;
  return <div className="emergency-trip">
    <UrgentLive request={{ requestId: row.id, version: row.version }} />
    <div className="emergency-trip-grid">
      <aside className="emergency-card emergency-trip-sidebar">
        <Link href={back}>← Back to request</Link>
        <p className="emergency-tag">Live on-site tracking</p>
        <div className="emergency-art-title"><h1>{milestones[current]?.title ?? "Your on-site request was accepted"}</h1><InteractiveLegalArt motif="location" /></div>
        <div className="emergency-inset">
          <strong>{row.quote.displayName}</strong>
          <p>{row.quote.serviceName}</p>
        </div>
        <h2>Travel milestones</h2>
        <ol className="emergency-trip-steps">
          {milestones.map(({ step, label }, index) => <li key={step}
            aria-current={index === current ? "step" : undefined} data-complete={index < current}>
            <span>{label}</span>
          </li>)}
        </ol>
        {row.meeting && <div className="emergency-inset"><h2>Meeting point</h2><p>{row.meeting.address}</p></div>}
        <UrgentLiveChat requestId={row.id} viewer="client" title="Live chat with lawyer" />
      </aside>
      <section className="emergency-card emergency-trip-map" aria-label="Lawyer’s live map">
        {row.meeting ? <CoordinationMap requestId={row.id} viewer="client" meeting={meeting} tracking />
          : <p>Meeting location sharing is unavailable. Open the request for your latest status.</p>}
      </section>
    </div>
  </div>;
}
