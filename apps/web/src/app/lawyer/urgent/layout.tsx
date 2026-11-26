import type { ReactNode } from "react";
import { EmergencyPortal } from "@/features/emergency/portal";

export default function Layout({ children }: { children: ReactNode }) {
  return <EmergencyPortal>{children}</EmergencyPortal>;
}
