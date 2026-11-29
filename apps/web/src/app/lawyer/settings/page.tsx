import { PortalSettings } from "@/components/portal-settings";

import { EmailChangeSettings } from "@/components/email-change-settings";

export default function Page() {
  return <PortalSettings title="Lawyer settings" description="Manage your professional credentials and consultation availability." groups={[
    { title: "Professional account", items: [
      { title: "Professional verification", description: "Check your application status and review decisions.", href: "/lawyer/verification" },
      { title: "Services and fees", description: "Manage your services, coverage and consultation fees.", href: "/lawyer/services" },
    ] },
    { title: "Availability", items: [
      { title: "Consultation calendar", description: "Set availability for planned consultations.", href: "/lawyer/calendar" },
      { title: "Emergency availability", description: "Manage participation in the emergency roster.", href: "/lawyer/urgent" },
    ] },
  ]}><EmailChangeSettings /></PortalSettings>;
}
