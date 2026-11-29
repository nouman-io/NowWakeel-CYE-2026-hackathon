import { DashboardLower, ServiceCards, WorkspaceDashboard } from "@/components/workspace/dashboard";
import { ActivityPanel } from "@/components/workspace/dashboard-controls";
import { accessToken } from "@/lib/auth/server";
import { identityRequest, type Identity } from "@/lib/auth/identity";

export default async function Page() {
  const token = await accessToken();
  const identity = token ? await identityRequest<Identity>("/me", token) : null;
  const isAdmin = identity?.data?.permissions.roles.includes("admin");

  return (
    <WorkspaceDashboard role="admin" title="Administration overview." description="Review verification queues and manage platform operations.">
      <ServiceCards items={[
        { tag: "Professional verification", title: "Review advocate applications.", description: "Open the queue to review submitted credentials and verification evidence.", href: "/admin/verifications", label: "Review applications", icon: "shield", artwork: "planned" },
        { tag: "Client verification", title: "Review client access.", description: "Check identity submissions and review requests for client access.", href: "/admin/client-verifications", label: "Review client queue", icon: "user", artwork: "urgent", motif: "profile" },
      ]} />
      {isAdmin && <DashboardLower actions={[
        { href: "/admin/users", label: "Account controls", description: "Review users and professional accounts", icon: "user" },
        { href: "/admin/operations", label: "Booking operations", description: "Monitor planned bookings and urgent requests", icon: "calendar" },
        { href: "/admin/support", label: "Support queue", description: "Review incoming support tickets", icon: "support" },
        { href: "/admin/audit", label: "Audit logs", description: "Review recorded administrative activity", icon: "clipboard" },
      ]}>
        <ActivityPanel title="Operations workspace" tabs={[{
          label: "Booking operations", icon: "clipboard", href: "/admin/operations", linkLabel: "View operations",
          emptyTitle: "Monitor service activity", emptyText: "Review recent records for planned bookings and urgent assistance in the operations workspace.",
          action: { href: "/admin/operations", label: "Open operations" }, entries: [],
        }]} />
      </DashboardLower>}
    </WorkspaceDashboard>
  );
}
