import type { ReactNode } from "react";

export function Card({ children }: { children: ReactNode }) {
  return <div className="panel">{children}</div>;
}

export function LoadingState({ children }: { children: ReactNode }) {
  return (
    <span className="loading-state" role="status" aria-live="polite" aria-label={typeof children === "string" ? children : "Loading"}>
      <span className="wakeel-logo-loader" aria-hidden="true">
        <svg viewBox="0 0 64 64" width="60" height="60" fill="none">
          <circle cx="32" cy="32" r="28" stroke="#e2e8f0" strokeWidth="2.5" />
          <circle className="wakeel-loader-ring" cx="32" cy="32" r="28" stroke="#F5C518" strokeWidth="2.75" strokeLinecap="round" strokeDasharray="64 120" />
          <g className="wakeel-loader-scales" stroke="#111827" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M32 18v26" />
            <path d="M24 44h16" />
            <path d="M19 24c2.8 0 7-1.4 13-3 6 1.6 10.2 3 13 3" />
            <path d="m17 36 3.5-10 3.5 10c-1 .75-2.2 1.15-3.5 1.15s-2.5-.4-3.5-1.15Z" fill="#F5C518" fillOpacity="0.22" />
            <path d="m40 36 3.5-10 3.5 10c-1 .75-2.2 1.15-3.5 1.15s-2.5-.4-3.5-1.15Z" fill="#F5C518" fillOpacity="0.22" />
          </g>
        </svg>
      </span>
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
