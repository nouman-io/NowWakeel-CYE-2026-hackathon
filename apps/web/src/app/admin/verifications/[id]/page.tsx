import Link from "next/link";
import { ErrorState } from "@/components/shell";
import { WorkspaceIcon } from "@/components/workspace/icons";
import { WorkspaceHeadingArt } from "@/components/workspace/workspace-heading-art";
import { ClaimForm, DecisionForm } from "@/components/verification/forms";
import { History, ProfessionalDetails, VerificationStatus } from "@/components/verification/detail";
import { getVerification } from "@/lib/verification/api";
import type { Application, VerificationSummary } from "@/lib/verification/types";
import { evidence } from "@/lib/verification/types";
import { requireUuid } from "@/lib/route-params";
import styles from "./review.module.css";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = requireUuid((await params).id);
  const result = await getVerification<Application | VerificationSummary>(`/admin/verifications/${id}`);
  return (
    <section className={styles.page} aria-labelledby="verification-title">
      <Link className={styles.back} href={"data" in result && result.data.state === "APPROVED" ? "/admin/verifications#approved-applications" : "/admin/verifications"}>
        <WorkspaceIcon name="arrow" /> Back to verification queue
      </Link>
      <header className={styles.heading} data-workspace-heading>
        <div>
          <h1 id="verification-title">Verification application</h1>
          <p>Compare the applicant’s details with the uploaded evidence.</p>
        </div>
        {"data" in result && <div className={styles.status} data-state={result.data.state}>
          <WorkspaceIcon name="shield" />
          <VerificationStatus state={result.data.state} />
        </div>}
        <WorkspaceHeadingArt />
      </header>
      {"error" in result ? <ErrorState>This application is unavailable or outside your assigned reviews.</ErrorState>
        : <Review app={result.data} />}
    </section>
  );
}

function Review({ app }: { app: Application | VerificationSummary }) {
  return <>
    {app.state === "SUBMITTED" && <section className={styles.card} aria-labelledby="claim-title">
      <h2 id="claim-title">Review assignment</h2>
      <ClaimForm app={app} />
    </section>}
    {"profile" in app && <div className={styles.columns}>
      <section className={`${styles.card} ${styles.details}`} aria-labelledby="applicant-title">
        <h2 id="applicant-title"><WorkspaceIcon name="user" /> Applicant details</h2>
        <ProfessionalDetails app={app} tableLabel="applicant-title" />
      </section>
      <div className={styles.sidebar}>
        {(app.state === "UNDER_REVIEW" || app.state === "APPROVED") &&
          <section className={`${styles.card} ${styles.evidence}`} aria-labelledby="lawyer-evidence-heading">
            <h2 id="lawyer-evidence-heading"><WorkspaceIcon name="folder" /> Uploaded evidence</h2>
            {app.documents.length ? <ul>{app.documents.map(doc => <li key={doc.id}>
              <span>{evidence[doc.kind]}{doc.size === 0 && " (0 bytes)"}</span>
              <a href={`/api/verification-documents/${doc.id}?view=inline`} target="_blank" rel="noopener noreferrer"
                aria-label={`View ${evidence[doc.kind]} (opens in a new tab)`}>View document <WorkspaceIcon name="external" /></a>
            </li>)}</ul> : <p>No documents have been uploaded.</p>}
          </section>}
        {app.state === "UNDER_REVIEW" &&
          <section className={styles.card} aria-labelledby="decision-title">
            <h2 id="decision-title"><WorkspaceIcon name="clipboard" /> Review decision</h2>
            <p>Check that each document is readable, complete, and in the correct slot. Request a replacement for any document you cannot verify.</p>
            <DecisionForm app={app} />
          </section>}
        <div className={`${styles.card} ${styles.history}`}><History app={app} /></div>
      </div>
    </div>}
  </>;
}
