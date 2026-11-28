import type { Metadata } from "next";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { WorkspaceIcon, type WorkspaceIconName } from "@/components/workspace/icons";
import { EmergencyPreview, EmergencyMap } from "./emergency-preview";
import styles from "./how-it-works.module.css";

export const metadata: Metadata = {
  title: "How it works | WakeelNow",
  description: "See how to find an advocate, request urgent or planned legal help, and manage your engagement with WakeelNow.",
};

function ButtonLink({ href, children, outline = false }: { href: string; children: string; outline?: boolean }) {
  return <Link className={outline ? styles.outline : styles.button} href={href}>{children}<WorkspaceIcon name="arrow" /></Link>;
}

function Window({ title, icon, children }: { title: string; icon: WorkspaceIconName; children: React.ReactNode }) {
  return <div className={styles.window}>
    <div className={styles.windowBar}><WorkspaceIcon name={icon} /><strong>{title}</strong><span>Product preview</span></div>
    <div className={styles.windowBody}>{children}</div>
  </div>;
}

function Discovery({ planned = false }: { planned?: boolean }) {
  return <Window title="Find a lawyer" icon="search">
    <div className={styles.filters}><span>Practice area</span><span>City</span><span>Consultation mode</span></div>
    <div className={styles.discovery}>
      <div className={styles.profileTile}><span className={styles.tileIcon}><WorkspaceIcon name="user" /></span><div><strong>Advocate profile</strong><p>Practice areas and professional details</p></div></div>
      <div className={styles.record}><span>Published services</span><strong>Review consultation details</strong></div>
      <div className={styles.record}><span>Availability</span><strong>View appointment options</strong></div>
      {planned && <details className={styles.record}>
        <summary>How to book a consultation</summary>
        <p>Choose a published service and an available slot, then review the fee before submitting your request.</p>
        <Link href="/client/non-emergency/start">Start a planned request</Link>
      </details>}
    </div>
  </Window>;
}

const steps: { label: string; title: string; copy: string; icon: WorkspaceIconName; rows: [string, string][] }[] = [
  { label: "Describe", title: "Start with your situation, not a list of phone numbers.", copy: "Describe your legal matter or choose a relevant practice area. A guided intake gives you a clear place to start.", icon: "clipboard", rows: [["Practice area", "Family law"], ["Your legal matter", "Describe what happened"], ["Consultation mode", "Choose the format that works for you"]] },
  { label: "Discover", title: "Find professionals whose expertise fits your matter.", copy: "Explore relevant advocates, check availability, and review services and published fees before reaching out.", icon: "search", rows: [] },
  { label: "Choose", title: "You decide which advocate to contact.", copy: "Review the professional details and send your request directly to the advocate you choose. The lawyer can then review and respond.", icon: "user", rows: [["Selected advocate", "Review professional profile"], ["Consultation", "Review the published service and fee"], ["Request", "Send to your selected advocate"]] },
  { label: "Connect", title: "Finding your lawyer is just the beginning.", copy: "Once an engagement is established, keep conversations, documents, consultation controls and case activity together in your workspace.", icon: "folder", rows: [["Messages", "Conversation with your advocate"], ["Documents", "Files shared for this case"], ["Case activity", "Consultation and engagement updates"]] },
];

const values: { title: string; copy: string; icon: WorkspaceIconName }[] = [
  { title: "Professional verification", copy: "Review professional information supported by a credential verification process.", icon: "shield" },
  { title: "Transparent service details", copy: "Understand published services and fees before requesting a consultation.", icon: "clipboard" },
  { title: "Direct client choice", copy: "Explore your options and choose the advocate you want to contact.", icon: "user" },
];

