"use client";

import { useState } from "react";
import { WorkspaceIcon } from "@/components/workspace/icons";
import styles from "./how-it-works.module.css";

const stages = [
  { label: "Discover", title: "Check nearby availability", text: "Choose your area or use your location to discover eligible advocates nearby." },
  { label: "Choose", title: "Review the advocate you choose", text: "Open the professional profile and review the published service before sending a request." },
  { label: "Request", title: "Await the lawyer’s response", text: "The advocate can review and accept or decline your request. An engagement begins after acceptance." },
];

export function EmergencyMap({ stage }: { stage: number }) {
  return <svg className={styles.map} viewBox="0 0 440 235" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="440" height="235" fill="#e9ebe8" />
    <path d="M0 0h94l64 235H0Zm313 0h127v127l-78-26Z" fill="#dfe5df" />
    <path d="M0 20 440 145M0 72l440 134M43 0l48 235M347 0l-33 235M398 0l-27 235M0 131 440 30M0 222l440-107" stroke="#d2d9d4" strokeWidth="4" />
    <path d="M-20 146 460 65M153-20l75 275M-12 39l460 160M307-15l-45 265" fill="none" stroke="white" strokeWidth="10" />
    <circle className={styles.radar} key={stage} cx="228" cy="120" r="76" fill="#f5c518" fillOpacity=".18" stroke="#9b7600" strokeDasharray="4 6" />
    <circle cx="228" cy="120" r="11" fill="#f5c518" stroke="#111827" strokeWidth="4" />
    <g fill="#111827" stroke="white" strokeWidth="3">
      <circle cx="158" cy="104" r="8" /><circle cx="250" cy="167" r="8" />
      <circle cx="273" cy="78" r={stage > 0 ? 12 : 8} fill={stage > 0 ? "#b08900" : "#111827"} />
    </g>
  </svg>;
}

export function EmergencyPreview() {
  const [stage, setStage] = useState(0);
  return <div className={styles.walkthrough}>
    <div className={styles.windowBar}><WorkspaceIcon name="pin" /><strong>Emergency map</strong><span>Interactive walkthrough</span></div>
    <EmergencyMap stage={stage} />
    <div className={styles.walkBody}>
      <div className={styles.stageButtons} role="group" aria-label="Emergency walkthrough steps">
        {stages.map(({ label }, index) => <button key={label} type="button" aria-pressed={stage === index} onClick={() => setStage(index)}>{index + 1}. {label}</button>)}
      </div>
      <div className={styles.walkStatus} aria-live="polite"><strong>{stages[stage].title}</strong><p>{stages[stage].text}</p></div>
    </div>
  </div>;
}
