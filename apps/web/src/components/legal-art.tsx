import Image from "next/image";
import styles from "./legal-art.module.css";
import type { LegalMotif } from "./legal-motifs";

export function LegalArt({ motif, size = 72, className, animated = false }: {
  motif: LegalMotif; size?: number; className?: string; animated?: boolean;
}) {
  return <Image
    alt=""
    aria-hidden="true"
    unoptimized
    src={`/workspace/legal-art/${motif}.webp`}
    width={size}
    height={size}
    className={[styles.object, animated && styles.animated, className].filter(Boolean).join(" ")}
  />;
}

export function AppointmentEmptyState({ className, message }: { className: string; message: string }) {
  return <div className={`${className} ${styles.appointmentEmpty}`}>
    <p>{message}</p>
    <LegalArt motif="appointment" size={112} />
  </div>;
}
