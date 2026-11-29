"use client";

import { usePathname } from "next/navigation";
import { LegalArt } from "@/components/legal-art";
import { legalMotifForPath, type LegalMotif } from "@/components/legal-motifs";
import { workspaceRole } from "./navigation";
import styles from "./workspace-heading-art.module.css";

export function InteractiveLegalArt({ motif, className, heading = false }: {
  motif: LegalMotif; className?: string; heading?: boolean;
}) {
  return <span data-interactive-legal-art
    data-workspace-heading-art={heading || undefined}
    className={[styles.art, heading && styles.headingArt, className].filter(Boolean).join(" ")}>
    <LegalArt motif={motif} size={112} />
  </span>;
}

export function WorkspaceHeadingArt() {
  const pathname = usePathname();
  if (!workspaceRole(pathname)) return null;
  return <InteractiveLegalArt key={pathname} motif={legalMotifForPath(pathname)} heading />;
}
