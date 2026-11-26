import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/lib/auth/actions";
import { MobileMenu, QuickJump } from "./dashboard-controls";
import { WorkspaceIcon, type WorkspaceIconName } from "./icons";
import styles from "./workspace.module.css";

type Destination = { href: string; label: string; icon: WorkspaceIconName };
type NavGroup = { label: string; links: Destination[] };

const clientNav: NavGroup[] = [
  { label: "Workspace", links: [
    { href: "/client/dashboard", label: "Overview", icon: "dashboard" },
    { href: "/client/profile", label: "Profile", icon: "user" },
  ] },
  { label: "Legal services", links: [
    { href: "/client/non-emergency/start", label: "Non-emergency", icon: "briefcase" },
    { href: "/client/emergency/start", label: "Emergency", icon: "siren" },
    { href: "/client/bookings", label: "Bookings", icon: "calendar" },
    { href: "/client/cases", label: "My cases", icon: "folder" },
    { href: "/client/payments", label: "Payments", icon: "wallet" },
  ] },
  { label: "Preferences", links: [
    { href: "/client/notifications", label: "Notifications", icon: "bell" },
    { href: "/client/support", label: "Support", icon: "support" },
    { href: "/client/settings", label: "Settings", icon: "settings" },
  ] },
];

const lawyerNav: NavGroup[] = [
  { label: "Workspace", links: [
    { href: "/lawyer/dashboard", label: "Overview", icon: "dashboard" },
    { href: "/lawyer/onboarding", label: "Onboarding", icon: "user" },
    { href: "/lawyer/verification", label: "Verification", icon: "shield" },
  ] },
  { label: "Legal practice", links: [
    { href: "/lawyer/services", label: "Services", icon: "briefcase" },
    { href: "/lawyer/calendar", label: "Availability", icon: "calendar" },
    { href: "/lawyer/requests", label: "Planned requests", icon: "clipboard" },
    { href: "/lawyer/urgent", label: "Emergency requests", icon: "siren" },
    { href: "/lawyer/cases", label: "My cases", icon: "folder" },
    { href: "/lawyer/earnings", label: "Earnings", icon: "wallet" },
  ] },
  { label: "Preferences", links: [
    { href: "/lawyer/notifications", label: "Notifications", icon: "bell" },
    { href: "/lawyer/settings", label: "Settings", icon: "settings" },
  ] },
];

function WorkspaceSidebar({ role }: { role: "client" | "lawyer" }) {
  const groups = role === "client" ? clientNav : lawyerNav;
  return (
    <aside className={styles.sidebar}>
      <Link className={styles.brand} href="/">
        <span className={styles.logo}><WorkspaceIcon name="scale" /></span>
        <span>WakeelNow<span className={styles.dot}>.</span></span>
      </Link>
      <div className={styles.workspace}>
        <span className={styles.avatar}><WorkspaceIcon name="user" /></span>
        <div><strong>{role === "client" ? "Client" : "Lawyer"} workspace</strong>
          <div className={styles.small}>{role === "client" ? "Personal" : "Professional"} account</div>
        </div>
      </div>
      <nav aria-label="Workspace navigation">
        {groups.map(group => (
          <div key={group.label}>
            <div className={styles.navLabel}>{group.label}</div>
            {group.links.map(({ href, label, icon }) => {
              const active = href === `/${role}/dashboard`;
              return <Link href={href} key={href} className={active ? styles.active : undefined} aria-current={active ? "page" : undefined}>
                <WorkspaceIcon name={icon} />{label}
              </Link>;
            })}
          </div>
        ))}
      </nav>
      <div className={styles.bottom}><form action={signOut}><button type="submit"><WorkspaceIcon name="logout" />Sign out</button></form></div>
    </aside>
  );
}

export function WorkspaceDashboard({ role, title, description, children }: {
  role: "client" | "lawyer"; title: string; description: string; children: ReactNode;
}) {
  return (
    <div className={styles.dashboard} data-workspace-dashboard>
      <WorkspaceSidebar role={role} />
      <div className={styles.workspaceMain}>
        <header className={styles.header}>
          <div className={styles.breadcrumb}>
            <MobileMenu><WorkspaceSidebar role={role} /></MobileMenu>
            <span className={styles.muted}>Workspace</span><WorkspaceIcon name="chevron" /><strong>Overview</strong>
          </div>
          <div className={styles.headerActions}>
            <QuickJump />
            <Link className={styles.iconButton} href={`/${role}/notifications`} aria-label="Notifications"><WorkspaceIcon name="bell" /></Link>
            <Link className={styles.avatar} href={role === "client" ? "/client/profile" : "/lawyer/settings"} aria-label={role === "client" ? "Profile" : "Settings"}><WorkspaceIcon name="user" /></Link>
          </div>
        </header>
        <div className={styles.content}>
          <div className={styles.welcome}>
            <div>
              <div className={styles.eyebrow}>{role === "client" ? "Your legal workspace" : "Your professional workspace"}</div>
              <h1>{title}</h1>
              <p>{description}</p>
            </div>
            <div className={styles.secure}><WorkspaceIcon name="shield" />Private workspace</div>
          </div>
          {children}
          <footer className={styles.foot}><span>WakeelNow · Legal access, reimagined.</span></footer>
        </div>
      </div>
    </div>
  );
}

export function ServiceCards({ items }: { items: (Destination & { tag: string; title: ReactNode; description: string; artwork: "planned" | "urgent" })[] }) {
  return <div className={styles.services}>{items.map(item => {
    const urgent = item.artwork === "urgent";
    return (
      <article key={item.href} className={`${styles.service} ${urgent ? styles.urgent : styles.planned}`}>
        <div className={styles.tag}><WorkspaceIcon name={item.icon} />{item.tag}</div>
        <h2>{item.title}</h2>
        <p>{item.description}</p>
        <Link className={`${styles.btn}${urgent ? ` ${styles.gold}` : ""}`} href={item.href}>{item.label}<WorkspaceIcon name="external" /></Link>
        <Image className={styles.art} src={`/workspace/${item.artwork}.svg`} alt="" width={190} height={220} loading="eager" />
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
