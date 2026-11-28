import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { VerificationQueue } from "@/components/verification/queue";
import { getVerification } from "@/lib/verification/api";
import type { ClientVerification } from "@/lib/verification/client-types";

export default async function Page() {
  const href = "/admin/client-verifications";
  const [pending, approved] = await Promise.all([
    getVerification<ClientVerification[]>(href),
    getVerification<ClientVerification[]>(`${href}?view=approved`),
  ]);
  return <RoutePage title="Client verification" description="Review incoming identity submissions and see when clients were approved.">
    {"error" in pending ? <ErrorState>Incoming client requests could not be loaded.</ErrorState>
      : <VerificationQueue items={pending.data} href={href} />}
    {"error" in approved ? <ErrorState>Approved client applications could not be loaded.</ErrorState>
      : <VerificationQueue items={approved.data} href={href} approved />}
  </RoutePage>;
}
