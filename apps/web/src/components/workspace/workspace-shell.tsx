"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AccountPicture } from "@/components/profile/picture";
import { BrandLogo } from "@/components/brand-logo";
import { signOut } from "@/lib/auth/actions";
import { MobileMenu, QuickJump } from "./dashboard-controls";
import { WorkspaceIcon } from "./icons";
import { workspaceDestination, workspaceNav, type Destination, type WorkspaceRole } from "./navigation";
import styles from "./workspace.module.css";

const accounts = {
  client: { title: "Client", description: "Personal account", href: "/client/profile", label: "Profile" },
  lawyer: { title: "Lawyer", description: "Professional account", href: "/lawyer/profile", label: "Profile" },
  admin: { title: "Admin", description: "Platform administration", href: "/admin/profile", label: "Profile" },
};

function NavigationPending() {
  const { pending } = useLinkStatus();
  return pending ? <span className={styles.navPending} role="status" aria-label="Opening page">
    <span className="loading-spinner" aria-hidden="true" />
  </span> : null;
}

function WorkspaceNavLink({ item, current }: { item: Destination; current?: "page" | "location" }) {
  return <Link href={item.href} className={current ? styles.active : undefined} aria-current={current}
    prefetch={false}>
    <WorkspaceIcon name={item.icon} />{item.label}<NavigationPending />
  </Link>;
}

function WorkspaceSidebar({ role, activeHref, pathname }: { role: WorkspaceRole; activeHref?: string; pathname: string }) {
  const account = accounts[role];
  return (
    <aside className={styles.sidebar} data-workspace-role={role}>
      <BrandLogo className={styles.brand} />
      <div className={styles.workspace}>
        <span className={styles.avatar}><WorkspaceIcon name={role === "admin" ? "shield" : "user"} /></span>
        <div><strong>{account.title} workspace</strong><div className={styles.small}>{account.description}</div></div>
      </div>
      <nav aria-label="Workspace navigation">
        {workspaceNav[role].map(group => (
          <div key={group.label}>
            <div className={styles.navLabel}>{group.label}</div>
            {group.links.map(item => (
              <WorkspaceNavLink key={item.href} item={item}
                current={item.href === activeHref ? (item.href === pathname ? "page" : "location") : undefined} />
            ))}
          </div>
        ))}
      </nav>
      <div className={styles.bottom}><form action={signOut}><button type="submit"><WorkspaceIcon name="logout" />Sign out</button></form></div>
    </aside>
  );
}

export function WorkspaceShell({ role, children }: { role: WorkspaceRole; children: ReactNode }) {
  const pathname = usePathname();
  if (role === "lawyer" && ["/lawyer/onboarding", "/lawyer/verification"].includes(pathname)) {
    return <main id="main" tabIndex={-1}>{children}</main>;
  }
  const current = workspaceDestination(role, pathname);
  const account = accounts[role];
  const emergencyEntry = role === "client" && /^\/client\/emergency\/(start|details|location)$/.test(pathname);
  const sidebar = <WorkspaceSidebar role={role} activeHref={current?.href} pathname={pathname} />;

  return (
    <main id="main" tabIndex={-1}>
    <div className={styles.dashboard} data-workspace-dashboard data-emergency-entry={emergencyEntry || undefined}>
      {sidebar}
      <div className={styles.workspaceMain}>
        <header className={styles.header}>
          <div className={styles.breadcrumb}>
            {emergencyEntry ? <Link prefetch={false} href="/client/dashboard" className={styles.emergencyBack} aria-label="Back to client dashboard"><WorkspaceIcon name="arrow" /></Link> : <MobileMenu>{sidebar}</MobileMenu>}
            <Link prefetch={false} href={`/${role}/dashboard`} className={styles.muted}>Workspace</Link>
            <WorkspaceIcon name="chevron" />
            <strong>{emergencyEntry ? "Emergency assistance" : current?.label ?? account.title}</strong>
          </div>
          <div className={styles.headerActions}>
            {emergencyEntry ? <span className={styles.choiceBadge}><WorkspaceIcon name="shield" /><span>Client choice first</span></span> : <QuickJump />}
            {role !== "admin" && (
              <Link prefetch={false} className={styles.iconButton} href={`/${role}/notifications`} aria-label="Notifications"><WorkspaceIcon name="bell" /></Link>
            )}
            {!emergencyEntry && <Link prefetch={false} className={styles.avatar} href={account.href} aria-label={account.label}>{role === "admin" ? <WorkspaceIcon name="user" /> : <AccountPicture size={34} />}</Link>}
          </div>
        </header>
        <div className={styles.content}>
          {emergencyEntry || pathname === `/${role}/dashboard` ? children : (
            <div className={styles.detail}>
              {pathname !== account.href && <div className="workspace-eyebrow">{current?.label ?? account.title + " workspace"}</div>}
              {children}
            </div>
          )}
          {!emergencyEntry && <footer className={styles.foot}><span>WakeelNow · Legal access, reimagined.</span></footer>}
        </div>
      </div>
    </div>
    </main>
  );
}
