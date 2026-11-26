import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { InputField, SelectField, TextField } from "@/components/form-fields";
import { PakistanLocationFields } from "@/components/pakistan-location-fields";
import { activateProfile, claimApplication, decideApplication, saveApplication, startApplication,
  submitApplication, uploadEvidence } from "@/lib/verification/actions";
import { evidence, requiredEvidence, type Application, type VerificationSummary } from "@/lib/verification/types";

function Reference({ app }: { app: VerificationSummary }) {
  return <><input type="hidden" name="id" value={app.id} /><input type="hidden" name="version" value={app.version} /></>;
}

export function DraftStart() {
  return <AuthForm label="Start application" action={startApplication}>{null}</AuthForm>;
}

export function ApplicationForm({ app, stage, areas = [] }: {
  app: Application; stage: "profile" | "credentials" | "practice"; areas?: string[];
}) {
  const p = app.profile;
  const c = app.credential;
  return <AuthForm label="Save draft" action={saveApplication}>
    <Reference app={app} />
    {stage === "profile" && <>
      <InputField label="Full legal name" name="fullName" defaultValue={p.fullName ?? ""} maxLength={120} />
      <SelectField label="Professional designation" name="designation" defaultValue={p.designation ?? ""} options={[
        { value: "DISTRICT", label: "Advocate, district and lower courts" },
        { value: "HIGH_COURT", label: "Advocate High Court" },
        { value: "SUPREME_COURT", label: "Advocate Supreme Court" },
      ]} />
      <InputField label="Mobile contact" name="contactPhone" type="tel" defaultValue={p.contactPhone ?? ""} maxLength={25} />
      <PakistanLocationFields initialCity={p.city ?? ""} />
      <InputField label="Chamber address" name="chamberAddress" defaultValue={p.chamberAddress ?? ""} maxLength={1000} />
      <InputField label="Chamber direct line" name="chamberPhone" type="tel" defaultValue={p.chamberPhone ?? ""} maxLength={25} />
      <InputField label="Professional WhatsApp" name="whatsapp" type="tel" defaultValue={p.whatsapp ?? ""} maxLength={25} />
      <Choices name="languages" label="Practice languages" values={["English", "Urdu", "Punjabi", "Sindhi", "Pashto", "Balochi", "Saraiki"].map((value) => [value, value])} selected={p.languages} />
    </>}
    {stage === "credentials" && <>
      <SelectField label="Licensing Bar Council" name="council" defaultValue={c?.council ?? ""} options={
        [...new Set(["Punjab Bar Council", "Pakistan Bar Council", "Sindh Bar Council", "Khyber Pakhtunkhwa Bar Council",
          "Balochistan Bar Council", "Islamabad Bar Council", ...(c ? [c.council] : [])])].map((value) => ({ value, label: value }))
      } />
      <InputField label="Enrollment / sanad number" name="enrollmentNumber" defaultValue={c?.enrollmentNumber ?? ""} maxLength={120} />
      <InputField label="Lower court enrollment date" name="enrollmentDate" type="date" defaultValue={c?.enrollmentDate ?? ""} />
      <InputField label="High Court admission date (if applicable)" name="highCourtDate" type="date" defaultValue={c?.highCourtDate ?? ""} />
      <InputField label="Supreme Court admission date (if applicable)" name="supremeCourtDate" type="date" defaultValue={c?.supremeCourtDate ?? ""} />
      <InputField label="Primary bench / seat" name="jurisdiction" defaultValue={p.jurisdiction ?? ""} maxLength={120} />
      <InputField label="Bar Association membership number (optional)" name="barMembership" defaultValue={c?.barMembership ?? ""} maxLength={120} />
      <InputField label="FBR national tax number (optional)" name="ntn" defaultValue={c?.ntn ?? ""} maxLength={9} />
      <SelectField label="Professional eligibility" name="eligibility" defaultValue={c?.eligibility ?? ""} options={[
        { value: "ACTIVE", label: "I affirm my license is active and in good standing" },
        { value: "INACTIVE", label: "Inactive" }, { value: "RESTRICTED", label: "Restricted" },
      ]} />
    </>}
    {stage === "practice" && <>
      {areas.length > 0 && <Choices name="practiceAreas" label="Practice areas (choose up to 10)" values={
        [...new Set([...areas, ...p.practiceAreas])].map((value) => [value, value])
      } selected={p.practiceAreas} />}
      <InputField label="Years of active practice" name="experienceYears" type="number" min={0} max={80} defaultValue={p.experienceYears ?? ""} />
      <TextField label="Professional biography" name="experienceDetails" defaultValue={p.experienceDetails ?? ""} maxLength={1000} />
      <Choices name="consultationModes" label="Intended consultation modes" values={[
        ["IN_PERSON", "In-chamber"], ["VIDEO", "Video"], ["PHONE", "Phone"], ["URGENT", "Urgent assistance"],
      ]} selected={p.consultationModes} />
    </>}
  </AuthForm>;
}

