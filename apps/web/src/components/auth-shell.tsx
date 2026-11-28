import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLogo } from "./brand-logo";
import { AuthIcon } from "./auth-icon";
import { LegalArt } from "./legal-art";
import styles from "./auth.module.css";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.authViewport} data-auth-viewport>
      <aside className={styles.brandPanel} aria-label="WakeelNow platform highlights">
        <BrandLogo onDark />
        <div className={styles.story}>
          <p className={styles.kicker}>Legal access, reimagined</p>
          <h2>Finding the right lawyer shouldn’t depend on <span>who you know.</span></h2>
          <p className={styles.brandLead}>From urgent legal emergencies to planned consultations, WakeelNow connects you with relevant legal professionals — without the endless search for referrals.</p>
          <div className={styles.trust}>
            <span><AuthIcon name="shield" />Professional verification</span>
            <span><AuthIcon name="lock" />Private case spaces</span>
            <span><AuthIcon name="receipt" />Transparent fees</span>
          </div>
        </div>
      </aside>
      {children}
    </div>
  );
}

export function AuthCard({
  title,
  description,
  children,
  label = "Account access",
  signupHref,
  loginHref = "/auth/login",
}: {
  title: string;
  description: string;
  children: ReactNode;
  label?: string;
  signupHref?: string;
  loginHref?: string;
}) {
  return (
    <div className={styles.formPanel}>
      <BrandLogo className={styles.mobileLogo} />
      <nav className={styles.top} aria-label="Account navigation">
        <Link href="/"><AuthIcon name="back" />Back to home</Link>
        {signupHref ? (
          <Link href={signupHref}>New here? <strong>Create account ↗</strong></Link>
        ) : (
          <Link href={loginHref}><strong>Sign in ↗</strong></Link>
        )}
      </nav>
      <div className={styles.center}>
        <section className={styles.authCard} aria-labelledby="auth-title">
          <header className={styles.authHeader}>
            <div className={styles.authArtRow}><span className={styles.tag}><AuthIcon name="lock" />{label}</span>
              <LegalArt motif={label === "Advocate registration" ? "advocate" : "credentials"} size={116} />
            </div>
            <h1 id="auth-title">{title}</h1>
            <p>{description}</p>
          </header>
          {children}
        </section>
      </div>
      <footer className={styles.foot}>
        <span>© WakeelNow</span>
        <div><Link href="/">Visit website</Link><Link href="/help">Account help</Link></div>
      </footer>
    </div>
  );
}
