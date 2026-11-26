"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import styles from "./auth.module.css";

const PILLARS = [
  {
    id: "verified",
    label: "Bar Verification",
    title: "Every advocate is manually verified",
    body: "Bar Council enrollment certificates, CNIC identity, and active association credentials are reviewed before listing.",
  },
  {
    id: "encrypted",
    label: "Encrypted Rooms",
    title: "Private client-counsel workspaces",
    body: "Share case briefs, documents, and messages in dedicated portal rooms with role-gated access control.",
  },
  {
    id: "fees",
    label: "Transparent Fees",
    title: "Published PKR consultation pricing",
    body: "Review consultation modes, duration, and exact fees up front before you confirm a booking.",
  },
] as const;

export function AuthShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [pillarIdx, setPillarIdx] = useState(0);

  // Preserve the dedicated full-width advocate dossier layout for lawyer signup
  if (pathname === "/auth/signup/lawyer") {
    return <>{children}</>;
  }

  const current = PILLARS[pillarIdx];
  const isLogin = pathname === "/auth/login";
  const isSignup = pathname.startsWith("/auth/signup");
  const isRecover = pathname === "/auth/recover" || pathname === "/auth/verify";

  return (
    <div className={styles.authViewport} data-auth-viewport>
      <aside className={styles.brandPanel} aria-label="WakeelNow platform highlights">
        <div className={styles.brandTop}>
          <p className={styles.brandEyebrow}>WakeelNow Legal Platform</p>
          <h2>Verified legal counsel, on your terms.</h2>
          <p className={styles.brandLead}>
            Access bar-verified advocates, transparent consultation fees, and dedicated case rooms across Pakistan.
          </p>
        </div>

        <div className={styles.pillarBox}>
          <div className={styles.pillarTabs} role="tablist" aria-label="Platform pillars">
            {PILLARS.map((pillar, idx) => (
              <button
                key={pillar.id}
                type="button"
                role="tab"
                aria-selected={idx === pillarIdx}
                className={idx === pillarIdx ? styles.pillarTabActive : styles.pillarTab}
                onClick={() => setPillarIdx(idx)}
              >
                {pillar.label}
              </button>
            ))}
          </div>
          <div className={styles.pillarBody} role="tabpanel">
            <strong>{current.title}</strong>
            <p>{current.body}</p>
          </div>
        </div>

        <div className={styles.brandFooter}>
          <span>Independent legal practitioners</span>
          <Link href="/verification">Verification standards</Link>
          <Link href="/help">Help center</Link>
        </div>
      </aside>

      <div className={styles.formPanel}>
        <nav className={styles.authSwitch} aria-label="Account sections">
          <Link href="/auth/login" aria-current={isLogin ? "page" : undefined}>Sign in</Link>
          <Link href="/auth/signup" aria-current={isSignup ? "page" : undefined}>Create account</Link>
          <Link href="/auth/recover" aria-current={isRecover ? "page" : undefined}>Recovery</Link>
        </nav>
        <div className={styles.authContainer}>
          {children}
        </div>
      </div>
    </div>
  );
}

export function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.authCard}>
      <header className={styles.authHeader}>
        <h1>{title}</h1>
        <p>{description}</p>
      </header>
      {children}
    </section>
  );
}
