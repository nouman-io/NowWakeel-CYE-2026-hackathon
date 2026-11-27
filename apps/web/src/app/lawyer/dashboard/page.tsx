import { redirect } from "next/navigation";
import { Suspense } from "react";
import Loading from "../loading";
import { ActivityPanel } from "@/components/workspace/dashboard-controls";
import { DashboardLower, DashboardMetrics, DashboardNotice, ServiceCards, WorkspaceDashboard } from "@/components/workspace/dashboard";
import { prefix, type Booking } from "@/features/non-emergency/booking";
import type { Summary } from "@/features/emergency/api";
import { getVerification } from "@/lib/verification/api";
import type { Application } from "@/lib/verification/types";
import { getCatalog, type Offering, type Page as Results } from "@/lib/catalog/api";

const planned = "/lawyer/requests";
const urgent = "/lawyer/urgent";
const servicesHref = "/lawyer/services";
const verification = "/lawyer/verification";

function pageCount(result: Results<unknown> | null) {
  return result ? `${result.items.length}${result.nextOffset === null ? "" : "+"}` : "—";
}

function activity(items: { id: string; state: string }[] | undefined, base: string, title: string) {
  return items?.slice(0, 5).map(({ id, state }) => ({
    href: `${base}/${id}`, title: `${title} · ${id.slice(0, 8)}`, state: state.toLowerCase().replaceAll("_", " "),
  })) ?? null;
}

export default async function Page() {
  const requests = Promise.all([
    getCatalog<Results<Booking>>(`${prefix}/requests?view=lawyer&offset=0`, true),
    getCatalog<Results<Summary>>("/emergency/requests?view=lawyer&offset=0", true),
  ]).catch(() => [{ data: null }, { data: null }] as const);
  const [result, services] = await Promise.all([
    getVerification<Pick<Application, "state"> | null>("/lawyer/verification-status?summary_only=true"),
    getCatalog<Results<Offering> & { demoPracticeAreas?: string[] | null }>("/lawyer/services", true),
  ]);
  const demo = Boolean(services.data?.demoPracticeAreas);
  if (!demo && "data" in result && result.data?.state !== "APPROVED") redirect(verification);
  return (
    <WorkspaceDashboard role="lawyer" title="Welcome to your practice." description="Manage your legal services, client requests, and availability from one workspace.">
      {demo ? <DashboardNotice>Demo account · Professional verification is unverified.</DashboardNotice>
        : "error" in result && <DashboardNotice error>Verification status could not be loaded. Refresh to try again.</DashboardNotice>}
      <ServiceCards items={[
        { tag: "Planned consultations", title: <>Manage your<br />legal practice.</>, description: "Publish your services and manage your consultation availability.", href: servicesHref, label: "Manage services", icon: "briefcase", artwork: "planned" },
        { tag: "Urgent assistance", title: <>Be available when<br />it matters.</>, description: "Manage your emergency availability and review assigned urgent requests.", href: urgent, label: "Open urgent workspace", icon: "siren", artwork: "urgent" },
      ]} />
      <Suspense fallback={<Loading />}>
        <PracticeActivity requests={requests} services={services.data} verificationLabel={demo ? "Demo" : "error" in result ? "—" : "Approved"} />
      </Suspense>
    </WorkspaceDashboard>
  );
}

async function PracticeActivity({ requests, services, verificationLabel }: {
  requests: Promise<readonly [
    { data: Results<Booking> | null },
    { data: Results<Summary> | null },
  ]>;
  services: Results<Offering> | null;
  verificationLabel: string;
}) {
  const [plannedRequests, urgentRequests] = await requests;

  return <>
      <DashboardMetrics items={[
        { label: "Services", icon: "briefcase", value: pageCount(services), href: servicesHref, action: "View services" },
        { label: "Planned requests", icon: "clipboard", value: pageCount(plannedRequests.data), href: planned, action: "View requests" },
        { label: "Urgent requests", icon: "siren", value: pageCount(urgentRequests.data), href: urgent, action: "View requests" },
        { label: "Verification", icon: "shield", value: verificationLabel, href: verification, action: "View status" },
      ]} />
      <DashboardLower actions={[
        { href: "/lawyer/calendar", label: "Manage availability", description: "Set your consultation schedule", icon: "calendar" },
        { href: "/lawyer/cases", label: "My cases", description: "Open your private case workspace", icon: "folder" },
        { href: "/lawyer/earnings", label: "Review earnings", description: "View your professional payments", icon: "wallet" },
        { href: verification, label: "Professional verification", description: "Review your application status", icon: "shield" },
      ]}>
        <ActivityPanel title="Your practice activity" tabs={[
          { label: "Planned requests", icon: "clipboard", href: planned, linkLabel: "View requests", emptyTitle: "No planned requests yet",
            emptyText: "New consultation requests from clients will appear here.", action: { href: servicesHref, label: "Manage services" },
            entries: activity(plannedRequests.data?.items, planned, "Planned request") },
          { label: "Urgent requests", icon: "siren", href: urgent, linkLabel: "View urgent requests", emptyTitle: "No assigned urgent requests",
            emptyText: "Manage your emergency availability to receive eligible requests.", action: { href: urgent, label: "Manage urgent availability" },
            entries: activity(urgentRequests.data?.items, urgent, "Urgent request") },
        ]} />
      </DashboardLower>
  </>;
}
