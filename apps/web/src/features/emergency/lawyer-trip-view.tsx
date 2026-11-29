import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { InteractiveLegalArt } from "@/components/workspace/workspace-heading-art";
import { CaseLink } from "@/features/cases/case-link";
import { fee } from "@/lib/catalog/format";
import { updateRequest } from "./actions";
import type { UrgentRequest } from "./api";
import type { Coordinates } from "./locations";
import { CallPanel } from "./call-panel";
import { CancelUrgentDialog } from "./cancel-dialog";
import { categoryLabel, modeLabel } from "./constants";
import { CoordinationMap } from "./coordination-map";
import { UrgentLive } from "./live";
import { UrgentLiveChat } from "./live-chat";
import { RequestPanel } from "./panels";

const milestones = [
  { step: "PREPARING", label: "Preparing to depart", nextLabel: "I'm On The Way (En Route)" },
  { step: "EN_ROUTE", label: "En route to client", nextLabel: "I've Arrived at Meeting Point" },
  { step: "ARRIVED", label: "Arrived at meeting point", nextLabel: "Start Legal Session" },
  { step: "IN_SESSION", label: "Assistance in progress", nextLabel: "Complete Assistance" },
] as const;

const nextStepMap: Record<string, string> = {
  PREPARING: "EN_ROUTE",
  EN_ROUTE: "ARRIVED",
  ARRIVED: "IN_SESSION",
  IN_SESSION: "COMPLETED",
};

function StepAction({ row, label, operation, step }: { row: UrgentRequest; label: string; operation: string; step?: string }) {
  return (
    <AuthForm action={updateRequest} label={label}>
      <input type="hidden" name="id" value={row.id} />
      <input type="hidden" name="version" value={row.version} />
      <input type="hidden" name="operation" value={operation} />
      {step && <input type="hidden" name="step" value={step} />}
    </AuthForm>
  );
}

export function LawyerTripView({ row, initialLawyer = null }: { row: UrgentRequest; initialLawyer?: Coordinates | null }) {
  if (row.state !== "ACTIVE") {
    return (
      <>
        <p style={{ marginBottom: "0.75rem" }}>
          <Link href="/lawyer/urgent">← Back to driver console</Link>
        </p>
        <RequestPanel row={row} />
      </>
    );
  }

  if (row.mode === "ON_SITE") {
    const current = milestones.findIndex(({ step }) => step === row.progress);
    const nextStep = nextStepMap[row.progress ?? ""] ?? "COMPLETED";
    const nextLabel = milestones[current]?.nextLabel ?? "Mark assistance completed";
    const meeting =
      row.meeting?.latitude != null && row.meeting.longitude != null
        ? { latitude: row.meeting.latitude, longitude: row.meeting.longitude }
        : null;

    return (
      <div className="emergency-trip">
        <UrgentLive request={{ requestId: row.id, version: row.version }} />
        <div className="emergency-trip-grid">
          <aside className="emergency-card emergency-trip-sidebar">
            <Link href="/lawyer/urgent">← Back to driver console</Link>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
              <span className="emergency-tag">Active on-site trip</span>
              <strong className="emergency-fee" style={{ fontSize: "1.1rem" }}>{fee(row.quote.amountMinor)}</strong>
            </div>
            <div className="emergency-art-title"><h1 style={{ margin: 0, fontSize: "1.25rem" }}>
              {categoryLabel(row.category)} · {row.city}
            </h1><InteractiveLegalArt motif="location" /></div>
            {row.situation && <p className="emergency-inset" style={{ margin: 0 }}>{row.situation}</p>}

            <div>
              <h2 style={{ fontSize: "0.92rem", margin: "0 0 0.45rem" }}>Trip milestones</h2>
              <ol className="emergency-trip-steps">
                {milestones.map(({ step, label }, index) => (
                  <li
                    key={step}
                    aria-current={index === current ? "step" : undefined}
                    data-complete={index < current}
                  >
                    <span>{label}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="emergency-actions">
              <StepAction row={row} label={nextLabel} operation="progress" step={nextStep} />
            </div>

            {row.meeting ? (
              <div className="emergency-inset">
                <strong style={{ display: "block", marginBottom: "0.2rem" }}>Client meeting point</strong>
                <p style={{ margin: 0 }}>{row.meeting.address}</p>
              </div>
            ) : (
              <p className="emergency-muted">Meeting location is unavailable or client revoked location sharing.</p>
            )}

            <UrgentLiveChat requestId={row.id} viewer="lawyer" title="Live chat with client" />

            <div className="emergency-inset">
              <CallPanel requestId={row.id} mode="voice" />
            </div>

            <div className="emergency-actions" style={{ justifyContent: "space-between", alignItems: "center" }}>
              {row.handoff === "READY" && <CaseLink kind="urgent" id={row.id} viewer="lawyer" />}
              <CancelUrgentDialog key={row.version}>
                <StepAction row={row} label="Confirm cancellation" operation="cancel" />
              </CancelUrgentDialog>
            </div>
          </aside>

          <section className="emergency-card emergency-trip-map" aria-label="Driver navigation map">
            {row.meeting ? (
              <CoordinationMap requestId={row.id} viewer="lawyer" meeting={meeting} initialLawyer={initialLawyer} tracking />
            ) : (
              <p>Client meeting pin is unavailable. Use live chat to coordinate the meeting point.</p>
            )}
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="emergency-stack">
      <UrgentLive request={{ requestId: row.id, version: row.version }} />
      <p style={{ margin: 0 }}>
        <Link href="/lawyer/urgent">← Back to driver console</Link>
      </p>
      <div className="emergency-columns">
        <div className="emergency-stack">
          <section className="emergency-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
              <span className="emergency-tag">
                {categoryLabel(row.category)} · {modeLabel(row.mode)}
              </span>
              <strong className="emergency-fee">{fee(row.quote.amountMinor)}</strong>
            </div>
            <div className="emergency-art-title"><h1 style={{ margin: "0.5rem 0 0.35rem" }}>Live {modeLabel(row.mode).toLowerCase()} session</h1><InteractiveLegalArt motif="messages" /></div>
            {row.situation && <p className="emergency-inset">{row.situation}</p>}
            <div className="emergency-actions">
              <StepAction row={row} label="Mark assistance completed" operation="progress" step="COMPLETED" />
              <CancelUrgentDialog key={row.version}>
                <StepAction row={row} label="Confirm cancellation" operation="cancel" />
              </CancelUrgentDialog>
            </div>
          </section>
          <section className="emergency-card">
            <CallPanel requestId={row.id} mode={row.mode === "PHONE" ? "voice" : "video"} />
          </section>
        </div>
        <aside className="emergency-stack">
          <section className="emergency-card">
            <UrgentLiveChat requestId={row.id} viewer="lawyer" title="Live chat with client" />
          </section>
          {row.handoff === "READY" && (
            <section className="emergency-card">
              <CaseLink kind="urgent" id={row.id} viewer="lawyer" />
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
