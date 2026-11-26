import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getSignedInPortal } from "@/lib/auth/server";
import styles from "./home.module.css";

export const metadata: Metadata = {
  title: "WakeelNow — Legal help, on your terms",
  description: "Find verified advocates, choose the right expertise, and get legal support when it matters most.",
};

const areas = [
  { name: "Family law", query: "Family Law", icon: "♧" },
  { name: "Property & real estate", query: "Property", icon: "⌂" },
  { name: "Corporate law", query: "Corporate Law", icon: "▤" },
  { name: "Civil litigation", query: "Civil Litigation", icon: "⚖" },
];

const steps = [
  { title: "Tell us what happened.", description: "Describe your situation in a guided intake." },
  { title: "Discover your options.", description: "Review relevant advocates and their service details." },
  { title: "You make the choice.", description: "Send a request to the advocate you select." },
];

function Eyebrow({ children }: { children: string }) {
  return <div className={styles.eyebrow}><span className={styles.dot} aria-hidden="true" />{children}</div>;
}

function MapPreview() {
  return (
    <div className={styles.map}>
      <svg aria-hidden="true" viewBox="0 0 500 210" preserveAspectRatio="xMidYMid slice">
        <rect width="500" height="210" fill="#e9eae8" />
        <g fill="none" stroke="#fff" strokeWidth="12">
          <path d="M-20 40L520 170M-10 145L520 20M110 -20L160 230M290 -20L330 230M425 -20L385 230" />
          <path d="M0 95Q220 180 500 90" />
        </g>
        <path stroke="#d0d2d0" fill="none" strokeWidth="2" d="M0 20L500 130M0 180L500 65M60 0L100 210M205 0L250 210M355 0L400 210" />
        <circle cx="250" cy="100" r="64" fill="#f5c518" opacity=".18" />
        <circle cx="250" cy="100" r="10" fill="#f5c518" stroke="#111827" strokeWidth="4" />
        <g fill="#111827" stroke="white" strokeWidth="3">
          <circle cx="145" cy="66" r="12" />
          <circle cx="340" cy="70" r="12" />
          <circle cx="305" cy="142" r="12" />
        </g>
      </svg>
      <div className={styles.mapLabel}>Nearby advocate discovery <span>Map preview</span></div>
    </div>
  );
}

