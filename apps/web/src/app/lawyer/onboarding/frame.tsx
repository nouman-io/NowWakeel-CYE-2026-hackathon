import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { LegalArt } from "@/components/legal-art";
import { signOut } from "@/lib/auth/actions";
import "./dossier.css";

export function OnboardingFrame({ children, status = false }: { children: ReactNode; status?: boolean }) {
  return <div className="advocate-dossier">
    <header className="dossier-header">
      <BrandLogo />
      <nav aria-label="Account navigation">
        <LegalArt motif={status ? "credentials" : "advocate"} size={34} />
        <Link href={status ? "/lawyer/onboarding" : "/lawyer/verification"}>{status ? "Application" : "Verification status"}</Link>
        <form action={signOut}><button type="submit">Sign out</button></form>
      </nav>
    </header>
    <div className="dossier-container">{children}</div>
  </div>;
}
