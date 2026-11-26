import { PublicEditorial } from "@/components/public-editorial";
import { EditorialCallout, EditorialCards } from "@/components/editorial-sections";
export default function Page() {
  return <PublicEditorial
    label="Legal services and pricing"
    title="Know What You’re Paying For. Before You Commit."
    description="Compare the scope, duration and published fees for services offered by individual lawyers."
    links={[{ href: "/lawyers", label: "Find a lawyer" }, { href: "/practice-areas", label: "Browse practice areas" }]}
  >
    <EditorialCards title="Find the service that fits your situation" items={[
      { title: "Consultations", text: "Discuss your situation and potential next steps with a lawyer." },
      { title: "Document review", text: "Look for services covering agreements, notices and related documents." },
      { title: "Representation", text: "Browse practice areas to find a professional with relevant experience." },
    ]} />
    <EditorialCallout title="Clarity before confirmation" text="Review the lawyer’s published fee and what the service includes before sending a request."
      href="/lawyers" label="Explore published services" />
  </PublicEditorial>;
}
