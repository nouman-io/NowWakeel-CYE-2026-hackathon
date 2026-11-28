import Link from "next/link";
import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { VerificationQueue } from "@/components/verification/queue";
import { getVerification } from "@/lib/verification/api";
import type { VerificationSummary } from "@/lib/verification/types";
import styles from "@/components/verification/queue.module.css";

type Queue = { items: (VerificationSummary & { approvedAt?: string | null; legalName?: string | null })[]; nextOffset: number | null };
type Search = { offset?: string; approvedOffset?: string };
const href = "/admin/verifications";

function readOffset(value: string | undefined) {
  const offset = Number(value ?? 0);
  return Number.isSafeInteger(offset) && offset >= 0 && offset <= 10000 ? offset : 0;
}

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const query = await searchParams;
  const offsets = { offset: readOffset(query.offset), approvedOffset: readOffset(query.approvedOffset) };
  const [review, approved] = await Promise.all([
    getVerification<Queue>(`${href}?view=review&offset=${offsets.offset}`),
    getVerification<Queue>(`${href}?view=approved&offset=${offsets.approvedOffset}`),
  ]);

  function section(result: typeof review, key: keyof Search) {
    const isApproved = key === "approvedOffset";
    if ("error" in result) return <ErrorState>{isApproved ? "Approved applications could not be loaded." : "Incoming applications could not be loaded."}</ErrorState>;
    const offset = offsets[key];
    const next = result.data.nextOffset;
    const pageHref = (value: number) => `${href}?${new URLSearchParams({
      offset: String(key === "offset" ? value : offsets.offset),
      approvedOffset: String(isApproved ? value : offsets.approvedOffset),
    })}#${isApproved ? "approved-applications" : "incoming-applications"}`;
    return <>
      <VerificationQueue items={result.data.items} href={href} approved={isApproved} />
      {(offset > 0 || (next !== null && next <= 10000)) && <nav className={styles.pagination} aria-label={isApproved ? "Approved application pages" : "Incoming application pages"}>
        {offset > 0 && <Link href={pageHref(Math.max(0, offset - 25))}>Previous page</Link>}
        {next !== null && next <= 10000 && <Link href={pageHref(next)}>Next page</Link>}
      </nav>}
    </>;
  }

  return <RoutePage title="Lawyer verification" description="Claim incoming applications, review credentials, and track approval dates.">
    {section(review, "offset")}
    {section(approved, "approvedOffset")}
  </RoutePage>;
}
