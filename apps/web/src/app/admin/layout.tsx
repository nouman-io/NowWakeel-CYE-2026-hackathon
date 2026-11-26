import type { ReactNode } from "react";
import { Sidebar } from "@/components/shell";
import { adminLinks } from "@/components/portal-navigation";

export default function Layout({ children }: { children: ReactNode }) {
  return <Sidebar title="Admin" links={adminLinks} signedIn>{children}</Sidebar>;
}
