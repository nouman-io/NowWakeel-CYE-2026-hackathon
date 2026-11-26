import Link from "next/link";
import type { ReactNode } from "react";
import { SignOut } from "@/components/sign-out";
import "./portal.css";

export function EmergencyPortal({ children, navigation, lawyer = false }: {
  children: ReactNode; navigation?: ReactNode; lawyer?: boolean;
}) {
  return <section className="emergency-portal">
    <header className="emergency-bar">
      <div className="emergency-identity">
        <Link className="wordmark" href="/">WakeelNow</Link>
        <span className="emergency-tag">{lawyer ? "Lawyer emergency portal" : "Urgent legal assistance"}</span>
      </div>
      {navigation}
      <div className="emergency-account">
        <Link className="emergency-exit" href={lawyer ? "/lawyer/dashboard" : "/client/dashboard"}>Exit emergency mode</Link>
        <SignOut />
      </div>
    </header>
    {children}
  </section>;
}

export function EmergencyHeading({ title, description, tone }: { title: string; description: string; tone?: string }) {
  return <header className={`emergency-heading ${tone ? `emergency-heading--${tone}` : ""}`}>
    <h1>{title}</h1>
    <p>{description}</p>
  </header>;
}
