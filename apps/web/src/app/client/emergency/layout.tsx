import type { ReactNode } from "react";
import { Navigation } from "@/components/navigation";
import { urgentLinks } from "@/features/emergency/navigation";
import { EmergencyPortal } from "@/features/emergency/portal";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <EmergencyPortal navigation={<div className="emergency-workflow-nav"><Navigation label="Emergency navigation" links={urgentLinks} matchSection /></div>}>
      {children}
    </EmergencyPortal>
  );
}
