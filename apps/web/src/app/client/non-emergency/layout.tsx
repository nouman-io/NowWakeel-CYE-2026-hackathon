import type { ReactNode } from "react";
import { Navigation } from "@/components/navigation";
import { plannedLinks } from "@/features/non-emergency/navigation";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <section className="workflow">
      <Navigation label="Non-Emergency navigation" links={plannedLinks} />
      {children}
    </section>
  );
}
