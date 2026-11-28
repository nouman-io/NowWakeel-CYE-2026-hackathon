"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AccountPicture } from "@/components/profile/picture";
import { BrandLogo } from "@/components/brand-logo";
import { LegalArt } from "@/components/legal-art";
import { legalMotifForPath } from "@/components/legal-motifs";
import { caseEvent, urgentRefreshEvent } from "@/features/emergency/events";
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

function badgeLabel(count: number) {
  return count > 99 ? "99+" : String(count);
}

function useUnreadNotifications(enabled: boolean, pathname: string) {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let inFlight = false;

    async function refresh() {
      if (inFlight || document.visibilityState === "hidden") return;
      inFlight = true;
      try {
        const res = await fetch("/api/case-workspace/notifications/unread-count", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json().catch(() => null)) as { unread?: unknown } | null;
        if (!cancelled && typeof data?.unread === "number" && Number.isFinite(data.unread)) {
          setUnread(Math.max(0, Math.trunc(data.unread)));
        }
      } catch {
        // Ignore transient network errors for header badge polling.
      } finally {
        inFlight = false;
      }
    }

    const onUpdate = () => { void refresh(); };
    void refresh();
    const timer = window.setInterval(onUpdate, 30_000);
    window.addEventListener("wakeel:notifications-updated", onUpdate);
    window.addEventListener(caseEvent, onUpdate);
    window.addEventListener(urgentRefreshEvent, onUpdate);
    document.addEventListener("visibilitychange", onUpdate);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("wakeel:notifications-updated", onUpdate);
      window.removeEventListener(caseEvent, onUpdate);
      window.removeEventListener(urgentRefreshEvent, onUpdate);
      document.removeEventListener("visibilitychange", onUpdate);
    };
  }, [enabled, pathname]);

  return enabled ? unread : 0;
}

function WorkspaceNavLink({ item, current, unread }: { item: Destination; current?: "page" | "location"; unread?: number }) {
  const router = useRouter();
  const warm = () => {
    if (current !== "page") router.prefetch(item.href);
  };
  return <Link href={item.href} className={current ? styles.active : undefined} aria-current={current}
    prefetch={false} onMouseEnter={warm} onFocus={warm}>
    <WorkspaceIcon name={item.icon} />{item.label}
    {typeof unread === "number" && unread > 0 ? <span className={styles.navBadge}>{badgeLabel(unread)}</span> : null}
  </Link>;
}

function WorkspaceSidebar({ role, activeHref, pathname, unread }: { role: WorkspaceRole; activeHref?: string; pathname: string; unread: number }) {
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
                unread={item.href === `/${role}/notifications` ? unread : undefined}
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
  const onboarding = role === "lawyer" && ["/lawyer/onboarding", "/lawyer/verification"].includes(pathname);
  const unread = useUnreadNotifications(role !== "admin" && !onboarding, pathname);
  if (onboarding) {
    return <main id="main" tabIndex={-1}>{children}</main>;
  }
  const current = workspaceDestination(role, pathname);
  const account = accounts[role];
  const emergencyEntry = role === "client" && /^\/client\/emergency\/(start|details|location)$/.test(pathname);
  const motif = legalMotifForPath(pathname);
  const dashboard = pathname === `/${role}/dashboard`;
  const artInHeader = motif === "location" || pathname === account.href;
  const sidebar = <WorkspaceSidebar role={role} activeHref={current?.href} pathname={pathname} unread={unread} />;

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
            {!dashboard && artInHeader && <LegalArt className={styles.breadcrumbArt} motif={motif} size={42} />}
          </div>
          <div className={styles.headerActions}>
            {emergencyEntry ? <span className={styles.choiceBadge}><WorkspaceIcon name="shield" /><span>Client choice first</span></span> : <QuickJump />}
            {role !== "admin" && (
              <Link prefetch={false} className={styles.iconButton} href={`/${role}/notifications`}
                aria-label={unread > 0 ? `Notifications (${unread} unread)` : "Notifications"}>
                <WorkspaceIcon name="bell" />
                {unread > 0 && <span className={styles.notifBadge} aria-hidden="true">{badgeLabel(unread)}</span>}
              </Link>
            )}
            {!emergencyEntry && <Link prefetch={false} className={styles.avatar} href={account.href} aria-label={account.label}>{role === "admin" ? <WorkspaceIcon name="user" /> : <AccountPicture size={34} />}</Link>}
          </div>
        </header>
        <div className={styles.content}>
          {emergencyEntry || dashboard ? children : (
            <div className={styles.detail}>
              {pathname !== account.href && <div className={styles.sectionArtRow}>
                <div className="workspace-eyebrow">{current?.label ?? account.title + " workspace"}</div>
                {!artInHeader && <LegalArt motif={motif} size={84} />}
              </div>}
              {children}
            </div>
          )}
        </div>
      </div>
    </div>
    </main>
  );
}
