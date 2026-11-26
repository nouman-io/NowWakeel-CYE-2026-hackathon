"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AccountPicture } from "@/components/profile/picture";
import { BrandLogo } from "@/components/brand-logo";
import { signOut } from "@/lib/auth/actions";
import { MobileMenu, QuickJump } from "./dashboard-controls";
import { WorkspaceIcon } from "./icons";
import { workspaceDestination, workspaceNav, type WorkspaceRole } from "./navigation";
import styles from "./workspace.module.css";

const accounts = {
  client: { title: "Client", description: "Personal account", href: "/client/profile", label: "Profile" },
  lawyer: { title: "Lawyer", description: "Professional account", href: "/lawyer/profile", label: "Profile" },
  admin: { title: "Admin", description: "Platform administration", href: "/admin/profile", label: "Profile" },
};

function WorkspaceSidebar({ role, activeHref, pathname }: { role: WorkspaceRole; activeHref?: string; pathname: string }) {
  const account = accounts[role];
  return (
    <aside className={styles.sidebar}>
      <BrandLogo className={styles.brand} />
      <div className={styles.workspace}>
        <span className={styles.avatar}><WorkspaceIcon name={role === "admin" ? "shield" : "user"} /></span>
        <div><strong>{account.title} workspace</strong><div className={styles.small}>{account.description}</div></div>
      </div>
      <nav aria-label="Workspace navigation">
        {workspaceNav[role].map(group => (
          <div key={group.label}>
            <div className={styles.navLabel}>{group.label}</div>
            {group.links.map(({ href, label, icon }) => (
              <Link href={href} key={href} className={href === activeHref ? styles.active : undefined}
                aria-current={href === activeHref ? (href === pathname ? "page" : "location") : undefined}>
                <WorkspaceIcon name={icon} />{label}
              </Link>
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
  const current = workspaceDestination(role, pathname);
  const account = accounts[role];
  const emergencyEntry = role === "client" && /^\/client\/emergency\/(start|details|location)$/.test(pathname);
  const sidebar = <WorkspaceSidebar role={role} activeHref={current?.href} pathname={pathname} />;

  return (
    <div className={styles.dashboard} data-workspace-dashboard data-emergency-entry={emergencyEntry || undefined}>
      {sidebar}
      <div className={styles.workspaceMain}>
        <header className={styles.header}>
          <div className={styles.breadcrumb}>
            {emergencyEntry ? <Link href="/client/dashboard" className={styles.emergencyBack} aria-label="Back to client dashboard"><WorkspaceIcon name="arrow" /></Link> : <MobileMenu>{sidebar}</MobileMenu>}
            <Link href={`/${role}/dashboard`} className={styles.muted}>Workspace</Link>
            <WorkspaceIcon name="chevron" />
            <strong>{emergencyEntry ? "Emergency assistance" : current?.label ?? account.title}</strong>
          </div>
          <div className={styles.headerActions}>
            {emergencyEntry ? <span className={styles.choiceBadge}><WorkspaceIcon name="shield" /><span>Client choice first</span></span> : <QuickJump />}
            {role !== "admin" && (
              <Link className={styles.iconButton} href={`/${role}/notifications`} aria-label="Notifications"><WorkspaceIcon name="bell" /></Link>
            )}
            {!emergencyEntry && <Link className={styles.avatar} href={account.href} aria-label={account.label}>{role === "admin" ? <WorkspaceIcon name="user" /> : <AccountPicture size={34} />}</Link>}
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
  );
}
