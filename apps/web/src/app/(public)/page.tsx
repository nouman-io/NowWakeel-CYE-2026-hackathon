import Image from "next/image";
import Link from "next/link";
import { ApiConnection } from "@/components/api-connection";
import { getSignedInPortal } from "@/lib/auth/server";
import {
  HeroQuickSearch,
  InteractiveWorkflowStepper,
  LawyerComparisonWidget,
  UrgentDispatchSimulator,
} from "@/components/home-interactive";
import styles from "./home.module.css";

const art = "/figma/p01";
const areas = [
  { name: "Family Law", query: "Family Law", tag: "Custody · Nikah · Maintenance", description: "Family matters and related legal questions." },
  { name: "Property and Real Estate", query: "Property", tag: "Title · Tenancy · Transfer", description: "Property, tenancy and real estate matters." },
  { name: "Corporate Law", query: "Corporate Law", tag: "Contracts · Compliance · Filings", description: "Legal assistance for business matters." },
  { name: "Civil Litigation", query: "Civil Litigation", tag: "Suits · Injunctions · Recovery", description: "Legal guidance for civil disputes." },
];

export default async function HomePage() {
  const portal = await getSignedInPortal();
  return (
    <div className={styles.home} data-editorial-home>
      <section className={`${styles.section} ${styles.heroSection}`} aria-labelledby="hero-title">
        <div className={styles.split}>
          <div className={styles.copy}>
            <p className={styles.eyebrow}>Legal representation, reimagined</p>
            <h1 id="hero-title">When Legal Trouble Finds You, <span>Find the Right Lawyer.</span></h1>
            <p>Explore legal practice areas, find a lawyer, or learn how to request urgent legal assistance.</p>
            <div className={styles.actions}>
              <Link className={styles.primary} href="/lawyers">Find a lawyer <Image src={`${art}/ad6b4.svg`} alt="" width={13.3333} height={13.3333} /></Link>
              <Link className={styles.secondary} href="/urgent-help">Urgent legal help</Link>
            </div>
            <div className={styles.heroLinks}><Link href="/verification">Professional verification</Link><Link href="/how-it-works">How it works</Link></div>
            <HeroQuickSearch />
          </div>
          <div className={`${styles.artwork} ${styles.heroArt}`} data-spotlight>
            <Image src={`${art}/7ed0d.png`} alt="Lady Justice sculpture in a stone arch" fill sizes="(max-width: 760px) 92vw, 46vw" preload />
            <div className={styles.artCaption}>
              <span className={styles.artLiveBadge}><span className={styles.liveDot} aria-hidden="true" /> Live Advocate Registry</span>
              <strong>Find legal expertise</strong>
              <span>Browse by practice area and district</span>
            </div>
          </div>
        </div>
      </section>

      <section className={`${styles.section} ${styles.dark}`} aria-labelledby="urgent-title" data-reveal>
        <div className={styles.split}>
          <div className={styles.copy}>
            <p className={styles.eyebrow}>Urgent legal assistance</p>
            <h2 id="urgent-title">When Every Minute Matters, Know Who to Call.</h2>
            <p>See how targeted urgent requests work and what to do if you are in immediate danger.</p>
            <div className={styles.actions}>
              <Link className={styles.primary} href="/urgent-help">Get urgent help <Image src={`${art}/bda12.svg`} alt="" width={15} height={15} /></Link>
            </div>
            <UrgentDispatchSimulator />
          </div>
          <div className={`${styles.artwork} ${styles.urgentArt}`} data-spotlight>
            <Image src={`${art}/2a2b8.png`} alt="" fill sizes="(max-width: 760px) 92vw, 46vw" />
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="choice-title" data-reveal>
        <div className={styles.split}>
          <LawyerComparisonWidget />
          <div className={styles.copy}>
            <p className={styles.eyebrow}>Planned legal assistance</p>
            <h2 id="choice-title">Your Legal Matter Deserves More Than a Random Referral.</h2>
            <p>Review available services and choose which eligible lawyer you want to contact.</p>
            <Link className={styles.quiet} href="/how-it-works">See how it works</Link>
          </div>
        </div>
      </section>

      <section className={`${styles.section} ${styles.tint}`} aria-labelledby="areas-title" data-reveal>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <div><p className={styles.eyebrow}>Practice areas</p><h2 id="areas-title">Whatever the Legal Matter, Start in the Right Place.</h2></div>
            <Link className={styles.quiet} href="/practice-areas">All practice areas</Link>
          </div>
          <div className={styles.areas}>
            {areas.map(({ name, query, tag, description }) => (
              <Link className={styles.area} key={name} href={`/practice-areas?q=${encodeURIComponent(query)}`} data-spotlight>
                <div className={styles.areaTop} aria-hidden="true">
                  <span className={styles.areaTag}>{tag}</span>
                  <Image src={`${art}/09d88.svg`} alt="" width={12} height={12} />
                </div>
                <div className={styles.areaBody}><h3>{name}</h3><p>{description}</p>
                  <span>Explore area <Image src={`${art}/09d88.svg`} alt="" width={12} height={12} /></span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="next-title" data-reveal>
        <div className={styles.container}>
          <div className={styles.center}><p className={styles.eyebrow}>How WakeelNow works</p><h2 id="next-title">From Uncertainty to a Clear Next Step.</h2></div>
          <InteractiveWorkflowStepper />
        </div>
      </section>

      <section className={`${styles.section} ${styles.dark} ${styles.center} ${styles.ctaGrid}`} aria-labelledby="start-title" data-reveal>
        <p className={styles.eyebrow}>Get started today</p>
        <h2 id="start-title">The Lawyer You Choose Matters.</h2>
        <div className={styles.actions}>
          {portal ? (
            <Link className={styles.primary} href={portal.href}>Open {portal.label} →</Link>
          ) : (
            <Link className={styles.primary} href="/auth/signup">Create an account</Link>
          )}
          <Link className={styles.quiet} href="/how-it-works">Explore your options</Link>
        </div>
      </section>
      <div className={styles.status}><ApiConnection /></div>
    </div>
  );
}
