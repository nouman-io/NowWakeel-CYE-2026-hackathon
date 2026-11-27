import Link from "next/link";

import { AdminHeadingArt } from "./workspace/admin-heading-art";

type SettingsGroup = {
  title: string;
  items: readonly { title: string; description: string; href: string }[];
};

export function PortalSettings({ title, description, groups }: {
  title: string; description: string; groups: readonly SettingsGroup[];
}) {
  return (
    <section className="portal-settings">
      <header className="portal-settings-heading" data-admin-heading>
        <h1>{title}</h1>
        <p>{description}</p>
        <AdminHeadingArt />
      </header>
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
