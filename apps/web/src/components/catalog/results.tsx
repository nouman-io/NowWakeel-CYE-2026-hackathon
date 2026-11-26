import Link from "next/link";
import { PakistanLocationFields } from "../pakistan-location-fields";
import { fee, modes, type Area, type Lawyer, type Offering } from "@/lib/catalog/api";

export function SearchFilters({ areas, query, action, intake }: {
  areas: Area[]; query: URLSearchParams; action: string; intake?: string;
}) {
  return (
    <form action={action} aria-label="Search filters">
      {intake && <input type="hidden" name="intakeId" value={intake} />}
      <p><label>Search <input name="q" defaultValue={query.get("q") ?? ""} maxLength={120} /></label></p>
      {!intake && <p><label>Practice area <select name="area" defaultValue={query.get("area") ?? ""}>
        <option value="">All practice areas</option>{areas.map((area) => <option key={area.id} value={area.slug}>{area.name}</option>)}
      </select></label></p>}
      <PakistanLocationFields key={query.get("city") ?? ""} initialCity={query.get("city") ?? ""} />
      <p><label>Jurisdiction <input name="jurisdiction" defaultValue={query.get("jurisdiction") ?? ""} maxLength={120} /></label></p>
      <p><label>Mode <select name="mode" defaultValue={query.get("mode") ?? ""}>
        <option value="">Any mode</option>{modes.map((mode) => <option key={mode.value} value={mode.value}>{mode.label}</option>)}
      </select></label></p>
      <p><label>Maximum fee in paisa <input name="maxFeeMinor" type="number" min={0} max={100000000} defaultValue={query.get("maxFeeMinor") ?? ""} /></label></p>
      <p><label><input name="available" type="checkbox" value="true" defaultChecked={query.get("available") === "true"} /> With upcoming planned availability</label></p>
      <button type="submit">Search</button>
    </form>
  );
}

export function ServiceSummary({ service }: { service: Offering }) {
  return <>
    <strong>{service.name}</strong> · {fee(service.amountMinor)} · {service.durationMinutes} minutes
    <br />{service.areaName} · {service.coverage.join(", ")} · {service.modes.map((mode) => modes.find((item) => item.value === mode)?.label ?? mode).join(", ")}
    <br />{service.scope}
  </>;
}

export function LawyerResults({ lawyers, planned }: { lawyers: Lawyer[]; planned?: string }) {
  if (!lawyers.length) return <p>No eligible published lawyers match these filters.</p>;
  return <ul>{lawyers.map((lawyer) => {
    const profile = planned
      ? `/client/non-emergency/lawyers/${lawyer.id}?intakeId=${planned}`
      : `/lawyers/${lawyer.id}`;
    return <li key={lawyer.id}>
      <Link href={profile}>{lawyer.displayName}</Link>
      <p>{lawyer.city} ? {lawyer.jurisdiction} ? {lawyer.experienceYears} years of experience</p>
      {lawyer.reviewCount ? <p>{lawyer.averageRating} / 5 from {lawyer.reviewCount} completed-engagement reviews</p> : <p>No reviews yet.</p>}
      <ul>{lawyer.services.map((service) => <li key={service.id}><ServiceSummary service={service} /></li>)}</ul>
      {!planned && <Link className="directory-profile-link" href={profile}>View profile and services ?</Link>}
    </li>;
  })}</ul>;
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
