"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

const accountPages = new Set([
  "/auth/login",
  "/auth/signup",
  "/auth/signup/client",
  "/auth/signup/lawyer",
  "/auth/recover",
  "/auth/verify",
  "/auth/complete-profile",
]);

export function SiteShell({ children, header, footer }: {
  children: ReactNode;
  header: ReactNode;
  footer: ReactNode;
}) {
  const pathname = usePathname();
  if (pathname === "/") return children;
  const hasAccountLayout = accountPages.has(pathname);

  return (
    <>
      {!hasAccountLayout && header}
      <main id="main" tabIndex={-1}>{children}</main>
      {!hasAccountLayout && footer}
    </>
  );
}
