import type { ReactNode } from "react";

export function Card({ children }: { children: ReactNode }) {
  return <div className="panel">{children}</div>;
}

export function LoadingState({ children }: { children: ReactNode }) {
  return (
    <span className="loading-state" role="status" aria-live="polite">
      <span className="wakeel-loader-badge" style={{ width: 28, height: 28 }} aria-hidden="true">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#F5C518" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
          <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
          <path d="M7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
        </svg>
      </span>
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
