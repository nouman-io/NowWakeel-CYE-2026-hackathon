import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { History, VerificationStatus } from "@/components/verification/detail";
import { getVerification } from "@/lib/verification/api";
import type { Application } from "@/lib/verification/types";

export default async function Page() {
  const result = await getVerification<Pick<Application, "state" | "history"> | null>(
    "/lawyer/verification-status?summary_only=true",
  );
  const approved = "data" in result && result.data?.state === "APPROVED";
  return <RoutePage title="Verification status" description="Check your submission and review decisions." links={[
    { href: "/lawyer/onboarding", label: "Open application" },
    ...(approved ? [{ href: "/lawyer/dashboard", label: "Open approved lawyer dashboard" }] : []),
  ]}>
    {"error" in result ? <ErrorState>Verification status could not be loaded. Reload to try again.</ErrorState>
      : !result.data ? <p>No application started yet.</p>
      : <><VerificationStatus state={result.data.state} /><History app={result.data} /></>}
  </RoutePage>;
}
