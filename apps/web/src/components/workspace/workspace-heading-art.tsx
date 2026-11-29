"use client";

import { useRef } from "react";
import { usePathname } from "next/navigation";
import { LegalArt } from "@/components/legal-art";
import { legalMotifForPath, type LegalMotif } from "@/components/legal-motifs";
import { workspaceRole } from "./navigation";
import styles from "./workspace-heading-art.module.css";

export function InteractiveLegalArt({ motif, className, heading = false }: {
  motif: LegalMotif; className?: string; heading?: boolean;
}) {
  const motion = useRef<Animation | null>(null);
  return <button type="button" data-no-loading data-interactive-legal-art
    data-workspace-heading-art={heading || undefined}
    className={[styles.button, heading && styles.headingArt, className].filter(Boolean).join(" ")}
    aria-label="Animate the page illustration" onClick={(event) => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      motion.current?.cancel();
      motion.current = event.currentTarget.animate([
        { scale: "1", rotate: "0deg" },
        { scale: "1.12", rotate: "-9deg", offset: .32 },
        { scale: ".98", rotate: "5deg", offset: .72 },
        { scale: "1", rotate: "0deg" },
      ], { duration: 560, easing: "ease-in-out" });
    }}>
    <LegalArt motif={motif} size={112} />
  </button>;
}

export function WorkspaceHeadingArt() {
  const pathname = usePathname();
  if (!workspaceRole(pathname)) return null;
  return <InteractiveLegalArt key={pathname} motif={legalMotifForPath(pathname)} heading />;
}
