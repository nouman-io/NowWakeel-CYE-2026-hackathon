import type { Metadata } from "next";
import Link from "next/link";
import { ScrollScene } from "./scroll-scene";
import styles from "./walkthrough.module.css";

export const metadata: Metadata = { title: "Urgent Help Walkthrough | WakeelNow" };

const next = new URLSearchParams({ next: "/client/emergency/start" });

export default function WalkthroughPage() {
  return <section className={styles.page}>
    <header className={styles.intro}>
      <Link href="/urgent-help">← Back to urgent help</Link>
      <h1>Urgent Help Walkthrough</h1>
      <p>Scroll down to move through the 3D example. Scroll up to rewind.</p>
      <p className={styles.hint}>Advocates, fees and locations shown are examples.</p>
    </header>
    <ScrollScene />
    <section className={styles.finish} aria-labelledby="finish-title">
      <h2 id="finish-title">Ready to request urgent legal help?</h2>
      <p>Log in or create an account to continue to urgent intake.</p>
      <div className={styles.actions}>
        <Link href={`/auth/login?${next}`}>Log in</Link>
        <Link href={`/auth/signup?${next}`}>Create an account</Link>
      </div>
    </section>
  </section>;
}
