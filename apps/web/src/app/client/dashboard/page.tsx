import { redirect } from "next/navigation";
import { Suspense } from "react";
import Loading from "../loading";
import { ActivityPanel, type ActivityTab } from "@/components/workspace/dashboard-controls";
import { DashboardLower, DashboardMetrics, DashboardNotice, ServiceCards, WorkspaceDashboard } from "@/components/workspace/dashboard";
import { identityRequest, type Dashboard, type DashboardRecord } from "@/lib/auth/identity";
import { accessToken } from "@/lib/auth/server";

const plannedStart = "/client/non-emergency/start";
const urgentStart = "/client/emergency/start";
const caseList = "/client/cases";
const plannedList = "/client/bookings";
const urgentList = "/client/emergency/requests";

function countLabel(count: number | undefined, partial = false) {
  return count === undefined ? "—" : partial ? `${count}+` : String(count);
}

function entries(records: DashboardRecord[] | undefined, base: string, title: string) {
  return records?.slice(0, 5).map(({ id, state }) => ({
    href: `${base}/${id}`, title: `${title} · ${id.slice(0, 8)}`, state: state.toLowerCase().replaceAll("_", " "),
  })) ?? null;
}

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  const token = await accessToken();
  if (!token) redirect("/auth/login?next=%2Fclient%2Fdashboard");
  return (
    <WorkspaceDashboard role="client" title="Welcome to WakeelNow." description="Take the next step with confidence.">
      {params.error === "bookings" && <DashboardNotice error>New booking access is restricted for this account.</DashboardNotice>}
      <ServiceCards items={[
        { tag: "Planned legal help", title: <>The right expertise.<br />On your terms.</>, description: "Explore legal services and choose a verified advocate for your matter.", href: plannedStart, label: "Find a lawyer", icon: "briefcase", artwork: "planned" },
        { tag: "Urgent legal help", title: <>When every<br />minute matters.</>, description: "Discover nearby available advocates and request immediate legal assistance.", href: urgentStart, label: "Get urgent help", icon: "siren", artwork: "urgent" },
      ]} />
      <Suspense fallback={<Loading />}>
        <DashboardActivity token={token} />
      </Suspense>
    </WorkspaceDashboard>
  );
}

async function DashboardActivity({ token }: { token: string }) {
  const result = await identityRequest<Dashboard>("/client/dashboard", token);
  if (result.status === 401) redirect("/auth/login?next=%2Fclient%2Fdashboard");
  if (result.status === 403) redirect("/auth/complete-profile");

  const data = result.data;
  const activeCases = data?.cases.filter(record => record.state === "ACTIVE");
  const tabs: ActivityTab[] = [
    { label: "Active cases", icon: "folder", href: caseList, linkLabel: "View cases",
      emptyTitle: "Your cases will appear here", emptyText: "Once an advocate accepts your request, you can manage your case from this workspace.",
      action: { href: plannedStart, label: "Explore legal services" }, entries: entries(activeCases, caseList, "Case") },
    { label: "Planned requests", icon: "clipboard", href: plannedList, linkLabel: "View bookings",
      emptyTitle: "No planned requests yet", emptyText: "Choose a legal service and send a request to an advocate.",
      action: { href: plannedStart, label: "Find a lawyer" }, entries: entries(data?.planned, "/client/non-emergency/requests", "Planned request") },
    { label: "Urgent requests", icon: "siren", href: urgentList, linkLabel: "View urgent requests",
      emptyTitle: "No urgent requests yet", emptyText: "If you need immediate legal assistance, start an urgent request.",
      action: { href: urgentStart, label: "Get urgent help" }, entries: entries(data?.urgent, urgentList, "Urgent request") },
  ];

  return (
    <>
      {!data && <DashboardNotice error>Dashboard activity is unavailable. Refresh to try again.</DashboardNotice>}
      <DashboardMetrics items={[
        { label: "Active cases", icon: "folder", value: countLabel(activeCases?.length, data?.cases.length === 51), href: caseList, action: "View cases" },
        { label: "Planned requests", icon: "clipboard", value: countLabel(data?.planned.length === 51 ? 50 : data?.planned.length, data?.planned.length === 51), href: plannedList, action: "View requests" },
        { label: "Urgent requests", icon: "siren", value: countLabel(data?.urgent.length === 51 ? 50 : data?.urgent.length, data?.urgent.length === 51), href: urgentList, action: "View requests" },
        { label: "Unread alerts", icon: "bell", value: countLabel(data?.unread), href: "/client/notifications", action: "View notifications" },
      ]} />
      <DashboardLower actions={[
        { href: plannedStart, label: "Explore legal services", description: "Find the expertise you need", icon: "search" },
        { href: plannedList, label: "Manage bookings", description: "Review your consultations", icon: "calendar" },
        { href: "/client/profile", label: "Your profile", description: "Manage personal information", icon: "user" },
        { href: "/client/support", label: "Need assistance?", description: "Get help with your account", icon: "support" },
      ]}>
        <ActivityPanel title="Your legal activity" tabs={tabs} />
      </DashboardLower>
    </>
  );
}
