import { BrandLoaderMark } from "./brand-mark";
import type { ReactNode } from "react";

export function Card({ children }: { children: ReactNode }) {
  return <div className="panel">{children}</div>;
}

export function LoadingState({ children }: { children: ReactNode }) {
  return (
    <span className="loading-state" role="status" aria-live="polite" aria-label={typeof children === "string" ? children : "Loading"}>
      <BrandLoaderMark />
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
