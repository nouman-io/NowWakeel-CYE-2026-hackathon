import Link from "next/link";
import { AuthIcon } from "@/components/auth-icon";
import { InteractiveLegalArt } from "@/components/workspace/workspace-heading-art";
import { ErrorState } from "@/components/shell";
import { ActivationForm, ApplicationForm, DocumentLinks, DraftStart, EvidenceForms, SubmitForm } from "@/components/verification/forms";
import { History, ProfessionalDetails } from "@/components/verification/detail";
import { getCatalog, type Area, type Page as Results } from "@/lib/catalog/api";
import { getVerification } from "@/lib/verification/api";
import { evidence, requiredEvidence, type Application } from "@/lib/verification/types";
import { OnboardingFrame } from "./frame";

const stages = [
  ["profile", "Professional profile", "Enter your legal name, chamber and practice location as they appear in your records."],
  ["credentials", "Bar enrollment", "Add your licensing council, enrollment details and the courts you are admitted to."],
  ["documents", "Verification documents", "Upload legible copies with all edges, seals and signatures visible."],
  ["practice", "Practice areas", "Choose your areas of practice and describe your experience and consultation preferences."],
  ["review", "Review and submit", "Check the saved application and sign the declaration before sending it for manual review."],
] as const;

const stepHref = (step: string) => "/lawyer/onboarding?step=" + step;

function requirements(app: Application) {
  const p = app.profile;
  const c = app.credential;
  const superior = p.designation === "HIGH_COURT" || p.designation === "SUPREME_COURT";
  const documentTypes = superior ? [...requiredEvidence, "SUPERIOR_COURT_SANAD" as const] : requiredEvidence;
  const missingDocuments = documentTypes.filter((kind) => !app.documents.some((doc) => doc.kind === kind));
  const dates = [c?.enrollmentDate, c?.highCourtDate, c?.supremeCourtDate].filter((date): date is string => Boolean(date));
  const fields = (items: [string, unknown][]) => items.filter(([, value]) => !value).map(([label]) => label);
  return {
    count: documentTypes.length - missingDocuments.length,
    total: documentTypes.length,
    missing: {
      profile: fields([["Legal name", p.fullName], ["Designation", p.designation], ["Mobile contact", p.contactPhone], ["Practice location", p.city],
        ["Chamber address", p.chamberAddress], ["Chamber direct line", p.chamberPhone], ["Professional WhatsApp", p.whatsapp], ["Practice languages", p.languages?.length]]),
      credentials: fields([["Bar enrollment details", c], ["Primary bench or seat", p.jurisdiction], ["Active professional eligibility", c?.eligibility === "ACTIVE"],
        ["High Court admission date", !superior || c?.highCourtDate], ["Supreme Court admission date", p.designation !== "SUPREME_COURT" || c?.supremeCourtDate],
        ["Admission dates in chronological order", dates.every((date, index) => index === 0 || dates[index - 1] <= date)]]),
      documents: missingDocuments.map((kind) => evidence[kind]),
      practice: fields([["Practice areas", p.practiceAreas.length], ["Years of practice", p.experienceYears !== null],
        ["Professional biography", p.experienceDetails], ["Intended consultation modes", p.consultationModes?.length]]),
    },
  };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ step?: string }> }) {
  const [{ step }, result] = await Promise.all([searchParams, getVerification<Application | null>("/lawyer/applications/me")]);
  return <OnboardingFrame>
    {"error" in result ? <ErrorState>Application could not be loaded. Reload to try again.</ErrorState>
      : !result.data ? <div className="dossier-intro">
        <section className="dossier-card">
          <p className="dossier-caption">Advocate onboarding</p>
          <div className="dossier-step-heading"><h1>Your expertise. A greater reach.</h1><InteractiveLegalArt motif="advocate" /></div>
          <p>Build your professional presence and connect with clients who need your expertise.</p>
          <DraftStart />
        </section>
        <aside className="dossier-card">
          <AuthIcon name="shield" />
          <h2>Before you begin</h2>
          <p>Have your portrait, both sides of your CNIC, enrollment certificate and current Bar Association card ready. High Court and Supreme Court advocates also need their superior court sanad.</p>
          <p>Review is manual. Service setup and availability follow approval and activation.</p>
        </aside>
      </div> : <ApplicationContent app={result.data} step={step} />}
  </OnboardingFrame>;
}

