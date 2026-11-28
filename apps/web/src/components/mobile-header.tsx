"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CommandPaletteTrigger } from "./unicorn-experience";

type NavItem = { href: string; label: string };

export function MobileHeaderControls({
  links,
  portal,
}: {
  links: readonly NavItem[];
  portal: { href: string; label: string } | null;
}) {
  const pathname = usePathname();
  const sharedLogin = pathname === "/how-it-works";
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <div className="site-account">
        {!sharedLogin && <CommandPaletteTrigger />}
        {sharedLogin ? (
          <Link href="/auth/login" className="site-portal-cta">Log in</Link>
        ) : portal ? (
          <Link href={portal.href} className="site-portal-cta">
            {portal.label} →
          </Link>
        ) : (
          <>
            <Link href="/auth/login" className="site-signin-link">Sign in</Link>
            <Link href="/auth/signup" className="site-signup-cta">Get started</Link>
          </>
        )}
        <button
          type="button"
          data-no-loading
          className="mobile-menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
            </svg>
          )}
        </button>
      </div>

      {menuOpen && (
        <div id="mobile-nav-drawer" className="mobile-nav-drawer">
          <nav aria-label="Mobile navigation">
            <ul>
              {links.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={pathname === item.href ? "page" : undefined}
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mobile-drawer-actions">
            {sharedLogin ? (
              <Link href="/auth/login" className="mobile-drawer-primary" onClick={() => setMenuOpen(false)}>Log in</Link>
            ) : portal ? (
              <Link href={portal.href} className="mobile-drawer-primary" onClick={() => setMenuOpen(false)}>
                Open {portal.label} →
              </Link>
            ) : (
              <>
                <Link href="/auth/signup" className="mobile-drawer-primary" onClick={() => setMenuOpen(false)}>
                  Get started
                </Link>
                <Link href="/auth/login" className="mobile-drawer-secondary" onClick={() => setMenuOpen(false)}>
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
