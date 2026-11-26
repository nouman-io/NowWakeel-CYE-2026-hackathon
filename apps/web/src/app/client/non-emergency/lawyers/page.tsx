import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { LawyerResults, Pagination, SearchFilters } from "@/components/catalog/results";
import { getCatalog, uuid, type Lawyer, type Page as Results } from "@/lib/catalog/api";
import { queryFilters, type Filters } from "@/lib/catalog/filters";

const action = "/client/non-emergency/lawyers";
export default async function Page({ searchParams }: { searchParams: Promise<Filters & { intakeId?: string }> }) {
  const params = await searchParams;
  const id = params.intakeId;
  const valid = typeof id === "string" && uuid.test(id);
  const query = queryFilters(params);
  query.delete("area");
  if (valid) query.set("intakeId", id);
  const result = valid ? await getCatalog<Results<Lawyer>>(`/search/lawyers?${query}`, true) : null;
  return <RoutePage title="Planned lawyer search" description="Results match the confirmed practice area in your brief."
    links={[{ href: valid ? `/client/non-emergency/intake?id=${id}` : "/client/non-emergency/intake", label: "Open planned intake" }]}>
    {!valid ? <p>Confirm an intake brief to search.</p> : <>
      <SearchFilters action={action} areas={[]} query={query} intake={id} />
      {!result?.data ? <ErrorState>{result?.status === 404 ? "A confirmed brief is required." : "Search is unavailable. Reload to retry."}</ErrorState>
        : <><LawyerResults lawyers={result.data.items} planned={id} /><Pagination action={action} query={query} nextOffset={result.data.nextOffset} /></>}
    </>}
  </RoutePage>;
}
