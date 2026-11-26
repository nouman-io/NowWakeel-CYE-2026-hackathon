"use client";

import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { WorkspaceIcon, type WorkspaceIconName } from "./icons";
import styles from "./workspace.module.css";

export function MobileMenu({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" data-no-loading className={`${styles.iconButton} ${styles.menuButton}`} aria-label="Open menu" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <WorkspaceIcon name="menu" />
      </button>
      <dialog className={styles.drawer} ref={dialog} aria-label="Workspace menu"
        onClick={event => {
          if (event.target === event.currentTarget || (event.target instanceof Element && event.target.closest("a"))) dialog.current?.close();
        }}>
        {children}
        <button type="button" data-no-loading className={`${styles.iconButton} ${styles.closeMenu}`} aria-label="Close menu" onClick={() => dialog.current?.close()}>
          <WorkspaceIcon name="close" />
        </button>
      </dialog>
    </>
  );
}

export function QuickJump() {
  return (
    <button type="button" data-no-loading className={styles.search} aria-haspopup="dialog" onClick={() => window.dispatchEvent(new CustomEvent("wakeel:open-palette"))}>
      <WorkspaceIcon name="search" /> Quick jump <kbd>Ctrl K</kbd>
    </button>
  );
}

export type ActivityTab = {
  label: string;
  icon: WorkspaceIconName;
  href: string;
  linkLabel: string;
  emptyTitle: string;
  emptyText: string;
  action: { href: string; label: string };
  entries: { href: string; title: string; state: string }[] | null;
};

export function ActivityPanel({ tabs, title }: { tabs: ActivityTab[]; title: string }) {
  const [selected, setSelected] = useState(0);
  const id = useId();
  const tab = tabs[selected];

  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setSelected(next);
    document.getElementById(`${id}-tab-${next}`)?.focus();
  }

  return (
    <section className={styles.panel} aria-labelledby={`${id}-title`}>
      <div className={styles.panelHead}>
        <h2 id={`${id}-title`}>{title}</h2>
        <Link href={tab.href}>{tab.linkLabel} <WorkspaceIcon name="external" /></Link>
      </div>
      {tabs.length > 1 && (
        <div className={styles.tabs} role="tablist" aria-labelledby={`${id}-title`}>
          {tabs.map(({ label }, index) => (
            <button key={label} type="button" data-no-loading role="tab" id={`${id}-tab-${index}`}
              aria-selected={index === selected} aria-controls={`${id}-content`} tabIndex={index === selected ? 0 : -1}
              onClick={() => setSelected(index)} onKeyDown={event => move(event, index)}>{label}</button>
          ))}
        </div>
      )}
      <div id={`${id}-content`} role={tabs.length > 1 ? "tabpanel" : undefined}
        aria-labelledby={tabs.length > 1 ? `${id}-tab-${selected}` : undefined}>
        {tab.entries?.length ? (
          <ul className={styles.activityList}>
            {tab.entries.map(entry => <li key={entry.href}><Link href={entry.href}><strong>{entry.title}</strong><span>{entry.state}</span></Link></li>)}
          </ul>
        ) : (
          <div className={styles.empty}>
            <div className={styles.emptyIcon}><WorkspaceIcon name={tab.icon} /></div>
            <h3>{tab.entries ? tab.emptyTitle : "Activity unavailable"}</h3>
            <p>{tab.entries ? tab.emptyText : "Open this section to check for updates."}</p>
            <Link className={styles.btn} href={tab.entries ? tab.action.href : tab.href}>
              {tab.entries ? tab.action.label : tab.linkLabel}<WorkspaceIcon name="arrow" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
