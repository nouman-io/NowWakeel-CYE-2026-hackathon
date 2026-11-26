import { redirect } from "next/navigation";
import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { VerificationStatus } from "@/components/verification/detail";
import { getVerification } from "@/lib/verification/api";
import type { Application } from "@/lib/verification/types";
import { getCatalog, type Offering, type Page as Results } from "@/lib/catalog/api";

export default async function Page() {
  const [result, services] = await Promise.all([
    getVerification<Application | null>("/lawyer/verification-status"),
    getCatalog<Results<Offering> & { demoPracticeAreas?: string[] }>("/lawyer/services", true),
  ]);
  if (services.data?.demoPracticeAreas) {
    return <RoutePage title="Lawyer dashboard" description="DEMO / TEST ACCOUNT · Development testing only" links={[
      { href: "/lawyer/services", label: "Demo services" },
      { href: "/lawyer/calendar", label: "Planned availability" },
      { href: "/lawyer/urgent", label: "Emergency requests and presence" },
    ]}><p>Professional verification status is unverified.</p></RoutePage>;
  }
  if ("data" in result && result.data?.state !== "APPROVED") redirect("/lawyer/verification");
  return <RoutePage title="Lawyer dashboard" description="Manage your approved professional access." links={[
    { href: "/lawyer/services", label: "Professional access" },
    { href: "/lawyer/verification", label: "Review verification status" },
  ]}>
    {"error" in result ? <ErrorState>Dashboard could not be loaded. Reload to try again.</ErrorState>
      : result.data && <VerificationStatus state={result.data.state} />}
  </RoutePage>;
}
