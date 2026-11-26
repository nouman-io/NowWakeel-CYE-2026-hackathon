import type { ReactNode } from "react";
import { Card, EmptyTable } from "./shell";
import { Navigation, type NavigationLink } from "./navigation";

export function RoutePage({ title, description, links, columns, children }: {
  title: string;
  description: string;
  links?: readonly NavigationLink[];
  columns?: readonly string[];
  children?: ReactNode;
}) {
  return (
    <section className="route-page">
      <h1>{title}</h1>
      {columns
        ? <EmptyTable columns={columns} caption={title} message={description} />
        : <p className="description">{description}</p>}
      {children && <Card>{children}</Card>}
      {links && <Navigation label="Related pages" links={links} />}
    </section>
  );
}
