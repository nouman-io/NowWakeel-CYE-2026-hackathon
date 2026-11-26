import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { SelectField, TextField } from "@/components/form-fields";
import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { requireUuid } from "@/lib/route-params";
import { getVerification } from "@/lib/verification/api";
import { decideClientVerification } from "@/lib/verification/client-actions";
import type { ClientVerification } from "@/lib/verification/client-types";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = requireUuid((await params).id);
  const result = await getVerification<ClientVerification & { cnic: string | null }>(`/admin/client-verifications/${id}`);
  return <RoutePage title="Review client identity" description="Compare the legal name and CNIC number with the card. Check that each attachment is readable, complete, and shows the selected side."
    links={[{ href: "/admin/client-verifications", label: "Back to client verification queue" }]}>
    {"error" in result ? <ErrorState>Application is unavailable.</ErrorState> : <>
      <h2>{result.data.legalName}</h2>
      <p>{result.data.state.replaceAll("_", " ")}</p>
      {result.data.state === "SUBMITTED" ? <>
        <p>CNIC <strong>{result.data.cnic}</strong></p>
        <ul>{(["front", "back"] as const).map((side) => <li key={side}>
          <Link href={`/api/client-verification-documents/${id}/${side}`} prefetch={false}>Download CNIC {side}</Link>
        </li>)}</ul>
        <p>Request replacements for any attachments you cannot read or verify.</p>
        <AuthForm label="Record client decision" action={decideClientVerification}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="version" value={result.data.version} />
          <SelectField name="decision" label="Decision" required options={[
            { value: "APPROVED", label: "Approve client" },
            { value: "CHANGES_REQUESTED", label: "Request corrections" },
            { value: "REJECTED", label: "Reject application" },
          ]} />
          <TextField name="reason" label="Review note visible to the client" maxLength={500} required />
        </AuthForm>
      </> : <p>{result.data.reason}</p>}
    </>}
  </RoutePage>;
}
