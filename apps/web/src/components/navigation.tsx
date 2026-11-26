"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavigationLink = { href: string; label: string };

export function Navigation({ label, links, matchSection = false }: {
  label: string; links: readonly NavigationLink[]; matchSection?: boolean;
}) {
  const pathname = usePathname();
  const section = matchSection ? links
    .filter(({ href }) => !href.includes("#"))
    .map(({ href }) => href.endsWith("/start") ? href.slice(0, -6) : href)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((first, second) => second.length - first.length)[0] : undefined;
  return (
    <nav className="navigation" aria-label={label}>
      <ul>
        {links.map(({ href, label }) => (
          <li key={href}>
            <Link href={href} aria-current={pathname === href ? "page"
              : section && (href === section || href === `${section}/start`) ? "location" : undefined}>{label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
