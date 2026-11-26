import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { ClaimForm, DecisionForm, DocumentLinks } from "@/components/verification/forms";
import { History, ProfessionalDetails, VerificationStatus } from "@/components/verification/detail";
import { getVerification } from "@/lib/verification/api";
import type { Application, VerificationSummary } from "@/lib/verification/types";
import { requireUuid } from "@/lib/route-params";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = requireUuid((await params).id);
  const result = await getVerification<Application | VerificationSummary>(`/admin/verifications/${id}`);
  return <RoutePage title="Verification application" description="Check that each attachment is readable, complete, and belongs in its listed slot. Compare the applicant’s details with the uploaded evidence." links={[
    { href: "/admin/verifications", label: "Back to verification queue" },
  ]}>
    {"error" in result ? <ErrorState>This application is unavailable or outside your assigned reviews.</ErrorState>
      : <Review app={result.data} />}
  </RoutePage>;
}

function Review({ app }: { app: Application | VerificationSummary }) {
  return <>
    <VerificationStatus state={app.state} />
    {app.state === "SUBMITTED" && <ClaimForm app={app} />}
    {"profile" in app && <>
      <ProfessionalDetails app={app} />
      {app.state === "UNDER_REVIEW" && <><DocumentLinks app={app} />
        <p>Request replacements for any attachments you cannot read or verify.</p>
        <DecisionForm app={app} /></>}
      <History app={app} />
    </>}
  </>;
}