export default async function HomePage() {
  const portal = await getSignedInPortal();
  const accountHref = portal?.href ?? "/auth/signup";
  const accountLabel = portal?.label ?? "Get started";

  return (
    <div className={styles.home}>
      <header className={styles.header}>
        <nav className={`${styles.wrap} ${styles.nav}`} aria-label="Main navigation">
          <Link className={styles.logo} href="/">
            <span className={styles.logoMark} aria-hidden="true">⚖</span>
            WakeelNow<span className={styles.logoSuffix} aria-hidden="true">.</span>
          </Link>
          <div className={styles.links}>
            <a href="#services">Legal services</a>
            <a href="#how">How it works</a>
            <Link href="/auth/signup/lawyer">For advocates</Link>
          </div>
          <div className={styles.actions}>
            {!portal && <Link className={styles.signIn} href="/auth/login">Sign in</Link>}
            <Link className={`${styles.btn} ${styles.dark}`} href={accountHref}>{accountLabel} ↗</Link>
          </div>
        </nav>
      </header>

      <main className={styles.main} id="main" tabIndex={-1}>
        <div className={styles.wrap}>
          <section className={styles.hero}>
            <div>
              <Eyebrow>Legal access, reimagined for Pakistan</Eyebrow>
              <h1>Legal help.<br />On <em>your terms.</em></h1>
              <p>Find verified advocates, choose the right expertise, and get legal support when it matters most.</p>
              <div className={styles.ctas}>
                <a className={`${styles.btn} ${styles.dark}`} href="#planned">Find a lawyer ↗</a>
                <a className={`${styles.btn} ${styles.gold}`} href="#urgent">Get urgent help ↗</a>
              </div>
              <div className={styles.micro}>Built around trust, transparency and your choice.</div>
            </div>
            <div className={styles.visual}>
              <Image src="/figma/p01/2a2b8.png" alt="Advocate working in a law office" fill sizes="(max-width: 650px) 100vw, 50vw" preload />
              <div className={styles.float}><span aria-hidden="true">✓</span> &nbsp; Professional verification</div>
              <div className={styles.photoCaption}>
                <small>WAKEELNOW / LEGAL NETWORK</small>
                The right expertise.<br />At the right moment.
              </div>
            </div>
          </section>
          <div className={styles.trust}>
            <div><span className={styles.ico} aria-hidden="true">✓</span> Professional verification</div>
            <div><span className={styles.ico} aria-hidden="true">≡</span> Transparent published fees</div>
            <div><span className={styles.ico} aria-hidden="true">◎</span> You choose your advocate</div>
          </div>
        </div>

        <section className={`${styles.section} ${styles.wrap}`} id="services">
          <div className={styles.sectionHead}>
            <div>
              <Eyebrow>Two ways to get help</Eyebrow>
              <h2>Whatever happens,<br />know your next move.</h2>
            </div>
            <p>Urgent assistance or a planned consultation. One trusted place to start.</p>
          </div>
          <div className={styles.paths}>
            <article className={`${styles.path} ${styles.urgent}`} id="urgent">
              <div className={styles.eyebrow}>01 / Urgent assistance</div>
              <h3>When every minute matters.</h3>
              <p>Locate eligible advocates nearby and request immediate legal assistance.</p>
              <MapPreview />
              <Link className={`${styles.btn} ${styles.gold}`} href="/urgent-help">Request urgent help ↗</Link>
            </article>
            <article className={styles.path} id="planned">
              <div className={styles.eyebrow}>02 / Planned assistance</div>
              <h3>Make the right legal choice.</h3>
              <p>Explore expertise, compare published fees and select your own advocate.</p>
              <div className={styles.preview}>
                <div>01 &nbsp; Describe your legal matter <span aria-hidden="true">→</span></div>
                <div>02 &nbsp; Explore eligible advocates <span aria-hidden="true">→</span></div>
                <div>03 &nbsp; Choose and request a consultation <span aria-hidden="true">✓</span></div>
              </div>
              <Link className={`${styles.btn} ${styles.dark}`} href="/lawyers">Explore legal services ↗</Link>
            </article>
          </div>
        </section>

        <section className={`${styles.section} ${styles.areas}`}>
          <div className={styles.wrap}>
            <div className={styles.sectionHead}>
              <div>
                <Eyebrow>Practice areas</Eyebrow>
                <h2>Expertise for real life.</h2>
              </div>
              <Link className={`${styles.btn} ${styles.outline}`} href="/practice-areas">All practice areas ↗</Link>
            </div>
            <div className={styles.areaGrid}>
              {areas.map(({ name, query, icon }) => (
                <Link className={styles.area} href={`/practice-areas?q=${encodeURIComponent(query)}`} key={query}>
                  <span className={styles.ico} aria-hidden="true">{icon}</span>
                  <strong>{name}</strong>
                  <span aria-hidden="true">Explore →</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className={`${styles.section} ${styles.wrap}`} id="how">
          <Eyebrow>How it works</Eyebrow>
          <h2>From uncertainty to clarity.</h2>
          <div className={styles.steps}>
            {steps.map(({ title, description }, index) => (
              <div className={styles.step} key={title}>
                <b>0{index + 1}</b>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            ))}
          </div>
          <div className={styles.end}>
            <div>
              <h2>The lawyer you choose matters.</h2>
              <p>Take your next step with WakeelNow.</p>
            </div>
            <Link className={`${styles.btn} ${styles.gold}`} href={accountHref}>{accountLabel} ↗</Link>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.wrap}>
          <strong>WakeelNow.</strong>
          <span>Legal services are provided by independent practitioners.</span>
          <span>Pakistan · © WakeelNow</span>
        </div>
      </footer>
    </div>
  );
}
