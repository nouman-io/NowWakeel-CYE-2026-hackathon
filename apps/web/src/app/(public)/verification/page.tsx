import { PublicEditorial } from "@/components/public-editorial";
import { EditorialCallout, EditorialCards } from "@/components/editorial-sections";
export default function Page() {
  return <PublicEditorial
    label="Professional verification"
    title="Your Trust Deserves More Than a Profile Picture."
    description="See how WakeelNow reviews professional credentials before a lawyer can publish services."
    image="credentials-review.webp"
    links={[{ href: "/lawyers", label: "Explore professionals" }, { href: "/auth/signup/lawyer", label: "Join as an advocate" }]}
  >
    <EditorialCards title="How verification works" items={[
      { title: "Credentials submitted", text: "An advocate submits identity and professional enrollment documents." },
      { title: "Application reviewed", text: "A reviewer checks the submission and can request corrections." },
      { title: "Profile activated", text: "Approved advocates can activate their profile and publish services." },
    ]} />
    <EditorialCallout title="Compare professional profiles" text="Review the service scope and fee before choosing who to contact."
      href="/lawyers" label="Find a lawyer" />
  </PublicEditorial>;
}
