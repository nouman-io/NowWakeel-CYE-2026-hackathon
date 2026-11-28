import Link from "next/link";
import { BrandMark } from "./brand-mark";

export function BrandLogo({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <Link href="/" aria-label="WakeelNow home" className={`brand-logo${className ? ` ${className}` : ""}`}>
      <svg aria-hidden="true" viewBox="0 0 176 48" width="176" height="48" data-wakeel-svg="">
        <g transform="translate(2 12) scale(.43)"><BrandMark onDark={onDark} /></g>
        <text x="50" y="32" fontFamily="Manrope, Arial, sans-serif" fontSize="23" fontWeight="800" letterSpacing="-1.3" fill={onDark ? "#fff" : "var(--brand-navy)"}>
          Wakeel<tspan fill="var(--brand-gold)">Now</tspan>
        </text>
      </svg>
    </Link>
  );
}
