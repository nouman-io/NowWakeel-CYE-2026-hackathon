import Link from "next/link";
import { PakistanLocationFields } from "../pakistan-location-fields";
import { InteractiveLawyerList } from "./interactive-directory";
import { fee, modes, type Area, type Lawyer, type Offering } from "@/lib/catalog/api";
import { exactPkr } from "@/lib/catalog/format";
import styles from "./planned-search.module.css";

export function SearchFilters({ areas, query, action, intake }: {
  areas: Area[]; query: URLSearchParams; action: string; intake?: string;
}) {
  const maxFee = query.get("maxFeeMinor");
  return (
    <form key={intake ? query.toString() : undefined} action={action} aria-label="Search filters" className={intake ? styles.filters : undefined}>
      {intake && <input type="hidden" name="intakeId" value={intake} />}
      <p><label>Search <input name="q" type={intake ? "search" : undefined} placeholder={intake ? "Search by name or keyword" : undefined} defaultValue={query.get("q") ?? ""} maxLength={120} /></label></p>
      {!intake && <p><label>Practice area <select name="area" defaultValue={query.get("area") ?? ""}>
        <option value="">All practice areas</option>{areas.map((area) => <option key={area.id} value={area.slug}>{area.name}</option>)}
      </select></label></p>}
      <PakistanLocationFields key={query.get("city") ?? ""} initialCity={query.get("city") ?? ""} compactLocationClassName={intake ? styles.region : undefined} />
      <p><label>{intake ? "Court name (optional)" : "Jurisdiction"} <input name="jurisdiction" defaultValue={query.get("jurisdiction") ?? ""} maxLength={120}
        placeholder={intake ? "e.g. Lahore Bench" : undefined}
        aria-describedby={intake ? "planned-court-help" : undefined} /></label>
        {intake && <small id="planned-court-help" className={styles.fieldHelp}>Use the court or bench name as listed on the lawyer’s profile.</small>}
      </p>
      <p><label>Consultation mode <select name="mode" aria-label="Consultation mode" defaultValue={query.get("mode") ?? ""}>
        <option value="">Any mode</option>{modes.map((mode) => <option key={mode.value} value={mode.value}>{mode.label}</option>)}
      </select></label></p>
      <p><label>Maximum fee (PKR) <input name="maxFeePkr" type="number" inputMode="decimal" min={0} max={1000000} step={0.01}
        defaultValue={maxFee === null ? "" : Number(maxFee) / 100} /></label></p>
      <p><label><input name="available" type="checkbox" value="true" defaultChecked={query.get("available") === "true"} /> With upcoming planned availability</label></p>
      {intake ? <div className={styles.filterActions}>
        <button type="submit">Search</button>
        {query.size > 1 && <Link href={`${action}?${new URLSearchParams({ intakeId: intake })}`}>Reset filters</Link>}
      </div> : <button type="submit">Search</button>}
    </form>
  );
}

export function ServiceSummary({ service, planned }: { service: Offering; planned?: boolean }) {
  return <>
    <strong>{service.name}</strong> · {(planned ? exactPkr : fee)(service.amountMinor)} · {service.durationMinutes} minutes
    <br />{service.areaName} · {service.coverage.join(", ")} · {service.modes.map((mode) => modes.find((item) => item.value === mode)?.label ?? mode).join(", ")}
    <br />{service.scope}
  </>;
}

export function LawyerResults({ lawyers, planned }: { lawyers: Lawyer[]; planned?: string }) {
  return <InteractiveLawyerList lawyers={lawyers} planned={planned} />;
}

export function Pagination({ action, query, nextOffset }: {
  action: string; query: URLSearchParams; nextOffset: number | null;
}) {
  const current = Number(query.get("offset") ?? 0);
  function link(offset: number) {
    const params = new URLSearchParams(query);
    params.set("offset", String(offset));
    return `${action}?${params}`;
  }
  return <nav aria-label="Search result pages">
    {current > 0 && <Link href={link(Math.max(0, current - 20))}>Previous page</Link>}
    {nextOffset !== null && <Link href={link(nextOffset)}>Next page</Link>}
  </nav>;
}
