"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Lawyer } from "@/lib/catalog/api";
import styles from "@/app/(public)/directory.module.css";

const MODES = [
  { value: "PHONE", label: "Phone" },
  { value: "VIDEO", label: "Video" },
  { value: "ON_SITE", label: "On site" },
] as const;

function fee(amountMinor: number) {
  return `PKR ${(amountMinor / 100).toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

type SortMode = "default" | "experience" | "rating" | "fee";

function lowestFee(lawyer: Lawyer): number {
  if (!lawyer.services.length) return Number.MAX_SAFE_INTEGER;
  return Math.min(...lawyer.services.map((s) => s.amountMinor));
}

export function ActiveFilterChips({ action, queryString }: { action: string; queryString: string }) {
  const params = new URLSearchParams(queryString);
  const chips: { key: string; label: string }[] = [];

  const q = params.get("q");
  if (q) chips.push({ key: "q", label: `Search: "${q}"` });
  const area = params.get("area");
  if (area) chips.push({ key: "area", label: `Area: ${area}` });
  const city = params.get("city");
  if (city) chips.push({ key: "city", label: `City: ${city}` });
  const jurisdiction = params.get("jurisdiction");
  if (jurisdiction) chips.push({ key: "jurisdiction", label: `Jurisdiction: ${jurisdiction}` });
  const mode = params.get("mode");
  if (mode) chips.push({ key: "mode", label: `Mode: ${MODES.find((m) => m.value === mode)?.label ?? mode}` });
  const maxFee = params.get("maxFeeMinor");
  if (maxFee) chips.push({ key: "maxFeeMinor", label: `Max fee: ${fee(Number(maxFee))}` });
  if (params.get("available") === "true") chips.push({ key: "available", label: "Upcoming availability" });

  if (!chips.length) return null;

  return (
    <div className={styles.activeChips} aria-label="Active filters">
      {chips.map((chip) => {
        const next = new URLSearchParams(queryString);
        next.delete(chip.key);
        next.delete("offset");
        const href = next.toString() ? `${action}?${next}` : action;
        return (
          <Link key={chip.key} href={href} className={styles.filterChip}>
            <span>{chip.label}</span>
            <span aria-hidden="true">×</span>
          </Link>
        );
      })}
      <Link href={action} className={styles.clearAllChip}>Clear all</Link>
    </div>
  );
}

export function InteractiveLawyerList({ lawyers, planned }: { lawyers: Lawyer[]; planned?: string }) {
  const [view, setView] = useState<"list" | "grid">("list");
  const [sort, setSort] = useState<SortMode>("default");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const sorted = useMemo(() => {
    if (sort === "default") return lawyers;
    const copy = [...lawyers];
    if (sort === "experience") copy.sort((a, b) => b.experienceYears - a.experienceYears);
    if (sort === "rating") copy.sort((a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0));
    if (sort === "fee") copy.sort((a, b) => lowestFee(a) - lowestFee(b));
    return copy;
  }, [lawyers, sort]);

  if (!lawyers.length) {
    return (
      <div className={styles.emptyBox}>
        <p>No eligible published lawyers match these filters.</p>
        <Link href="/lawyers" className={styles.emptyReset}>Reset all filters</Link>
      </div>
    );
  }

  return (
    <>
      <div className={styles.toolbar}>
        <label className={styles.sortControl}>
          <span>Sort</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as SortMode)} aria-label="Sort results">
            <option value="default">Relevance</option>
            <option value="experience">Most experienced</option>
            <option value="rating">Highest rated</option>
            <option value="fee">Lowest starting fee</option>
          </select>
        </label>
        <div className={styles.viewToggle} role="group" aria-label="Layout view">
          <button
            type="button"
            data-no-loading
            className={view === "list" ? styles.viewBtnActive : styles.viewBtn}
            onClick={() => setView("list")}
            aria-pressed={view === "list"}
          >
            List
          </button>
          <button
            type="button"
            data-no-loading
            className={view === "grid" ? styles.viewBtnActive : styles.viewBtn}
            onClick={() => setView("grid")}
            aria-pressed={view === "grid"}
          >
            Grid
          </button>
        </div>
      </div>

      <ul className={view === "grid" ? styles.lawyerGrid : styles.lawyerList}>
        {sorted.map((lawyer) => {
          const profile = planned
            ? `/client/non-emergency/lawyers/${lawyer.id}?intakeId=${planned}`
            : `/lawyers/${lawyer.id}`;
          const minFee = lowestFee(lawyer);
          const isExpanded = expandedId === lawyer.id;
          const visibleServices = isExpanded ? lawyer.services : lawyer.services.slice(0, 2);

          return (
            <li key={lawyer.id} className={styles.lawyerCard} data-spotlight>
              <div className={styles.cardTop}>
                <div>
                  <div className={styles.verifiedRow}>
                    <span className={styles.verifiedBadge}>Verified Advocate</span>
                    {minFee < Number.MAX_SAFE_INTEGER && (
                      <span className={styles.feeBadge}>From {fee(minFee)}</span>
                    )}
                  </div>
                  <Link href={profile} className={styles.lawyerName}>{lawyer.displayName}</Link>
                  <p className={styles.lawyerMeta}>
                    {lawyer.city} · {lawyer.jurisdiction} · {lawyer.experienceYears} years of experience
                  </p>
                </div>
                <div className={styles.ratingBox}>
                  {lawyer.reviewCount ? (
                    <>
                      <strong>{lawyer.averageRating} / 5</strong>
                      <span>{lawyer.reviewCount} reviews</span>
                    </>
                  ) : (
                    <span>New to directory</span>
                  )}
                </div>
              </div>

              <ul className={styles.serviceList}>
                {visibleServices.map((service) => (
                  <li key={service.id}>
                    <div className={styles.serviceHead}>
                      <strong>{service.name}</strong>
                      <span>{fee(service.amountMinor)} · {service.durationMinutes} min</span>
                    </div>
                    <div className={styles.serviceMeta}>
                      {service.areaName} · {service.coverage.join(", ")} ·{" "}
                      {service.modes.map((mode) => MODES.find((item) => item.value === mode)?.label ?? mode).join(", ")}
                    </div>
                    <p className={styles.serviceScope}>{service.scope}</p>
                  </li>
                ))}
              </ul>

              <div className={styles.cardFooter}>
                {lawyer.services.length > 2 && (
                  <button
                    type="button"
                    data-no-loading
                    className={styles.expandServicesBtn}
                    onClick={() => setExpandedId(isExpanded ? null : lawyer.id)}
                  >
                    {isExpanded ? "Show fewer services" : `Show all ${lawyer.services.length} services`}
                  </button>
                )}
                {!planned && (
                  <Link className="directory-profile-link" href={profile}>
                    View profile and services →
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
