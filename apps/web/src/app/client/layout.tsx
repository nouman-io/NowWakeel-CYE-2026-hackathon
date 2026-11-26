import type { ReactNode } from "react";
import { Sidebar } from "@/components/shell";
import { clientLinks } from "@/components/portal-navigation";

export default function Layout({ children }: { children: ReactNode }) {
  return <Sidebar title="Client" links={clientLinks} signedIn>{children}</Sidebar>;
}
