import type { ReactNode } from "react";
import { WorkspaceHeadingArt } from "@/components/workspace/workspace-heading-art";
import "./portal.css";

export function EmergencyPortal({ children, navigation }: { children: ReactNode; navigation?: ReactNode }) {
  return <section className="emergency-portal">{navigation}{children}</section>;
}

export function EmergencyHeading({ title, description, tone }: { title: string; description: string; tone?: string }) {
  return <header className={`emergency-heading ${tone ? `emergency-heading--${tone}` : ""}`} data-workspace-heading>
    <h1>{title}</h1>
    <p>{description}</p>
    <WorkspaceHeadingArt />
  </header>;
}
