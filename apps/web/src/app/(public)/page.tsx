import { LegalArt } from "@/components/legal-art";
import type { Metadata } from "next";
import { BrandLogo } from "@/components/brand-logo";
import { Footer } from "@/components/site-header";
import Image from "next/image";
import Link from "next/link";
import styles from "./home.module.css";

export const metadata: Metadata = {
  title: "WakeelNow — Find the right lawyer in Pakistan",
  description: "Discover relevant advocates in Pakistan, review published services and fees, and choose who to contact for planned or urgent legal help.",
};

const areas = [
  { name: "Family law", query: "Family Law", motif: "family-law" },
  { name: "Property & real estate", query: "Property", motif: "real-estate" },
  { name: "Corporate law", query: "Corporate Law", motif: "corporate-law" },
  { name: "Civil litigation", query: "Civil Litigation", motif: "civil-litigation" },
] as const;

const steps = [
  { title: "Tell us what happened.", description: "Start with your legal matter or choose the practice area you need." },
  { title: "Discover relevant advocates.", description: "Explore available professionals, their expertise, services and published fees." },
  { title: "Choose who to contact.", description: "Send your request directly to the lawyer you select." },
];

function Eyebrow({ children }: { children: string }) {
  return <div className={styles.eyebrow}><span className={styles.dot} aria-hidden="true" />{children}</div>;
}

export default function HomePage() {
  return (
    <div className={styles.home}>
      <header className={styles.header}>
        <div className={styles.headerNote}>Legal assistance in Pakistan <Link href="/practice-areas">Browse practice areas ↗</Link></div>
        <nav className={`${styles.wrap} ${styles.nav}`} aria-label="Main navigation">
          <BrandLogo className={styles.logo} onDark />
          <div className={styles.links}>
            <a href="#services">Legal services</a>
            <a href="#how">How it works</a>
            <Link href="/auth/signup/lawyer">For advocates</Link>
          </div>
          <div className={styles.actions}>
            <Link className={styles.signIn} href="/auth/login">Log in</Link>
            <Link className={`${styles.btn} ${styles.gold}`} href="/auth/signup">Get started ↗</Link>
          </div>
        </nav>
      </header>

      <main className={styles.main} id="main" tabIndex={-1}>
        <div className={styles.wrap}>
          <section className={styles.hero}>
            <div className={styles.heroCopy}>
              <Eyebrow>Planned consultations and urgent legal help</Eyebrow>
              <h1>Find a lawyer. <em>On your terms.</em></h1>
              <p>Explore independent advocates across Pakistan. Compare published services and fees, then choose who to contact.</p>
              <div className={styles.ctas}>
                <Link className={`${styles.btn} ${styles.gold}`} href="/lawyers">Find a lawyer <span aria-hidden="true">↗</span></Link>
                <Link className={`${styles.btn} ${styles.heroOutline}`} href="/urgent-help">Get urgent legal help <span aria-hidden="true">↗</span></Link>
              </div>
            </div>
            <div className={styles.visual}>
              <Image src="/figma/public-heroes/homepage-judge.jpg" alt="" fill sizes="100vw" preload />
            </div>
          </section>
          <Link className={styles.guideLink} href="/urgent-help/walkthrough" prefetch={false}>
            <LegalArt motif="location" size={42} />
            <span><strong>3D Guide</strong><small>Urgent help walkthrough</small></span>
            <span className={styles.guideArrow} aria-hidden="true">↗</span>
          </Link>
          <section className={styles.trust} aria-labelledby="home-trust">
            <header>
              <h2 id="home-trust">Know who you’re choosing.</h2>
              <p>Review professional information, published services and fees. WakeelNow reviews submitted credentials as part of professional verification, and you decide who to contact.</p>
            </header>
            <div><LegalArt motif="credentials" size={122} /> Professional credential verification</div>
            <div><LegalArt motif="wallet" size={122} /> Published services and fees</div>
            <div><LegalArt motif="advocate" size={122} /> Your choice of advocate</div>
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
              <div className={styles.pathHeading}><div className={styles.eyebrow}>Urgent assistance</div><LegalArt motif="location" size={96} /></div>
              <h3>Legal emergencies don’t wait for referrals.</h3>
              <p>When time is short, discover eligible advocates who are available nearby, review their profiles and send an urgent request to the lawyer you choose.</p>
              <div className={styles.preview}>
                <div>01 &nbsp; Share your location and legal issue <span aria-hidden="true">→</span></div>
                <div>02 &nbsp; Review available advocates <span aria-hidden="true">→</span></div>
                <div>03 &nbsp; Send an urgent request <span aria-hidden="true">✓</span></div>
              </div>
              <Link className={`${styles.btn} ${styles.gold}`} href="/urgent-help">Request Urgent Help ↗</Link>
            </article>
            <article className={styles.path} id="planned">
              <div className={styles.pathHeading}><div className={styles.eyebrow}>Planned assistance</div><LegalArt motif="advocate" size={96} /></div>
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
              <div className={styles.pathHeading}><LegalArt motif="law-book" size={96} />
                <Link className={`${styles.btn} ${styles.outline}`} href="/practice-areas">Explore All Practice Areas ↗</Link>
              </div>
            </div>
            <div className={styles.areaGrid}>
              {areas.map(({ name, query, motif }) => (
                <Link className={styles.area} href={`/practice-areas?q=${encodeURIComponent(query)}`} key={query}>
                  <LegalArt motif={motif} size={96} />
                  <div><strong>{name}</strong><span aria-hidden="true">Explore →</span></div>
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

      <Footer />
    </div>
  );
}
