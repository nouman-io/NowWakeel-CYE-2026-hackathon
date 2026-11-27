import type { ReactNode } from "react";
import { Footer, Header } from "@/components/site-header";
import { SiteShell } from "@/components/site-shell";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <SiteShell header={<Header />} footer={<Footer />}>{children}</SiteShell>;
}
