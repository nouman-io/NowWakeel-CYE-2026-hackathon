import { redirect } from "next/navigation";
import { RoutePage } from "@/components/route-page";
import { EmptyState, ErrorState } from "@/components/shell";
import { identityRequest, type Dashboard } from "@/lib/auth/identity";
import { accessToken } from "@/lib/auth/server";

function countLabel(count: number) {
  return count > 50 ? "50+" : String(count);
}

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  const token = await accessToken();
  if (!token) redirect("/auth/login?next=%2Fclient%2Fdashboard");
  const result = await identityRequest<Dashboard>("/client/dashboard", token);
  if (result.status === 401) redirect("/auth/login?next=%2Fclient%2Fdashboard");
  if (result.status === 403) redirect("/auth/complete-profile");
  return (
    <RoutePage title="Client dashboard" description="Your requests and case workspace." links={[
      { href: "/client/non-emergency/start", label: "Start planned intake" },
      { href: "/client/emergency/start", label: "Open urgent intake" },
      { href: "/client/cases", label: "Open cases" },
    ]}>
      {params.error === "bookings" && <ErrorState>New booking access is restricted for this account.</ErrorState>}
      {!result.data ? <ErrorState>Dashboard is unavailable. Refresh to try again.</ErrorState> : (
        <div>
          <EmptyState>{result.data.planned.length ? `Planned requests: ${countLabel(result.data.planned.length)}` : "No planned requests."}</EmptyState>
          <EmptyState>{result.data.urgent.length ? `Urgent requests: ${countLabel(result.data.urgent.length)}` : "No urgent requests."}</EmptyState>
          <EmptyState>{result.data.cases.length ? `Cases: ${countLabel(result.data.cases.length)}` : "No cases."}</EmptyState>
          <EmptyState>{result.data.unread ? `Unread notifications: ${result.data.unread}` : "No unread notifications."}</EmptyState>
        </div>
      )}
    </RoutePage>
  );
}
