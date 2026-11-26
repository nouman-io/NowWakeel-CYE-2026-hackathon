import type { ReactNode } from "react";
import { Sidebar } from "@/components/shell";
import { lawyerLinks } from "@/components/portal-navigation";

export default function Layout({ children }: { children: ReactNode }) {
  return <Sidebar title="Lawyer" links={lawyerLinks} signedIn>{children}</Sidebar>;
}
