import { PublicEditorial } from "@/components/public-editorial";
import { EditorialCallout, EditorialCards } from "@/components/editorial-sections";
export default function Page() {
  return <PublicEditorial
    label="How it works"
    title="From Legal Uncertainty to a Clear Next Step."
    description="Describe your situation, explore relevant expertise and choose who you want to contact."
    image="2ce70.png"
    links={[{ href: "/client/non-emergency/start", label: "Start your search" }, { href: "/urgent-help", label: "Urgent help" }]}
  >
    <EditorialCards title="How it works" items={[
      { title: "Describe your situation", text: "Start with what happened or browse a practice area." },
      { title: "Explore relevant expertise", text: "Compare published services, fees and available consultation formats." },
      { title: "Choose your lawyer", text: "Review the details and send a request directly to the lawyer you select." },
    ]} />
    <EditorialCallout title="Choose the right kind of assistance" text="Plan a consultation for a routine matter or use urgent intake for a time-sensitive issue."
      href="/practice-areas" label="Explore practice areas" />
  </PublicEditorial>;
}
