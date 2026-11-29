import Link from "next/link";
import { InteractiveLegalArt } from "@/components/workspace/workspace-heading-art";
import { ErrorState } from "@/components/shell";
import { History, VerificationStatus } from "@/components/verification/detail";
import { getVerification } from "@/lib/verification/api";
import type { Application } from "@/lib/verification/types";
import { OnboardingFrame } from "../onboarding/frame";

const descriptions = {
  DRAFT: "Continue your saved application and submit it when all requirements are complete.",
  SUBMITTED: "Your application is in the queue for manual verification.",
  UNDER_REVIEW: "The verification team is checking your professional details and uploaded documents.",
  CHANGES_REQUESTED: "Use the reviewer’s feedback below to update your application and submit it again.",
  REJECTED: "Read the reviewer’s decision and reason below.",
  APPROVED: "Your professional credentials have been approved. Open your application to activate professional access if needed.",
};

export default async function Page() {
  const result = await getVerification<Pick<Application, "state" | "history"> | null>(
    "/lawyer/verification-status?summary_only=true",
  );
  return <OnboardingFrame status><section className="dossier-card dossier-status">
    <p className="dossier-caption">Advocate verification</p>
    <div className="dossier-step-heading"><h1>Verification status</h1><InteractiveLegalArt motif="credentials" /></div>
    {"error" in result ? <ErrorState>Verification status could not be loaded. Reload to try again.</ErrorState>
      : !result.data ? <p>Start your professional application to begin verification.</p>
      : <><VerificationStatus state={result.data.state} /><p>{descriptions[result.data.state]}</p><History app={result.data} /></>}
    <nav className="dossier-actions" aria-label="Verification actions">
      <Link href="/lawyer/onboarding">{"data" in result && result.data?.state === "DRAFT" ? "Resume application" : "Open application"}</Link>
      {"data" in result && result.data?.state === "APPROVED" && <Link href="/lawyer/dashboard">Open lawyer dashboard</Link>}
    </nav>
  </section></OnboardingFrame>;
}
