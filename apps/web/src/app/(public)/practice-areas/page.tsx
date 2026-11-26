import Link from "next/link";
import Image from "next/image";
import { ErrorState } from "@/components/shell";
import { getCatalog, type Area, type Page as Results } from "@/lib/catalog/api";
import styles from "../directory.module.css";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const supplied = (await searchParams).q;
  const q = typeof supplied === "string" ? supplied.trim().slice(0,120) : "";
  const result = await getCatalog<Results<Area>>(`/practice-areas?${new URLSearchParams({ q })}`);
  return <section className={styles.directory}>
    <header className={`${styles.hero} ${styles.withArt}`}>
      <div><p className={styles.eyebrow}>Legal catalog</p><h1>Practice areas</h1>
        <p className={styles.description}>Browse the legal catalog or search in English, Urdu or Roman Urdu.</p>
        <div className={`${styles.filter} ${styles.taxonomyForm}`}>
          <form action="/practice-areas"><label>Find a practice area <input name="q" defaultValue={q} maxLength={120} /></label><button type="submit">Search</button></form>
        </div>
      </div>
      <figure className={styles.art}><Image src="/figma/p03/23365.png" fill loading="eager" sizes="(max-width: 672px) 90vw, 32vw" alt="" /></figure>
    </header>
    <div className={`${styles.results} ${styles.areaList}`}>
    <h2>Browse practice areas</h2>
    {!result.data ? <ErrorState>The catalog is unavailable. Reload to retry.</ErrorState>
      : !result.data.items.length ? <p>No practice areas match this search.</p>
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
