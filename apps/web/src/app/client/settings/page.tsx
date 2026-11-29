import { PortalSettings } from "@/components/portal-settings";

import { EmailChangeSettings } from "@/components/email-change-settings";

export default function Page() {
  return <PortalSettings title="Client settings" description="Manage your profile, account access and support." groups={[
    { title: "Account", items: [
      { title: "Personal details and language", description: "Update your legal name, city, contact information and preferred language.", href: "/client/profile" },
      { title: "Password recovery", description: "Request a password reset link by email.", href: "/auth/recover" },
    ] },
    { title: "Help and updates", items: [
      { title: "Notifications", description: "View updates for your client account.", href: "/client/notifications" },
      { title: "Support", description: "Find help with your account or use the support desk.", href: "/client/support" },
    ] },
  ]}><EmailChangeSettings /></PortalSettings>;
}
