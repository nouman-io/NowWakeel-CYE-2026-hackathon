import Link from "next/link";
import { PublicEditorial } from "@/components/public-editorial";
import { EditorialCallout, EditorialCards } from "@/components/editorial-sections";

const questions = [
  ["How do I find a suitable lawyer?", "Search by practice area and district, then review the lawyer’s published services."],
  ["Can I choose my own lawyer?", "Yes. You choose which lawyer receives your consultation request."],
  ["How are professional credentials reviewed?", "Lawyers submit identity and professional documents for manual review before they can activate a profile."],
  ["How do consultation requests work?", "Select a published service and submit a request. The lawyer can accept or decline."],
  ["Can I request a video consultation?", "Choose video where it is available for the selected service."],
  ["How do urgent requests work?", "Enter the situation and location, check the eligible roster and send a request to one lawyer."],
  ["Where can I see consultation fees?", "Open a lawyer profile to see the fees published for each service."],
];

export default function Page() {
  return <PublicEditorial label="WakeelNow support" treatment="centered"
    title="Questions? Let’s Get Them Answered."
    description="Find help with lawyer search, consultations, urgent requests and verification."
    links={[{ href: "#frequently-asked", label: "Browse frequently asked questions" }]}>
    <EditorialCards title="Help by topic" items={[
      { title: "Lawyer search", text: "Browse published profiles and services by practice area.", href: "/lawyers" },
      { title: "Consultations and fees", text: "Find out what to review before making a request.", href: "/fees" },
      { title: "Urgent legal requests", text: "Learn how to request time-sensitive legal assistance.", href: "/urgent-help" },
    ]} />
    <section className="editorial-faq" id="frequently-asked">
      <h2>Frequently asked questions</h2>
      {questions.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
      <p><Link href="/verification">Read the professional verification guide</Link></p>
    </section>
    <EditorialCallout title="Still need a hand?" text="Find the right support route for your question."
      href="/contact" label="Contact support" />
  </PublicEditorial>;
}