function Choices({ name, label, values, selected }: { name: string; label: string; values: [string, string][]; selected: string[] | null }) {
  return <fieldset><legend>{label}</legend>
    <input type="hidden" name={`edit-${name}`} />
    <div className="dossier-choices">{values.map(([value, text]) => <label key={value}>
      <input type="checkbox" name={name} value={value} defaultChecked={selected?.includes(value)} /> {text}
    </label>)}</div>
  </fieldset>;
}

export function DocumentLinks({ app }: { app: Application }) {
  return <>
    <h2>Uploaded evidence</h2>
    {app.documents.length ? <ul>{app.documents.map((doc) => (
      <li key={doc.id}><a href={`/api/verification-documents/${doc.id}`}>{evidence[doc.kind]}</a>{doc.size === 0 && " (0 bytes)"}</li>
    ))}</ul> : <p>No documents have been uploaded.</p>}
  </>;
}

export function EvidenceForms({ app }: { app: Application }) {
  const superior = app.profile.designation === "HIGH_COURT" || app.profile.designation === "SUPREME_COURT";
  return <div className="dossier-evidence">
    {(Object.keys(evidence) as (keyof typeof evidence)[]).filter((kind) => kind !== "IDENTITY").map((kind) => {
      const label = evidence[kind];
      const doc = app.documents.find((item) => item.kind === kind);
      const portrait = kind === "PROFESSIONAL_PORTRAIT";
      const required = requiredEvidence.some((item) => item === kind) || (superior && kind === "SUPERIOR_COURT_SANAD");
      return <article key={kind}>
        <p className="dossier-caption">{required ? "Required" : kind === "SUPERIOR_COURT_SANAD" ? "Required for superior court advocates" : "Optional supporting evidence"}</p>
        <h2>{label}</h2>
        <p>{portrait ? "Use a recent professional photo. JPEG or PNG up to 5 MiB." : "Upload a legible PDF, JPEG or PNG, up to 20 MiB."}</p>
        {doc && <p><a href={`/api/verification-documents/${doc.id}`}>Download current file</a> · {doc.size === 0 ? "0 bytes" : `${Math.ceil(doc.size / 1024)} KB`}</p>}
        <AuthForm label={doc ? `Replace ${label}` : `Upload ${label}`} action={uploadEvidence}>
          <Reference app={app} /><input type="hidden" name="kind" value={kind} />
          <InputField label={`Choose file for ${label}`} name="document" type="file" accept={portrait ? "image/jpeg,image/png" : "application/pdf,image/jpeg,image/png"} required />
        </AuthForm>
      </article>;
    })}
  </div>;
}

export function SubmitForm({ app }: { app: Application }) {
  return <AuthForm label="Submit for manual review" action={submitApplication}>
    <Reference app={app} />
    <label className="dossier-declaration"><input type="checkbox" name="attested" required />
      <span>I declare that my details and documents are accurate, current and belong to me. I authorize WakeelNow to review my application and confirm my professional credentials.</span>
    </label>
  </AuthForm>;
}

export function ClaimForm({ app }: { app: VerificationSummary }) {
  return <AuthForm label="Claim review" action={claimApplication}><Reference app={app} /></AuthForm>;
}

export function DecisionForm({ app }: { app: Application }) {
  return <AuthForm label="Record decision" action={decideApplication}>
    <Reference app={app} />
    <SelectField name="decision" label="Decision" required options={[
      { value: "APPROVED", label: "Approve" }, { value: "REJECTED", label: "Reject" },
      { value: "CHANGES_REQUESTED", label: "Request corrections" },
    ]} />
    <TextField name="reason" label="Decision reason" maxLength={500} required />
  </AuthForm>;
}

export function ActivationForm() {
  return <AuthForm label="Activate professional access" action={activateProfile}>
    <p>You can activate access once verification is approved. Service listings are handled separately.</p>
  </AuthForm>;
}

export function StatusLink() {
  return <p><Link href="/lawyer/verification">View verification status</Link></p>;
}
