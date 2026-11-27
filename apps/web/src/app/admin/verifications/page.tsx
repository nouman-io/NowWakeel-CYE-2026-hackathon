import Link from "next/link";
import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { WorkspaceIcon } from "@/components/workspace/icons";
import { getVerification } from "@/lib/verification/api";
import type { VerificationSummary } from "@/lib/verification/types";
import styles from "./queue.module.css";

type Queue = { items: VerificationSummary[]; nextOffset: number | null };

export default async function Page({ searchParams }: { searchParams: Promise<{ offset?: string }> }) {
  const value = Number((await searchParams).offset ?? 0);
  const offset = Number.isSafeInteger(value) && value >= 0 && value <= 10000 ? value : 0;
  const result = await getVerification<Queue>(`/admin/verifications?offset=${offset}`);
  return <RoutePage title="Lawyer verification" description="Claim a submitted application to review its private evidence.">
    {"error" in result ? <ErrorState>Verification queue could not be loaded. Reload to try again.</ErrorState> :
      <section className={styles.queue} aria-labelledby="verification-queue">
        <header className={styles.heading}>
          <span className={styles.icon}><WorkspaceIcon name="shield" /></span>
          <h2 id="verification-queue">Verification queue</h2>
          <span className={styles.count}>{result.data.items.length} shown</span>
        </header>
        {result.data.items.length ? <div className="table-scroll" tabIndex={0} role="region" aria-labelledby="verification-queue"><table aria-labelledby="verification-queue">
          <thead><tr><th scope="col">Application</th><th scope="col">Status</th><th scope="col">Submitted</th></tr></thead>
          <tbody>{result.data.items.map((app) => <tr key={app.id}>
            <td><Link className={styles.reference} href={`/admin/verifications/${app.id}`}>{app.id}<WorkspaceIcon name="arrow" /></Link></td>
            <td><span className={styles.state} data-state={app.state}>{app.state.replaceAll("_", " ").toLowerCase()}</span></td>
            <td>{app.submittedAt ? <time dateTime={app.submittedAt}>{app.submittedAt.slice(0, 10)}</time> : "—"}</td>
          </tr>)}</tbody>
        </table></div> : <p className={styles.empty}>No applications in this queue.</p>}
        {(offset > 0 || result.data.nextOffset !== null) && <nav className={styles.pagination} aria-label="Verification queue pages">
          {offset > 0 && <Link href={`/admin/verifications?offset=${Math.max(0, offset - 25)}`}>Previous page</Link>}
          {result.data.nextOffset !== null && <Link href={`/admin/verifications?offset=${result.data.nextOffset}`}>Next page</Link>}
        </nav>}
      </section>}
  </RoutePage>;
}
