import Link from "next/link";
import { ErrorState } from "@/components/shell";
import { ActiveFilterChips } from "@/components/catalog/interactive-directory";
import { LawyerResults, Pagination, SearchFilters } from "@/components/catalog/results";
import { getCatalog, type Area, type Lawyer, type Page as Results } from "@/lib/catalog/api";
import { queryFilters, type Filters } from "@/lib/catalog/filters";
import styles from "../directory.module.css";

export default async function Page({ searchParams }: { searchParams: Promise<Filters> }) {
  const query = queryFilters(await searchParams);
  const [areas, lawyers] = await Promise.all([
    getCatalog<Results<Area>>("/practice-areas"),
    getCatalog<Results<Lawyer>>(`/lawyers?${query}`),
  ]);
  return <section className={styles.directory}>
    <header className={styles.hero}>
      <div><p className={styles.eyebrow}>Lawyer directory</p><h1>Find a lawyer</h1>
        <p className={styles.description}>Search eligible lawyers and their published services.</p></div>
      </header>
    <div className={styles.registry}>
    <aside className={`${styles.filter} ${styles.registryFilters}`}>
      <div className={styles.filterHeading}><h2>Registry filters</h2><Link href="/lawyers">Reset</Link></div>
      <SearchFilters action="/lawyers" areas={areas.data?.items ?? []} query={query} />
    </aside>
    <div className={styles.results}>
    <div className={styles.resultsTop}>
      <h2>{lawyers.data ? `${lawyers.data.items.length} lawyers on this page` : "Lawyers"}</h2>
      <ActiveFilterChips action="/lawyers" queryString={query.toString()} />
    </div>
    {!lawyers.data ? <ErrorState>The lawyer directory is unavailable. Reload to retry.</ErrorState> : <>
      <LawyerResults lawyers={lawyers.data.items} />
      <Pagination action="/lawyers" query={query} nextOffset={lawyers.data.nextOffset} />
    </>}
    </div>
    </div>
    <div className={styles.directoryCallout}>
      <div><h2>Unsure which practice area you need?</h2><p>Describe your situation to start a planned legal request.</p></div>
      <Link href="/client/non-emergency/start">Describe my situation →</Link>
    </div>
  </section>;
}
