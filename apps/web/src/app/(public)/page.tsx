import { LegalArt } from "@/components/legal-art";
import type { Metadata } from "next";
import { BrandLogo } from "@/components/brand-logo";
import { Footer } from "@/components/site-header";
import Image from "next/image";
import Link from "next/link";
import { WorkspaceIcon } from "@/components/workspace/icons";
import { HeroHeadline } from "./hero-headline";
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

const urgentFeatures = [
  { icon: "pin", title: "See Who’s Nearby.", text: "Discover available legal professionals on a map." },
  { icon: "shield", title: "Know Who You’re Choosing.", text: "Review credentials, expertise and fees." },
  { icon: "arrow", title: "Reach Out Directly.", text: "Send a request to your chosen lawyer." },
  { icon: "support", title: "Stay Connected.", text: "After acceptance, communicate and track on-site assistance with consent." },
] as const;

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
            <a href="#advocates">For advocates</a>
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
              <Eyebrow>Legal access. Reimagined.</Eyebrow>
              <HeroHeadline />
              <p>Beyond relatives. Beyond referrals. Discover legal expertise, request urgent assistance, and book consultations directly.</p>
              <div className={styles.ctas}>
                <Link className={`${styles.btn} ${styles.gold}`} href="/urgent-help">Get Urgent Legal Help <span aria-hidden="true">↗</span></Link>
                <a className={`${styles.btn} ${styles.heroOutline}`} href="#services">Explore Legal Services <span aria-hidden="true">↗</span></a>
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
              <p>Compare credentials, services and fees before choosing an advocate.</p>
            </header>
            <div><LegalArt motif="credentials" size={122} /> Professional credential verification</div>
            <div><LegalArt motif="wallet" size={122} /> Published services and fees</div>
            <div><LegalArt motif="advocate" size={122} /> Your choice of advocate</div>
          </section>
        </div>

        <section className={`${styles.section} ${styles.wrap} ${styles.services}`} id="services">
          <div className={styles.sectionHead}>
            <h2>Two ways to get legal assistance</h2>
          </div>
          <div className={styles.paths}>
            <article className={`${styles.path} ${styles.urgent}`} id="urgent">
              <div className={styles.pathHeading}><div className={styles.eyebrow}>On-demand legal assistance</div></div>
              <h3>A Legal Emergency. Not the Time to Ask Around.</h3>
              <p>When every minute matters, you shouldn’t be calling relatives to find a lawyer.</p>
              <ul className={styles.urgentFeatures}>
                {urgentFeatures.map(({ icon, title, text }) => <li key={title}>
                  <WorkspaceIcon name={icon} />
                  <div><strong>{title}</strong><span>{text}</span></div>
                </li>)}
              </ul>
              <LegalArt className={styles.urgentScene} motif="urgent-assistance" size={480} />
              <Link className={`${styles.btn} ${styles.gold}`} href="/urgent-help">Get Urgent Legal Help ↗</Link>
            </article>
            <article className={styles.path} id="planned">
              <div className={styles.pathHeading}><div className={styles.eyebrow}>Planned assistance</div></div>
              <h3>Choose an advocate who fits your matter.</h3>
              <p>From family and property matters to business and civil disputes, explore relevant professionals and compare their published services and fees before choosing an advocate.</p>
              <LegalArt className={styles.consultationScene} motif="consultation-room" size={360} />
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
              <div className={styles.practiceAction}><LegalArt motif="practice-neighbourhood" size={360} />
                <Link className={`${styles.btn} ${styles.outline}`} href="/practice-areas">
                  <span>Explore all practice areas</span><span aria-hidden="true">↗</span>
                </Link>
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
          <div className={styles.sectionHead} id="advocates">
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
