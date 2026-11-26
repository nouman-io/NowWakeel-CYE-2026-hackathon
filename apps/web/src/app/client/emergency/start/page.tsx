import Image from "next/image";
import Link from "next/link";
import { Safety } from "@/features/emergency/panels";
import { UrgentWizard } from "@/features/emergency/wizard";
import styles from "./entry.module.css";

const assistance = [
  { icon: "8ec16.svg", width: 16.6667, height: 17.8333, title: "Court orders", description: "Get legal help with urgent court matters." },
  { icon: "1f2f5.svg", width: 15.8333, height: 20.3333, title: "Custody and remand", description: "Find legal support for custody or detention." },
  { icon: "071b7.svg", width: 16.25, height: 15.3333, title: "Protective bail", description: "Find a lawyer to discuss urgent bail options." },
  { icon: "e8007.svg", width: 13.3333, height: 18.6667, title: "Private requests", description: "Choose which lawyer receives your request." },
];

export default function Page() {
  return <div className={styles.entry}>
    <div className={styles.meta}>
      <span>Urgent legal assistance</span>
      <Link href="/client/emergency/requests">Your urgent requests</Link>
    </div>
    <div className={styles.hero}>
      <div className={styles.copy}>
        <h1>When Every Minute Matters, Know Who to Call.</h1>
        <p className={styles.description}>Find relevant legal professionals accepting urgent requests for your situation.</p>
        <nav className={styles.actions} aria-label="Legal assistance options">
          <a href="#urgent-intake">Get urgent help <span aria-hidden="true">→</span></a>
          <Link href="/client/non-emergency/start">Explore regular legal services <span aria-hidden="true">↗</span></Link>
        </nav>
        <aside className={styles.safety} aria-label="Immediate safety notice">
          <Image src="/figma/j01/ab59b.svg" alt="" width={11.25} height={11.25} />
          <div><h2>Immediate safety notice</h2><Safety /></div>
        </aside>
      </div>
      <div className={styles.art}>
        <Image src="/figma/j01/6430a.png" alt="" fill unoptimized loading="eager" sizes="(max-width: 720px) 90vw, 40vw" />
      </div>
    </div>
    <ul className={styles.assistance}>
      {assistance.map(({ icon, width, height, title, description }) => <li key={title}>
        <Image src={`/figma/j01/${icon}`} alt="" width={width} height={height} />
        <div><h2>{title}</h2><p>{description}</p></div>
      </li>)}
    </ul>
    <section id="urgent-intake" className={styles.intake} aria-labelledby="urgent-intake-label" tabIndex={-1}>
      <h2 id="urgent-intake-label">Tell us what you need help with</h2>
      <UrgentWizard />
    </section>
  </div>;
}