async function ApplicationContent({ app, step }: { app: Application; step?: string }) {
  if (app.state !== "DRAFT" && app.state !== "CHANGES_REQUESTED") {
    const title = app.state === "APPROVED" ? "Your professional application is approved"
      : app.state === "REJECTED" ? "Your application was rejected"
      : app.state === "UNDER_REVIEW" ? "Your application is under review" : "Your application is queued for review";
    return <section className="dossier-card dossier-status">
      <p className="dossier-caption">Advocate verification</p>
      <div className="dossier-step-heading"><h1>{title}</h1><InteractiveLegalArt motif="credentials" /></div>
      <p>Application reference <strong>{app.id}</strong></p>
      {app.submittedAt && <p>Submitted <time dateTime={app.submittedAt}>{app.submittedAt.slice(0, 10)}</time></p>}
      {app.state === "APPROVED" && !app.profile.servicesActive && <ActivationForm />}
      {app.state === "APPROVED" && <p><Link href="/lawyer/services">Configure services and fees</Link></p>}
      <History app={app} />
      <details><summary>View submitted application</summary><ProfessionalDetails app={app} /><DocumentLinks app={app} /></details>
    </section>;
  }

  const current = stages.find(([key]) => key === step) ?? stages[0];
  const index = stages.indexOf(current);
  const [key, title, description] = current;
  const catalog = key === "practice" ? await getCatalog<Results<Area>>("/practice-areas") : null;
  const areas = catalog?.data?.items.map((item) => item.name) ?? [];
  const { count, total, missing } = requirements(app);
  return <>
    {app.state === "CHANGES_REQUESTED" && <section className="dossier-card dossier-status">
      <p className="dossier-caption">Corrections required</p>
      <h2>Your application needs an update</h2><History app={app} />
    </section>}
    <div className="dossier-columns">
      <aside className="dossier-rail">
        <nav aria-label="Advocate enrollment stages" className="dossier-steps">
          {stages.map(([id, label], i) => {
            const complete = id !== "review" && !missing[id].length;
            return <Link key={id} href={stepHref(id)} aria-current={id === key ? "step" : undefined}>
              <span aria-hidden="true">{complete ? "✓" : i + 1}</span>
              <span className="dossier-step-label">{label}{complete && <span className="dossier-sr-only"> complete</span>}</span>
            </Link>;
          })}
        </nav>
        <div className="dossier-guidance">
          <label htmlFor="evidence-progress">{count} of {total} required files uploaded</label>
          <progress id="evidence-progress" value={count} max={total} />
          <p>Save each section before leaving. Uploaded files are available to the verification team for manual review.</p>
        </div>
      </aside>
      <section className="dossier-card">
        <div className="dossier-step-heading">
          <div><p className="dossier-caption">Step {index + 1} of {stages.length}</p>
            <h1>{title}</h1><p>{description}</p></div>
          <InteractiveLegalArt motif={(({ profile: "profile", credentials: "credentials", documents: "case-file", practice: "law-book", review: "agreement" }) as const)[key]} />
        </div>
        {key === "documents" ? <EvidenceForms app={app} /> : key === "review" ? <>
          <ul className="dossier-review">{stages.slice(0, 4).map(([id, label]) => {
            if (id === "review") return null;
            return <li key={id}>
              <div><strong>{label}</strong><p>{missing[id].length ? "Still needed: " + missing[id].join(", ") : "Complete"}</p></div>
              <Link href={stepHref(id)}>Edit {label.toLowerCase()}</Link>
            </li>;
          })}</ul>
          <details><summary>View saved information and files</summary><ProfessionalDetails app={app} /><DocumentLinks app={app} /></details>
          <SubmitForm app={app} />
        </> : <>
          {catalog && !areas.length && <ErrorState>The practice catalog is unavailable. Reload to try again.</ErrorState>}
          <ApplicationForm key={key} app={app} stage={key} areas={areas} next={stepHref(stages[index + 1][0])} />
        </>}
        <nav aria-label="Enrollment navigation" className="dossier-pagination">
          {index > 0 && <Link href={stepHref(stages[index - 1][0])}>Back</Link>}
          {key === "documents" && <Link href={stepHref("practice")}>Continue to practice areas</Link>}
        </nav>
      </section>
    </div>
  </>;
}
