import type { Application, VerificationState } from "@/lib/verification/types";

const labels: Record<VerificationState, string> = {
  DRAFT: "Draft", SUBMITTED: "Submitted", UNDER_REVIEW: "Under review",
  APPROVED: "Approved", REJECTED: "Rejected", CHANGES_REQUESTED: "Changes requested",
};

export function VerificationStatus({ state }: { state: VerificationState }) {
  return <p><strong>Status:</strong> {labels[state]}</p>;
}

export function History({ app }: { app: Pick<Application, "history"> }) {
  return (
    <section>
      <h2>Review history</h2>
      {app.history.length ? <ol>{app.history.map((item) => (
        <li key={item.createdAt}><strong>{labels[item.decision]}</strong> · <time dateTime={item.createdAt}>{item.createdAt.slice(0, 10)}</time>
          <p>{item.reason}</p></li>
      ))}</ol> : <p>No review decisions yet.</p>}
    </section>
  );
}

export function ProfessionalDetails({ app, tableLabel }: { app: Application; tableLabel?: string }) {
  const p = app.profile;
  const c = app.credential;
  const fields = [
        ["Full legal name", p.fullName], ["Designation", p.designation?.replaceAll("_", " ")],
        ["Chamber address", p.chamberAddress], ["Chamber phone", p.chamberPhone], ["WhatsApp", p.whatsapp],
        ["Practice languages", p.languages?.join(", ")], ["Consultation modes", p.consultationModes?.join(", ")],
        ["High Court admission", c?.highCourtDate], ["Supreme Court admission", c?.supremeCourtDate],
        ["Bar membership", c?.barMembership], ["NTN", c?.ntn], ["Phone", p.contactPhone], ["City", p.city], ["Jurisdiction", p.jurisdiction],
        ["Experience", p.experienceYears], ["Experience details", p.experienceDetails],
        ["Practice areas", p.practiceAreas.join(", ")], ["Bar Council", c?.council],
        ["Enrollment number", c?.enrollmentNumber], ["Enrollment date", c?.enrollmentDate], ["Eligibility", c?.eligibility],
  ];
  if (tableLabel) return <table aria-labelledby={tableLabel}>
    <tbody>{fields.map(([label, value]) => <tr key={label}>
      <th scope="row">{label}</th><td>{value === "" ? "—" : value ?? "—"}</td>
    </tr>)}</tbody>
  </table>;
  return <dl>{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? "—"}</dd></div>)}</dl>;
}
