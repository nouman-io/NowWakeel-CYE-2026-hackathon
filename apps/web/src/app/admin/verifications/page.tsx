import Link from "next/link";
import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { getVerification } from "@/lib/verification/api";
import type { VerificationSummary } from "@/lib/verification/types";

type Queue = { items: VerificationSummary[]; nextOffset: number | null };

export default async function Page({ searchParams }: { searchParams: Promise<{ offset?: string }> }) {
  const value = Number((await searchParams).offset ?? 0);
  const offset = Number.isSafeInteger(value) && value >= 0 && value <= 10000 ? value : 0;
  const result = await getVerification<Queue>(`/admin/verifications?offset=${offset}`);
  return <RoutePage title="Lawyer verification" description="Claim a submitted application to review its private evidence.">
    {"error" in result ? <ErrorState>Verification queue could not be loaded. Reload to try again.</ErrorState> :
      <>
        {result.data.items.length ? <div className="table-scroll" tabIndex={0} role="region" aria-label="Verification queue"><table>
          <caption>Verification queue</caption>
          <thead><tr><th scope="col">Application</th><th scope="col">Status</th><th scope="col">Submitted</th></tr></thead>
          <tbody>{result.data.items.map((app) => <tr key={app.id}>
            <td><Link href={`/admin/verifications/${app.id}`}>{app.id}</Link></td>
            <td>{app.state.replaceAll("_", " ").toLowerCase()}</td><td>{app.submittedAt?.slice(0, 10) ?? "—"}</td>
          </tr>)}</tbody>
        </table></div> : <p>No applications in this queue.</p>}
        {offset > 0 && <p><Link href={`/admin/verifications?offset=${Math.max(0, offset - 25)}`}>Previous page</Link></p>}
        {result.data.nextOffset !== null && <p><Link href={`/admin/verifications?offset=${result.data.nextOffset}`}>Next page</Link></p>}
      </>}
  </RoutePage>;
}
