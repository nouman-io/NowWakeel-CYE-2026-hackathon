import { PublicLegalArt } from "@/components/public-legal-art";
import { BrandLogo } from "./brand-logo";
import { getSignedInPortal } from "@/lib/auth/server";
import { MobileHeaderControls } from "./mobile-header";
import { Navigation } from "./navigation";

const HEADER_LINKS = [
  { href: "/", label: "Home" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/fees", label: "Legal services" },
  { href: "/lawyers", label: "Find a lawyer" },
] as const;

export async function Header() {
  const portal = await getSignedInPortal();

  return (
    <header className="site-header">
      <BrandLogo />
      <div className="desktop-nav">
        <Navigation label="Main navigation" matchSection links={HEADER_LINKS} />
      </div>
      <MobileHeaderControls links={HEADER_LINKS} portal={portal} />
    </header>
  );
}

export function Footer() {
  return <footer className="site-footer">
    <div className="site-footer-grid">
      <div><BrandLogo onDark /><p>Find independent legal professionals and choose who to contact.</p><PublicLegalArt /></div>
      <Navigation label="Explore" links={[
        { href: "/lawyers", label: "Find a lawyer" }, { href: "/practice-areas", label: "Practice areas" },
        { href: "/urgent-help", label: "Urgent help" }, { href: "/how-it-works", label: "How it works" },
      ]} />
      <Navigation label="For professionals" links={[
        { href: "/auth/signup/lawyer", label: "Join as an advocate" },
        { href: "/verification", label: "Verification standards" }, { href: "/about", label: "About WakeelNow" },
      ]} />
      <Navigation label="Support and legal" links={[
        { href: "/help", label: "Help center" }, { href: "/contact", label: "Contact" },
        { href: "/legal/privacy", label: "Privacy" }, { href: "/legal/terms", label: "Terms" },
        { href: "/legal/notices", label: "Legal notices" },
      ]} />
    </div>
    <small>© WakeelNow · Legal services are provided by independent practitioners.</small>
  </footer>;
}
