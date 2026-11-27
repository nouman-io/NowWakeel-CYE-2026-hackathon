"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

export function SiteShell({ children, header, footer }: {
  children: ReactNode;
  header: ReactNode;
  footer: ReactNode;
}) {
  const pathname = usePathname();
  if (pathname === "/") return children;

  return (
    <>
      {header}
      <main id="main" tabIndex={-1}>{children}</main>
      {footer}
    </>
  );
}
