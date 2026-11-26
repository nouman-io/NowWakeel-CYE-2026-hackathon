import Link from "next/link";
import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { getVerification } from "@/lib/verification/api";
import type { ClientVerification } from "@/lib/verification/client-types";

export default async function Page() {
  const queue = await getVerification<ClientVerification[]>("/admin/client-verifications");
  return <RoutePage title="Client verification" description="Review client identity applications before granting access.">
    {"error" in queue ? <ErrorState>Client verification queue unavailable.</ErrorState>
      : queue.data.length ? <ul>{queue.data.map((item) => <li key={item.id}>
        <Link href={`/admin/client-verifications/${item.id}`}>{item.legalName}</Link>
      </li>)}</ul> : <p>No client applications are waiting for review.</p>}
  </RoutePage>;
}
