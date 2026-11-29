import Link from "next/link";
import type { ReactNode } from "react";

import { WorkspaceHeadingArt } from "./workspace/workspace-heading-art";

type SettingsGroup = {
  title: string;
  items: readonly { title: string; description: string; href: string }[];
};

export function PortalSettings({ title, description, groups, children }: {
  title: string; description: string; groups: readonly SettingsGroup[]; children?: ReactNode;
}) {
  return (
    <section className="portal-settings">
      <header className="portal-settings-heading" data-workspace-heading>
        <h1>{title}</h1>
        <p>{description}</p>
        <WorkspaceHeadingArt />
      </header>
      {children}
      {groups.map((group) => (
        <section className="panel settings-group" key={group.title}>
          <h2>{group.title}</h2>
          <ul>
            {group.items.map((item) => (
              <li key={item.href}>
                <Link href={item.href}>
                  <div><h3>{item.title}</h3><p>{item.description}</p></div>
                  <span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
