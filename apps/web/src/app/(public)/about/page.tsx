import { PublicEditorial } from "@/components/public-editorial";
import { EditorialCallout, EditorialCards } from "@/components/editorial-sections";
export default function Page() {
  return <PublicEditorial
    label="About WakeelNow"
    title="Who You Know Shouldn’t Decide Who Can Help You."
    description="WakeelNow helps clients discover legal professionals and choose who to contact for planned or urgent assistance."
    image="56c82.png"
    links={[{ href: "/lawyers", label: "Explore the directory" }, { href: "/how-it-works", label: "How it works" }]}
  >
    <EditorialCards title="Find a clearer next step" items={[
      { title: "Relevant expertise", text: "Start with a legal practice area or describe what happened." },
      { title: "Published terms", text: "Compare available services and fees before making a request." },
      { title: "Direct choice", text: "Choose the lawyer you want to contact." },
    ]} />
    <EditorialCallout title="Explore your options" text="Browse the practice catalog to see where to start."
      href="/practice-areas" label="Browse practice areas" />
  </PublicEditorial>;
}
