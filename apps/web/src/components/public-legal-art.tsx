"use client";

import { usePathname } from "next/navigation";
import { LegalArt } from "./legal-art";
import { legalMotifForPath } from "./legal-motifs";

export function PublicLegalArt() {
  return <LegalArt motif={legalMotifForPath(usePathname())} size={110} />;
}
