import Link from "next/link";
import type { ReactNode } from "react";
import { AccountPicture, ProfilePicture } from "./picture";
import { WorkspaceIcon, type WorkspaceIconName } from "../workspace/icons";
import { WorkspaceHeadingArt } from "../workspace/workspace-heading-art";
import { AuthForm } from "../auth-form";
import { requestProfilePasswordSetup } from "@/lib/auth/actions";
import styles from "./profile.module.css";

export function ProfileSection({ title, description, icon, children }: {
  title: string; description: string; icon: WorkspaceIconName; children: ReactNode;
}) {
  return (
    <section className={styles.formSection}>
      <div className={styles.sectionTitle}>
        <span className={styles.icon}><WorkspaceIcon name={icon} /></span>
        <div><h2>{title}</h2><p>{description}</p></div>
      </div>
      <div className={styles.fields}>{children}</div>
    </section>
  );
}

export function AccountProfile({ role, name, children }: {
  role: "client" | "lawyer" | "admin"; name?: string | null; children: ReactNode;
}) {
  const title = { client: "Client", lawyer: "Lawyer", admin: "Admin" }[role];
  return (
    <div className={styles.profile}>
      <header className={styles.heading} data-workspace-heading>
        <div className="workspace-eyebrow">Account settings</div>
        <h1>Your profile</h1>
        <p>{role === "client" ? "Manage your personal details and legal service preferences." : "Review your account details and manage your workspace preferences."}</p>
        <WorkspaceHeadingArt />
      </header>
      <section className={styles.banner} aria-label="Account overview">
        <div className={styles.bannerIdentity}>
          {role !== "admin" && <AccountPicture />}
          <div><h2>{name || `Your ${role} profile`}</h2><p>{title} workspace</p></div>
        </div>
        <span className={styles.badge}><WorkspaceIcon name="shield" />{title} account</span>
      </section>
      <div className={styles.grid}>
        <div className={styles.formCard}>{children}</div>
        <aside aria-label="Profile resources" className={styles.side}>
          {role !== "admin" && <section className={styles.sideCard}><ProfilePicture /></section>}
          {role !== "admin" && <section className={styles.sideCard}>
            <span className={styles.icon}><WorkspaceIcon name="shield" /></span>
            <h2>Set up a sign-in password</h2>
            <p>We’ll send a link to your account email. Once you set a WakeelNow password, you can sign in with it or continue with Google.</p>
            <AuthForm action={requestProfilePasswordSetup} label="Send password setup link" />
          </section>}
          <section className={styles.sideCard}>
            <span className={styles.icon}><WorkspaceIcon name="shield" /></span>
            <h2>Your information matters</h2>
            <p>Keep your account details up to date.</p>
            <Link href={`/${role}/settings`}>Account settings <WorkspaceIcon name="chevron" /></Link>
          </section>
          <section className={styles.sideCard}>
            <span className={styles.icon}><WorkspaceIcon name="support" /></span>
            <h2>Need a hand?</h2>
            <p>Get assistance with your profile or account details.</p>
            <Link href={role === "client" ? "/client/support" : "/help"}>Get help <WorkspaceIcon name="chevron" /></Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
