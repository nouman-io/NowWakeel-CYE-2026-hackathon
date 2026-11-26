import Link from "next/link";
import { Navigation } from "./navigation";
import { CommandPaletteTrigger } from "./unicorn-experience";

export function Header() {
  return <header className="site-header">
    <Link className="wordmark" href="/">WakeelNow</Link>
    <Navigation label="Main navigation" matchSection links={[
      { href: "/", label: "Home" }, { href: "/how-it-works", label: "How it works" },
      { href: "/fees", label: "Legal services" }, { href: "/lawyers", label: "Find a lawyer" },
    ]} />
    <div className="site-account">
      <CommandPaletteTrigger />
      <Link href="/auth/login">Sign in</Link>
      <Link href="/auth/signup">Get started</Link>
    </div>
  </header>;
}

export function Footer() {
  return <footer className="site-footer">
    <div className="site-footer-grid">
      <div><Link className="wordmark" href="/">WakeelNow</Link><p>Find independent legal professionals and choose who to contact.</p></div>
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
