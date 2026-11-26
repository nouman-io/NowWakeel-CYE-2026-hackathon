import type { ReactNode } from "react";
import { Navigation, type NavigationLink } from "./navigation";
import { SignOut } from "./sign-out";

export function Sidebar({
  title, links, children, signedIn = false,
}: {
  title: string;
  links: readonly NavigationLink[];
  children: ReactNode;
  signedIn?: boolean;
}) {
  return (
    <div className={signedIn ? "portal-layout portal-workspace" : "portal-layout"}>
      <aside className="panel sidebar">
        {signedIn ? <>
          <div className="portal-sidebar-heading"><span aria-hidden="true">{title[0]}</span><strong>{title} portal</strong></div>
          <Navigation label={`${title} navigation`} links={links} matchSection />
          <div className="portal-sidebar-footer"><SignOut /></div>
        </> : <Navigation label={`${title} navigation`} links={links} />}
      </aside>
      <div className="portal-content">{children}</div>
    </div>
  );
}

export function Card({ children }: { children: ReactNode }) {
  return <div className="panel">{children}</div>;
}

export function LoadingState({ children }: { children: ReactNode }) {
  return (
    <span className="loading-state" role="status" aria-live="polite">
      <span className="loading-spinner" aria-hidden="true" />
      <span>{children}</span>
    </span>
  );
}

export function ErrorState({ children }: { children: ReactNode }) {
  return <p role="alert">{children}</p>;
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="empty-state">{children}</p>;
}

export function EmptyTable({
  columns, caption, message,
}: {
  columns: readonly string[];
  caption: string;
  message: string;
}) {
  return (
    <div className="table-scroll" tabIndex={0} role="region" aria-label={caption}>
      <table>
        <caption>{caption}</caption>
        <thead><tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
        <tbody><tr><td colSpan={columns.length}><EmptyState>{message}</EmptyState></td></tr></tbody>
      </table>
    </div>
  );
}
