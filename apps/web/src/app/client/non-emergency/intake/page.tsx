import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { IntakeForm } from "@/components/catalog/forms";
import { getCatalog, uuid, type Area, type Intake, type Page as Results } from "@/lib/catalog/api";

export default async function Page({ searchParams }: { searchParams: Promise<{ area?: string; id?: string }> }) {
  const { area, id } = await searchParams;
  const [catalog, draft] = await Promise.all([getCatalog<Results<Area>>("/practice-areas"),
    typeof id === "string" && uuid.test(id) ? getCatalog<Intake>(`/intakes/${id}`, true) : null]);
  return <RoutePage title="Planned intake" description="Choose a practice area and confirm a brief before searching. AI assistance is unavailable, so you can write the brief manually.">
    {!catalog.data ? <ErrorState>The catalog is unavailable. Reload to retry.</ErrorState>
      : id && !draft?.data ? <ErrorState>This intake could not be loaded.</ErrorState>
      : <IntakeForm areas={catalog.data.items} area={catalog.data.items.some((item) => item.slug === area) ? area : undefined} intake={draft?.data ?? undefined} />}
  </RoutePage>;
}
