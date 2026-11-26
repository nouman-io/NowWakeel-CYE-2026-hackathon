"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { workspaceRole } from "./workspace/navigation";

const standalonePages = new Set([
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
  const hasStandaloneLayout = standalonePages.has(pathname) || workspaceRole(pathname) !== null;

  return (
    <>
      {!hasStandaloneLayout && header}
      <main id="main" tabIndex={-1}>{children}</main>
      {!hasStandaloneLayout && footer}
    </>
  );
}
