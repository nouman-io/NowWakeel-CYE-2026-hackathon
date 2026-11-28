import { LegalArt } from "@/components/legal-art";
import type { Metadata } from "next";
import { BrandLogo } from "@/components/brand-logo";
import Image from "next/image";
import Link from "next/link";
import styles from "./home.module.css";

export const metadata: Metadata = {
  title: "WakeelNow — Find the right lawyer in Pakistan",
  description: "Discover relevant advocates in Pakistan, review published services and fees, and choose who to contact for planned or urgent legal help.",
};

const areas = [
  { name: "Family law", query: "Family Law", icon: "♧" },
  { name: "Property & real estate", query: "Property", icon: "⌂" },
  { name: "Corporate law", query: "Corporate Law", icon: "▤" },
  { name: "Civil litigation", query: "Civil Litigation", icon: "⚖" },
];

const steps = [
  { title: "Tell us what happened.", description: "Start with your legal matter or choose the practice area you need." },
  { title: "Discover relevant advocates.", description: "Explore available professionals, their expertise, services and published fees." },
  { title: "Choose who to contact.", description: "Send your request directly to the lawyer you select." },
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

export default function HomePage() {
  return (
    <div className={styles.home}>
      <header className={styles.header}>
        <nav className={`${styles.wrap} ${styles.nav}`} aria-label="Main navigation">
          <BrandLogo className={styles.logo} />
          <div className={styles.links}>
            <a href="#services">Legal services</a>
            <a href="#how">How it works</a>
            <Link href="/auth/signup/lawyer">For advocates</Link>
          </div>
          <div className={styles.actions}>
            <Link className={`${styles.btn} ${styles.dark}`} href="/auth/login">Log in ↗</Link>
          </div>
        </nav>
      </header>

      <main className={styles.main} id="main" tabIndex={-1}>
        <div className={styles.wrap}>
          <section className={styles.hero}>
            <div>
              <Eyebrow>Legal access, reimagined for Pakistan</Eyebrow>
              <h1><span>Finding the right lawyer</span>{" "}<span>shouldn’t depend on</span>{" "}<em>who you know.</em></h1>
              <p>In Pakistan, finding a lawyer often starts with asking around. WakeelNow lets you explore relevant advocates, compare published services and fees, and choose who to contact for urgent or planned help.</p>
              <div className={styles.ctas}>
                <a className={`${styles.btn} ${styles.dark}`} href="#planned">Find the Right Lawyer ↗</a>
                <a className={`${styles.btn} ${styles.gold}`} href="#urgent">Get Urgent Legal Help ↗</a>
              </div>
              <div className={styles.micro}>Your legal matter deserves more than a random referral.</div>
            </div>
            <div className={styles.visual}>
              <Image src="/figma/p01/2a2b8.png" alt="Advocate working in a law office" fill sizes="(max-width: 650px) 100vw, 50vw" preload />
              <div className={styles.float}><span aria-hidden="true">✓</span> &nbsp; Professional verification</div>
              <div className={styles.photoCaption}>
                <small>WAKEELNOW / LEGAL NETWORK</small>
                The right expertise.<br />Without the endless referrals.
              </div>
            </div>
          </section>
          <section className={styles.trust} aria-labelledby="home-trust">
            <header>
              <h2 id="home-trust">Know who you’re choosing.</h2>
              <p>Review professional information, published services and fees. WakeelNow reviews submitted credentials as part of professional verification, and you decide who to contact.</p>
            </header>
            <div><span className={styles.ico} aria-hidden="true">✓</span> Professional credential verification</div>
            <div><span className={styles.ico} aria-hidden="true">≡</span> Published services and fees</div>
            <div><span className={styles.ico} aria-hidden="true">◎</span> Your lawyer. Your choice.</div>
          </section>
        </div>

        <section className={`${styles.section} ${styles.wrap}`} id="services">
          <div className={styles.sectionHead}>
            <div>
              <Eyebrow>Two ways to get legal assistance</Eyebrow>
              <h2>Some legal matters can be planned. Others can’t afford to wait for a referral.</h2>
            </div>
            <div className={styles.sectionCopy}>
              <p>Legal help shouldn’t be limited to the people in your contact list. Asking friends and relatives takes time, especially when a matter is urgent.</p>
              <p>Capable advocates can also be hard to find outside their own networks. WakeelNow gives both sides a more direct place to start.</p>
            </div>
          </div>
          <div className={styles.paths}>
            <article className={`${styles.path} ${styles.urgent}`} id="urgent">
              <div className={styles.pathHeading}><div className={styles.eyebrow}>Urgent assistance</div><LegalArt motif="location" size={66} /></div>
              <h3>Legal emergencies don’t wait for referrals.</h3>
              <p>When time is short, discover eligible advocates who are available nearby, review their profiles and send an urgent request to the lawyer you choose.</p>
              <MapPreview />
              <Link className={`${styles.btn} ${styles.gold}`} href="/urgent-help">Request Urgent Help ↗</Link>
            </article>
            <article className={styles.path} id="planned">
              <div className={styles.pathHeading}><div className={styles.eyebrow}>Planned assistance</div><LegalArt motif="advocate" size={66} /></div>
              <h3>Choose an advocate who fits your matter.</h3>
              <p>From family and property matters to business and civil disputes, explore relevant professionals and compare their published services and fees before choosing an advocate.</p>
              <div className={styles.preview}>
                <div>01 &nbsp; Describe your legal matter <span aria-hidden="true">→</span></div>
                <div>02 &nbsp; Explore eligible advocates <span aria-hidden="true">→</span></div>
                <div>03 &nbsp; Choose and request a consultation <span aria-hidden="true">✓</span></div>
              </div>
              <Link className={`${styles.btn} ${styles.dark}`} href="/lawyers">Explore Legal Services ↗</Link>
            </article>
          </div>
        </section>

        <section className={`${styles.section} ${styles.areas}`}>
          <div className={styles.wrap}>
            <div className={styles.sectionHead}>
              <div>
                <Eyebrow>Legal expertise for real-life matters</Eyebrow>
                <h2>Different legal problems require different expertise.</h2>
                <p>Explore WakeelNow’s practice areas to find advocates whose expertise fits your situation.</p>
              </div>
              <div className={styles.pathHeading}><LegalArt motif="law-book" size={66} />
                <Link className={`${styles.btn} ${styles.outline}`} href="/practice-areas">Explore All Practice Areas ↗</Link>
              </div>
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
          <Eyebrow>A clearer way to get started</Eyebrow>
          <h2>From asking around to making an informed choice.</h2>
          <p>Start with what you need, then compare the options before sending a request.</p>
          <div className={styles.steps}>
            {steps.map(({ title, description }, index) => (
              <div className={styles.step} key={title}>
                <b>0{index + 1}</b>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            ))}
          </div>
          <div className={styles.sectionHead}>
            <div>
              <Eyebrow>Built for legal professionals</Eyebrow>
              <h2>Help the right clients find your expertise.</h2>
              <p>Reach people beyond your referral network. Present your expertise, publish services, manage availability and receive relevant client requests. Advocate onboarding includes manual credential review.</p>
            </div>
            <Link className={`${styles.btn} ${styles.outline}`} href="/auth/signup/lawyer">Join as an Advocate ↗</Link>
          </div>
          <div className={styles.end}>
            <div>
              <h2>The right legal help should be within reach.</h2>
              <p>Find an advocate for your matter or make your practice easier to discover.</p>
            </div>
            <div className={styles.ctas}>
              <Link className={`${styles.btn} ${styles.gold}`} href="/lawyers">Find a Lawyer ↗</Link>
              <Link className={`${styles.btn} ${styles.outline}`} href="/auth/signup/lawyer">Join as an Advocate ↗</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.wrap}>
          <BrandLogo className={styles.footerLogo} />
          <span>Where legal needs meet legal expertise.</span>
          <span>Legal services are provided by independent practitioners.</span>
          <span>Pakistan · © WakeelNow</span>
        </div>
      </footer>
    </div>
  );
}