export default function Page() {
  return <div className={styles.page} data-how-it-works>
    <section className={styles.hero}>
      <div className={`${styles.wrap} ${styles.heroGrid}`}>
        <div className={styles.heroCopy}>
          <p className={styles.kicker}>The way legal help should work</p>
          <h1>Finding the right lawyer shouldn’t depend on <em>who you know.</em></h1>
          <p className={styles.lead}>For too long, finding legal assistance has meant asking around, chasing referrals, and hoping the right connection comes through. WakeelNow offers a more direct way to discover relevant expertise, choose your advocate, and get the help your situation requires.</p>
          <div className={styles.actions}><ButtonLink href="/lawyers">Find the Right Lawyer</ButtonLink><ButtonLink href="/urgent-help" outline>Get Urgent Legal Help</ButtonLink></div>
          <p className={styles.trust}><WorkspaceIcon name="shield" /> Your legal matter deserves more than a random referral.</p>
        </div>
        <div className={styles.stage}>
          <div className={styles.desktop}><Discovery /></div>
          <div className={styles.connector} aria-hidden="true" />
          <div className={styles.service}><WorkspaceIcon name="clipboard" /><div><strong>Published service details</strong><span>Review scope and fees</span></div></div>
          <div className={styles.phone}><div className={styles.phoneBar}><WorkspaceIcon name="pin" /> Emergency map</div><EmergencyMap stage={0} /><div className={styles.phoneSheet}>Nearby lawyer discovery <small>Interface preview</small></div></div>
        </div>
      </div>
    </section>

    <section className={`${styles.section} ${styles.wrap}`}>
      <p className={styles.kicker}>The referral problem</p>
      <h2>Legal help shouldn’t be limited to the people in your contact list.</h2>
      <p className={styles.intro}>When a legal problem arises, people often turn to friends, relatives, and personal connections to find an advocate. The process can mean repeated calls, uncertain recommendations, and valuable time lost before the right conversation even begins.</p>
      <div className={styles.comparison}>
        <div className={styles.oldWay}><h3>A referral search</h3><div className={styles.network}><span><WorkspaceIcon name="user" /> Ask a contact</span><span><WorkspaceIcon name="support" /> Wait for a callback</span><span><WorkspaceIcon name="search" /> Check the expertise</span><span><WorkspaceIcon name="clipboard" /> Ask about services</span></div></div>
        <div className={styles.newWay}><h3>With WakeelNow</h3><ol>{["Choose a practice area", "Review relevant profiles and published fees", "Select an advocate and send a request"].map((label, index) => <li key={label}><span>0{index + 1}</span>{label}</li>)}</ol></div>
      </div>
      <p className={styles.takeaway}>The problem isn’t always a lack of legal expertise. It’s finding a clear way to reach it.</p>
    </section>

    <section className={styles.paths}>
      <div className={`${styles.section} ${styles.wrap}`}>
        <p className={styles.kicker}>Two ways to seek help</p>
        <h2>Some legal matters can be planned. Others can’t wait for a referral.</h2>
        <p className={styles.intro}>Choose a path based on how urgently you need assistance.</p>
        <article className={`${styles.feature} ${styles.urgent}`}>
          <div><p className={styles.kicker}>Emergency legal assistance</p><h3>Legal emergencies don’t wait for referrals.</h3><p>Find eligible, available advocates nearby, review their services, and send an urgent request to the professional you choose. The lawyer must accept before the engagement can proceed.</p><ButtonLink href="/urgent-help">Request Urgent Legal Help</ButtonLink></div>
          <EmergencyPreview />
        </article>
        <article className={styles.feature}>
          <div><p className={styles.kicker}>Planned legal assistance</p><h3>The right legal expertise shouldn’t be a matter of who you know.</h3><p>For family, property, business or civil matters, explore relevant professionals, compare their services and published fees, and choose who to approach for a consultation.</p><ButtonLink href="/lawyers">Explore Legal Services</ButtonLink></div>
          <Discovery planned />
        </article>
      </div>
    </section>

    <section className={`${styles.section} ${styles.wrap}`}>
      <p className={styles.kicker}>The client journey</p>
      <h2>From asking around to making an informed choice.</h2>
      <p className={styles.intro}>Start with your legal matter, then explore your options and decide how to proceed.</p>
      <ol className={styles.sequence}>
        {steps.map(({ label, title, copy, icon, rows }, index) => <li key={label}>
          <div><p className={styles.kicker}>0{index + 1} / {label}</p><h3>{title}</h3><p>{copy}</p></div>
          {rows.length ? <Window title={label === "Connect" ? "Case workspace" : label === "Choose" ? "Review your request" : "Guided intake"} icon={icon}>{rows.map(([key, value]) => <div className={styles.record} key={key}><span>{key}</span><strong>{value}</strong></div>)}</Window> : <Discovery />}
        </li>)}
      </ol>
    </section>

    <section className={styles.advocates}>
      <div className={`${styles.section} ${styles.wrap} ${styles.heroGrid}`}>
        <div><p className={styles.kicker}>For legal professionals</p><h2>Expertise means little if the right clients can’t find you.</h2><p className={styles.intro}>Build your practice beyond word of mouth. Present your expertise, publish legal services, manage availability and receive relevant client requests. Onboarding includes manual review of professional credentials.</p><ButtonLink href="/auth/signup/lawyer">Join as an Advocate</ButtonLink></div>
        <Window title="Lawyer workspace" icon="dashboard">
          <div className={styles.filters}><span>Professional profile</span><span>Services</span><span>Availability</span></div>
          <div className={styles.record}><span>Availability calendar</span><strong>Manage consultation windows</strong></div>
          <div className={styles.inbox}><div className={styles.record}><span>Client request</span><strong>Consultation request</strong></div><div className={styles.record}><span>Lawyer inbox</span><strong>Accept or decline</strong></div></div>
        </Window>
      </div>
    </section>

    <section className={`${styles.section} ${styles.wrap}`}>
      <p className={styles.kicker}>Trust and transparency</p>
      <h2>Choosing a lawyer is too important to leave to chance.</h2>
      <p className={styles.intro}>Review credential information, service details and fees so you understand what’s offered and who you’re contacting.</p>
      <div className={styles.values}>{values.map(({ title, copy, icon }, index) => <article key={title}><span className={styles.tileIcon}><WorkspaceIcon name={icon} /></span><div><h3>{title}</h3><p>{copy}</p></div><span aria-hidden="true">0{index + 1}</span></article>)}</div>
    </section>

    <section className={styles.closing}>
      <div className={`${styles.section} ${styles.wrap}`}>
        <div className={styles.brandConnection}><WorkspaceIcon name="user" /><span /><BrandLogo onDark /><span /><WorkspaceIcon name="briefcase" /></div>
        <h2>Legal problems are complicated enough. Finding the right help shouldn’t be.</h2>
        <p className={styles.intro}>Whether you’re facing an urgent situation or planning your next legal step, WakeelNow brings legal needs and professional expertise closer together.</p>
        <div className={styles.actions}><ButtonLink href="/lawyers">Find Your Lawyer</ButtonLink><ButtonLink href="/auth/signup/lawyer" outline>Join as an Advocate</ButtonLink></div>
        <p className={styles.brandLine}>WakeelNow — Where legal needs meet legal expertise.</p>
      </div>
    </section>
  </div>;
}
