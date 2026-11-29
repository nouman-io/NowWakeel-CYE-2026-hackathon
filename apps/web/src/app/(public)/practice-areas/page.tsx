import Link from "next/link";
import { WorkspaceIcon } from "@/components/workspace/icons";
import { ErrorState } from "@/components/shell";
import { getCatalog, type Area, type Page as Results } from "@/lib/catalog/api";
import styles from "../directory.module.css";
import catalog from "./catalog.module.css";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const supplied = (await searchParams).q;
  const q = typeof supplied === "string" ? supplied.trim().slice(0,120) : "";
  const result = await getCatalog<Results<Area>>(`/practice-areas?${new URLSearchParams({ q })}`);
  return <section className={styles.directory}>
    <header className={catalog.hero}>
      <div><p className={styles.eyebrow}>Legal catalog</p><h1>Practice areas</h1>
        <p className={styles.description}>Browse the legal catalog or search in English, Urdu or Roman Urdu.</p>
        <form className={catalog.search} action="/practice-areas">
          <label htmlFor="area-query">Find a practice area</label>
          <div><input id="area-query" name="q" type="search" defaultValue={q} maxLength={120} placeholder="e.g. Family law" />
            <button type="submit">Search</button></div>
          {q && <Link href="/practice-areas">Clear search</Link>}
        </form>
      </div>
      <div className={catalog.scene} aria-hidden="true">
        <div className={catalog.book}>
          <div className={catalog.back} /><div className={catalog.pages} /><div className={catalog.spine} />
          <div className={catalog.cover}><WorkspaceIcon name="shield" /></div>
        </div>
      </div>
    </header>
    <div className={`${styles.results} ${styles.areaList} ${catalog.results}`}>
    <h2>{q ? "Search results" : "Browse practice areas"}</h2>
    {!result.data ? <ErrorState>The catalog is unavailable. Reload to retry.</ErrorState>
      : !result.data.items.length ? <p className={catalog.empty}>No practice areas match this search.</p>
      : <ul>{result.data.items.map((area) => <li key={area.id} lang="en">
        <strong>{area.name}</strong><Link href={`/lawyers?area=${area.slug}`} aria-label={`Find lawyers for ${area.name}`}>Find lawyers →</Link>
      </li>)}</ul>}
    </div>
    <div className={styles.directoryCallout}>
      <div><h2>Start with what happened</h2><p>Use the guided intake if you are unsure which practice area applies.</p></div>
      <Link href="/client/non-emergency/start">Describe my situation →</Link>
    </div>
  </section>;
}
