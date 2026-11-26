import Link from "next/link";
import type { ReactNode } from "react";
import { AuthIcon } from "./auth-icon";
import styles from "./auth.module.css";

function AuthLogo({ mobile = false }: { mobile?: boolean }) {
  return (
    <Link href="/" className={mobile ? `${styles.logo} ${styles.mobileLogo}` : styles.logo}>
      <span className={styles.mark}><AuthIcon name="scale" /></span>
      WakeelNow
    </Link>
  );
}

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.authViewport} data-auth-viewport>
      <aside className={styles.brandPanel} aria-label="WakeelNow platform highlights">
        <AuthLogo />
        <div className={styles.story}>
          <p className={styles.kicker}>Legal access, reimagined</p>
          <h2>Justice begins<br />with <span>access.</span></h2>
          <p className={styles.brandLead}>The right legal support. The confidence to take your next step.</p>
          <div className={styles.trust}>
            <span><AuthIcon name="shield" />Verified advocates</span>
            <span><AuthIcon name="lock" />Private case spaces</span>
            <span>Transparent fees</span>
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
      <AuthLogo mobile />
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
            <span className={styles.tag}><AuthIcon name="lock" />{label}</span>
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
