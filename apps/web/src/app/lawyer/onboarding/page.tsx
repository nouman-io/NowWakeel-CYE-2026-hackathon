import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { ErrorState } from "@/components/shell";
import { ActivationForm, ApplicationForm, DocumentLinks, DraftStart, EvidenceForms, SubmitForm } from "@/components/verification/forms";
import { History, ProfessionalDetails } from "@/components/verification/detail";
import { getCatalog, type Area, type Page as Results } from "@/lib/catalog/api";
import { getVerification } from "@/lib/verification/api";
import { requiredEvidence, type Application } from "@/lib/verification/types";
import "./dossier.css";

const stages = [
  ["profile", "Professional profile", "Enter your name, chamber and practice location as recorded on your professional credentials."],
  ["credentials", "Bar enrollment", "Provide your licensing council, sanad number, court admissions and current standing."],
  ["documents", "Evidence docket", "Upload clear copies with all edges, seals and signatures visible. The verification team reviews your evidence privately."],
  ["practice", "Practice disciplines", "Select your areas of practice and tell clients how you intend to offer consultations."],
  ["review", "Review and declaration", "Review the saved information and uploaded evidence before submitting for manual verification."],
] as const;

export default async function Page({ searchParams }: { searchParams: Promise<{ step?: string }> }) {
  const [{ step }, result] = await Promise.all([
    searchParams, getVerification<Application | null>("/lawyer/applications/me"),
  ]);
  return <div className="advocate-dossier">
    <header className="dossier-header"><div className="dossier-brand"><BrandLogo /><span>Advocate portal</span></div><Link href="/lawyer/verification">Verification status</Link></header>
    {"error" in result ? <ErrorState>Application could not be loaded. Reload to try again.</ErrorState>
      : !result.data ? <div className="dossier-card">
        <p className="dossier-caption">Professional enrollment</p>
        <h1>Register as an advocate</h1>
        <p>Prepare your professional portrait, CNIC front and back, enrollment certificate and current Bar Association card. High Court and Supreme Court advocates also need their superior court sanad.</p>
        <DraftStart />
      </div> : <ApplicationContent app={result.data} step={step} />}
  </div>;
}

async function ApplicationContent({ app, step }: { app: Application; step?: string }) {
  if (app.state !== "DRAFT" && app.state !== "CHANGES_REQUESTED") {
    const title = app.state === "APPROVED" ? "Your professional application is approved"
      : app.state === "REJECTED" ? "Your application was rejected"
      : app.state === "UNDER_REVIEW" ? "Your application is under review" : "Your application is queued for review";
    return <div className="dossier-card dossier-status">
      <p className="dossier-caption">Advocate verification</p>
      <h1>{title}</h1>
      <p>Application reference <strong>{app.id}</strong></p>
      {app.submittedAt && <p>Submitted <time dateTime={app.submittedAt}>{app.submittedAt.slice(0, 10)}</time></p>}
      {app.state === "APPROVED" && !app.profile.servicesActive && <ActivationForm />}
      {app.state === "APPROVED" && <p><Link href="/lawyer/services">Configure services and fees</Link></p>}
      <details><summary>View submitted dossier</summary><ProfessionalDetails app={app} /><DocumentLinks app={app} /></details>
      <History app={app} />
    </div>;
  }

  const current = stages.find(([key]) => key === step) ?? stages[0];
  const index = stages.indexOf(current);
  const [key, title, description] = current;
  const catalog = key === "practice" ? await getCatalog<Results<Area>>("/practice-areas") : null;
  const areas = catalog?.data?.items.map((item) => item.name) ?? [];
  const mandatory: string[] = [...requiredEvidence];
  if (app.profile.designation === "HIGH_COURT" || app.profile.designation === "SUPREME_COURT") mandatory.push("SUPERIOR_COURT_SANAD");
  const count = mandatory.filter((kind) => app.documents.some((doc) => doc.kind === kind)).length;
  return <>
    <nav aria-label="Advocate enrollment stages" className="dossier-steps">
      {stages.map(([id, label], i) => <Link key={id} href={`?step=${id}`} aria-current={id === key ? "step" : undefined}>
        <span>{i + 1}</span>{label}</Link>)}
    </nav>
    {app.state === "CHANGES_REQUESTED" && <div className="dossier-card">
      <p className="dossier-caption">Corrections required</p>
      <h2>Your application needs an update</h2><History app={app} />
    </div>}
    <div className="dossier-columns">
      <div className="dossier-card">
        <p className="dossier-caption">Enrollment · Step {index + 1} of {stages.length}</p>
        <h1>{title}</h1><p>{description}</p>
        {key === "documents" ? <EvidenceForms app={app} /> : key === "review" ? <>
          <ProfessionalDetails app={app} /><DocumentLinks app={app} /><SubmitForm app={app} />
        </> : <>
          {catalog && !areas.length && <ErrorState>The practice catalog is unavailable. Reload to try again.</ErrorState>}
          <ApplicationForm key={key} app={app} stage={key} areas={areas} />
        </>}
        <nav aria-label="Enrollment navigation" className="dossier-pagination">
          {index > 0 && <Link href={`?step=${stages[index - 1][0]}`}>Back to {stages[index - 1][1]}</Link>}
          {index < stages.length - 1 && <Link href={`?step=${stages[index + 1][0]}`}>Continue to {stages[index + 1][1]} →</Link>}
        </nav>
      </div>
      <aside className="dossier-card">
        <p className="dossier-caption">Verification checklist</p><h2>{count} of {mandatory.length} required files</h2>
        <progress aria-label="Required documents uploaded" value={count} max={mandatory.length} />
        <p>Drafts stay available in the advocate portal. Save each section before continuing.</p>
        <p>Public listing and booking access require manual approval and activation.</p>
      </aside>
    </div>
  </>;
}
