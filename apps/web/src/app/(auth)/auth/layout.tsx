import type { ReactNode } from "react";
import { Sidebar } from "@/components/shell";


export default function Layout({ children }: { children: ReactNode }) {
  return <Sidebar title="Account" links={[{ href: "/auth/login", label: "Sign in" }, { href: "/auth/signup", label: "Sign up" }, { href: "/auth/recover", label: "Recovery" }]}>{children}</Sidebar>;
}
