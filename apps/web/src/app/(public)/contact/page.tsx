import { PublicEditorial } from "@/components/public-editorial";
import { EditorialCallout, EditorialCards } from "@/components/editorial-sections";
export default function Page() {
  return <PublicEditorial
    label="Contact WakeelNow"
    title="Tell Us What You Need Help With."
    description="Find the right place for questions about bookings, urgent requests or professional verification."
    links={[{ href: "/help", label: "Visit the help center" }]}
  >
    <EditorialCards title="Reach the right team" items={[
      { title: "Client support", text: "Sign in for account and case options.", href: "/client/support" },
      { title: "Professional verification", text: "Check your application and any reviewer requests.", href: "/lawyer/verification" },
      { title: "Urgent legal assistance", text: "Open the urgent assistance guide for time-sensitive matters.", href: "/urgent-help" },
    ]} />
    <EditorialCallout title="Looking for a quick answer?" text="Browse guidance on finding lawyers, consultations and verification."
      href="/help" label="Open the help center" />
  </PublicEditorial>;
}
