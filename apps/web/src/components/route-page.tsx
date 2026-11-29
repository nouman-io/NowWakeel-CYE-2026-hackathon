import type { ReactNode } from "react";
import { Card, EmptyTable } from "./shell";
import { Navigation, type NavigationLink } from "./navigation";
import { WorkspaceHeadingArt } from "./workspace/workspace-heading-art";

export function RoutePage({ title, description, links, columns, children }: {
  title: string;
  description: string;
  links?: readonly NavigationLink[];
  columns?: readonly string[];
  children?: ReactNode;
}) {
  return (
    <section className="route-page">
      <header className="workspace-route-heading" data-workspace-heading>
        <h1>{title}</h1>
        {!columns && <p className="description">{description}</p>}
        <WorkspaceHeadingArt />
      </header>
      {columns && <EmptyTable columns={columns} caption={title} message={description} />}
      {children && <Card>{children}</Card>}
      {links && <Navigation label="Related pages" links={links} />}
    </section>
  );
}
