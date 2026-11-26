import { PortalSettings } from "@/components/portal-settings";

export default function Page() {
  return <PortalSettings title="Admin settings" description="Open the tools your team uses to manage accounts and verification." groups={[
    { title: "Accounts and access", items: [
      { title: "User and lawyer accounts", description: "Find user accounts and review account access.", href: "/admin/users" },
      { title: "Lawyer verification", description: "Open the queue for professional application review.", href: "/admin/verifications" },
    ] },
    { title: "Operations", items: [
      { title: "Bookings and emergency requests", description: "Monitor active requests in the operations portal.", href: "/admin/operations" },
    ] },
  ]} />;
}
