import { PublicEditorial } from "@/components/public-editorial";
import { EditorialCallout, EditorialCards } from "@/components/editorial-sections";
export default function Page() {
  return <PublicEditorial
    label="Urgent legal assistance"
    title="Urgent legal help"
    description="If you are in immediate danger, contact local emergency services. WakeelNow connects clients with legal professionals."
    treatment="dark"
    image="urgent-legal-notifications.png"
    links={[
      { href: "/client/emergency/start", label: "Start urgent intake" },
      { href: "/urgent-help/walkthrough", label: "Watch the 3D walkthrough" },
    ]}
  >
    <EditorialCards title="How would you like to receive help?" items={[
      { title: "Phone consultation", text: "Discuss a time-sensitive matter over a call when an eligible lawyer is available." },
      { title: "Video consultation", text: "Request a video session for a remote discussion." },
      { title: "On-site assistance", text: "Choose a meeting location and check for lawyers accepting on-site requests." },
    ]} />
    <EditorialCallout title="You choose who responds" text="Find eligible lawyers and review the service before sending your request."
      href="/client/emergency/start" label="Start urgent intake" />
  </PublicEditorial>;
}
