import Link from "next/link";
import type { ReactNode } from "react";
import type { LegalMotif } from "@/components/legal-motifs";
import { WorkspaceIcon } from "./icons";
import { InteractiveLegalArt, WorkspaceHeadingArt } from "./workspace-heading-art";
import type { Destination, WorkspaceRole } from "./navigation";
import styles from "./workspace.module.css";

export function WorkspaceDashboard({ role, title, description, children }: {
  role: WorkspaceRole; title: string; description: string; children: ReactNode;
}) {
  const eyebrow = { client: "Your legal workspace", lawyer: "Your professional workspace", admin: "Platform administration" }[role];
  return (
    <>
      <div className={styles.welcome} data-workspace-heading data-dashboard-role={role}>
        <div>
          <div className={styles.eyebrow}>{eyebrow}</div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <div className={styles.secure}><WorkspaceIcon name="shield" />Private workspace</div>
        {role !== "lawyer" && <WorkspaceHeadingArt />}
      </div>
      {children}
    </>
  );
}

export function ServiceCards({ items }: { items: (Destination & { tag: string; title: ReactNode; description: string; artwork: "planned" | "urgent" | "court" | "brief"; motif?: LegalMotif })[] }) {
  return <div className={styles.services}>{items.map(item => {
    const urgent = item.artwork === "urgent";
    return (
      <article key={item.href} className={`${styles.service} ${urgent ? styles.urgent : styles.planned}`}>
        <div className={styles.tag}><WorkspaceIcon name={item.icon} />{item.tag}</div>
        <h2>{item.title}</h2>
        <p>{item.description}</p>
        <Link className={`${styles.btn}${urgent ? ` ${styles.gold}` : ""}`} href={item.href}>{item.label}<WorkspaceIcon name="external" /></Link>
        <InteractiveLegalArt className={`${styles.art} ${styles.legalArt}`}
          motif={item.motif ?? (item.icon === "shield" || item.icon === "user" ? "credentials" :
            urgent ? "location" : item.artwork === "brief" ? "briefcase" : item.artwork === "court" ? "courthouse" : "case-file")} />
      </article>
    );
  })}</div>;
}

export function DashboardMetrics({ items }: { items: (Destination & { value: string; action: string })[] }) {
  return (
    <section aria-labelledby="workspace-metrics">
      <div className={styles.sectionHead}>
        <h2 id="workspace-metrics">At a glance</h2><span className={styles.muted}>Your account overview</span>
      </div>
      <div className={styles.metrics}>
        {items.map(item => <div key={item.label} className={styles.metric}>
          <div className={styles.metricTop}>{item.label}<span className={styles.ico}><WorkspaceIcon name={item.icon} /></span></div>
          <strong>{item.value}</strong><Link className={styles.muted} href={item.href}>{item.action} →</Link>
        </div>)}
      </div>
    </section>
  );
}

export function DashboardLower({ children, actions }: { children: ReactNode; actions: (Destination & { description: string })[] }) {
  return (
    <div className={styles.lower}>
      {children}
      <section className={styles.panel} aria-labelledby="workspace-actions">
        <div className={styles.panelHead}><h2 id="workspace-actions">Quick actions</h2></div>
        <div className={styles.quick}>
          {actions.map(item => <Link key={item.href} href={item.href}>
            <span className={styles.quickIcon}><WorkspaceIcon name={item.icon} /></span>
            <span><strong>{item.label}</strong><p>{item.description}</p></span>
            <WorkspaceIcon name="chevron" className={styles.arrow} />
          </Link>)}
        </div>
      </section>
    </div>
  );
}

export function DashboardNotice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <div className={styles.notice} role={error ? "alert" : "status"}>{children}</div>;
}
