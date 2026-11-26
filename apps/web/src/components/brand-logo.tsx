import Link from "next/link";

export function BrandLogo({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <Link href="/" aria-label="WakeelNow home" className={`brand-logo${className ? ` ${className}` : ""}`}>
      <svg aria-hidden="true" viewBox="0 0 176 48" width="176" height="48">
        <g transform="translate(4 6)">
          <rect width="36" height="36" rx="10" fill="#111827" />
          <g transform="translate(6 6)" fill="none" stroke="#F5C518" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
            <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
            <path d="M7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
          </g>
        </g>
        <text x="50" y="32" fontFamily="Manrope, Arial, sans-serif" fontSize="23" fontWeight="800" letterSpacing="-1.3" fill={onDark ? "#fff" : "#111827"}>
          WakeelNow<tspan fill={onDark ? "#F5C518" : "#D9AE00"}>.</tspan>
        </text>
      </svg>
    </Link>
  );
}
