"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import styles from "@/app/(public)/home.module.css";

const QUICK_TOPICS = [
  { label: "Family Law", query: "Family Law" },
  { label: "Property", query: "Property" },
  { label: "Corporate", query: "Corporate Law" },
  { label: "Civil Litigation", query: "Civil Litigation" },
] as const;

export function HeroQuickSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/lawyers?q=${encodeURIComponent(trimmed)}` : "/lawyers");
  }

  return (
    <div className={styles.heroFinder}>
      <form className={styles.finderForm} onSubmit={onSubmit} role="search" aria-label="Quick lawyer search">
        <label htmlFor="hero-finder-input" className="skip-link">Search practice area, city, or legal matter</label>
        <input
          id="hero-finder-input"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search practice area, city, or issue (e.g. Lahore, Property)…"
          maxLength={120}
        />
        <button type="submit">Search registry</button>
      </form>
      <div className={styles.finderChips} aria-label="Popular practice areas">
        <span>Popular:</span>
        {QUICK_TOPICS.map((topic) => (
          <Link key={topic.label} href={`/practice-areas?q=${encodeURIComponent(topic.query)}`}>
            {topic.label}
          </Link>
        ))}
      </div>
      <dl className={styles.trustStrip}>
        <div>
          <dt>Verification</dt>
          <dd>Bar Council checked</dd>
        </div>
        <div>
          <dt>Pricing</dt>
          <dd>Published fixed fees</dd>
        </div>
        <div>
          <dt>Urgent</dt>
          <dd>Priority dispatch</dd>
        </div>
      </dl>
    </div>
  );
}

const URGENT_STAGES = [
  {
    step: "01",
    title: "Pin location & incident",
    badge: "Immediate triage",
    summary: "Share your district, incident category, and immediate safety context so only eligible local advocates are alerted.",
    meta: "Location-aware · Encrypted intake",
  },
  {
    step: "02",
    title: "Priority advocate dispatch",
    badge: "Bar-verified pool",
    summary: "Targeted requests notify verified advocates available for urgent response without broadcasting your private details.",
    meta: "Targeted routing · Zero spam",
  },
  {
    step: "03",
    title: "Live counsel tracking",
    badge: "Real-time status",
    summary: "Follow request acceptance, direct contact handoff, and active response milestones in one dedicated urgent room.",
    meta: "Live updates · Direct handoff",
  },
] as const;

export function UrgentDispatchSimulator() {
  const [active, setActive] = useState(0);
  const current = URGENT_STAGES[active];

  return (
    <div className={styles.urgentConsole} data-spotlight>
      <div className={styles.consoleHeader}>
        <span className={styles.liveDot} aria-hidden="true" />
        <strong>Urgent Response Protocol</strong>
        <span className={styles.consoleBadge}>{current.badge}</span>
      </div>
      <div className={styles.consoleTabs} role="tablist" aria-label="Urgent dispatch stages">
        {URGENT_STAGES.map((stage, idx) => (
          <button
            key={stage.step}
            type="button"
            role="tab"
            aria-selected={idx === active}
            className={idx === active ? styles.consoleTabActive : styles.consoleTab}
            onClick={() => setActive(idx)}
          >
            <span>{stage.step}</span>
            <span>{stage.title}</span>
          </button>
        ))}
      </div>
      <div className={styles.consoleBody} role="tabpanel">
        <p>{current.summary}</p>
        <div className={styles.consoleFooter}>
          <span className={styles.consoleMeta}>{current.meta}</span>
          <Link href="/client/emergency/start" className={styles.consoleLink}>
            Start urgent request →
          </Link>
        </div>
      </div>
    </div>
  );
}

const COMPARISON_TABS = [
  {
    id: "coverage",
    label: "Service coverage",
    points: [
      "Practice area and sub-specialty alignment",
      "Court & district jurisdiction coverage",
      "Clear deliverable scope before you commit",
    ],
    ctaLabel: "Filter by practice area",
    ctaHref: "/practice-areas",
  },
  {
    id: "mode",
    label: "Consultation mode",
    points: [
      "Choose in-person chambers, video, or phone",
      "Real-time planned appointment slot visibility",
      "Direct reschedule & case-room continuity",
    ],
    ctaLabel: "Browse available lawyers",
    ctaHref: "/lawyers?available=true",
  },
  {
    id: "fees",
    label: "Published fees",
    points: [
      "Upfront consultation fee shown in PKR",
      "Zero hidden referral markups or surprise retainers",
      "Verified client reviews from completed engagements",
    ],
    ctaLabel: "Compare published fees",
    ctaHref: "/fees",
  },
] as const;

export function LawyerComparisonWidget() {
  const [tabIndex, setTabIndex] = useState(0);
  const current = COMPARISON_TABS[tabIndex];

  return (
    <article className={styles.summary} data-spotlight>
      <p className={styles.eyebrow}>Choosing a lawyer</p>
      <h3>Compare what matters to your case</h3>
      <div className={styles.compareTabs} role="tablist" aria-label="Comparison criteria">
        {COMPARISON_TABS.map((tab, idx) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={idx === tabIndex}
            className={idx === tabIndex ? styles.compareTabActive : styles.compareTab}
            onClick={() => setTabIndex(idx)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <ul key={current.id} className={styles.compareList}>
        {current.points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
      <div className={styles.compareActions}>
        <Link className={styles.quiet} href="/lawyers">Browse lawyers</Link>
        <Link className={styles.comparePill} href={current.ctaHref}>{current.ctaLabel} →</Link>
      </div>
    </article>
  );
}

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Describe your situation",
    summary: "Confirm a brief for planned legal assistance.",
    detail: "Outline your legal issue, preferred city, and timeline in a structured intake—no legal jargon required.",
    href: "/client/non-emergency/start",
    cta: "Start planned intake",
  },
  {
    num: "02",
    title: "Explore relevant services",
    summary: "Review eligible lawyers, fees and appointments.",
    detail: "Compare verified advocates side by side with published PKR fees, jurisdiction coverage, and open slots.",
    href: "/lawyers",
    cta: "Explore directory",
  },
  {
    num: "03",
    title: "Make your choice",
    summary: "Select the lawyer you want to contact.",
    detail: "Book directly with the advocate you trust and manage messages, documents, and milestones in your portal.",
    href: "/how-it-works",
    cta: "See full process",
  },
] as const;

export function InteractiveWorkflowStepper() {
  const [active, setActive] = useState(0);
  const current = WORKFLOW_STEPS[active];

  return (
    <div className={styles.stepperWrap}>
      <div className={styles.steps}>
        {WORKFLOW_STEPS.map((step, idx) => {
          const isActive = idx === active;
          return (
            <article
              key={step.num}
              className={isActive ? styles.stepActive : styles.stepCard}
              onClick={() => setActive(idx)}
              data-spotlight
            >
              <button
                type="button"
                className={styles.stepButton}
                aria-expanded={isActive}
                onClick={() => setActive(idx)}
              >
                <span className={styles.stepNum}>{step.num}</span>
                <h3>{step.title}</h3>
                <p>{step.summary}</p>
              </button>
            </article>
          );
        })}
      </div>
      <div className={styles.stepDetailBar} aria-live="polite">
        <div>
          <span className={styles.stepDetailTag}>Step {current.num} · {current.title}</span>
          <p>{current.detail}</p>
        </div>
        <Link className={styles.primary} href={current.href}>{current.cta} →</Link>
      </div>
    </div>
  );
}
