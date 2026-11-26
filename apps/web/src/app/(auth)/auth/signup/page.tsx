import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth-shell";
import { returnPath } from "@/lib/auth/return-path";
import { getSignedInPortal } from "@/lib/auth/server";
import styles from "@/components/auth.module.css";

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = returnPath((await searchParams).next);
  const portal = await getSignedInPortal();
  if (portal) redirect(next ?? portal.href);
  const clientHref = next ? `/auth/signup/client?${new URLSearchParams({ next })}` : "/auth/signup/client";
  const loginHref = next ? `/auth/login?${new URLSearchParams({ next })}` : "/auth/login";

  return (
    <AuthCard title="Create an account" description="Choose how you want to use WakeelNow. Use an email address you can verify." label="Registration" loginHref={loginHref}>
      <div className={styles.roleGrid}>
        <Link href={clientHref} className={`${styles.roleCard} ${styles.roleCardPrimary}`}>
          <div className={styles.roleCardTop}>
            <span className={styles.roleBadge}>For Clients</span>
            <span aria-hidden="true">→</span>
          </div>
          <h2>Client registration</h2>
          <p>Browse verified advocates, compare published fees, book consultations, or request urgent legal help.</p>
          <span className={styles.roleCta}>Continue as a client →</span>
        </Link>

        <Link href="/auth/signup/lawyer" className={styles.roleCard}>
          <div className={styles.roleCardTop}>
            <span className={styles.roleBadge}>For Advocates</span>
            <span aria-hidden="true">→</span>
          </div>
          <h2>Lawyer registration information</h2>
          <p>Submit your Bar Council enrollment, CNIC, and credentials for manual review to publish services.</p>
          <span className={styles.roleCta}>Continue as an advocate →</span>
        </Link>
      </div>
      <div className={styles.authLinks}>
        <p>Already have an account? <Link href={loginHref}>Sign in</Link></p>
      </div>
    </AuthCard>
  );
}
