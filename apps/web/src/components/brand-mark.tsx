export function BrandMark({ onDark = false }: { onDark?: boolean }) {
  return <>
    <path fill={onDark ? "#fff" : "var(--brand-navy, #0b182b)"} d="M1 2h16c3.7 0 6.5 2 8.6 5.6l17.5 29.1 5.8-9.8L42 14.4C39.3 9.5 37.2 5 33 2h18c3.8 0 6.6 2 8.8 5.7L79 39.1l-5.9 11.1c-2 3.8-5.8 4.2-8 .5L50.4 26.9 38.8 50.3c-1.8 3.7-6 4.1-8.2.4Z" />
    <path fill="var(--brand-gold, #ffb20e)" d="M99 2 81.6 32.8c-.6 1.1-1.7 1.2-2.3.1L69.6 16.2c-.5-.8-.5-1.5 0-2.3l4.3-7.1A10 10 0 0 1 82.4 2Z" />
  </>;
}

export function BrandLoaderMark() {
  return <span className="wakeel-logo-loader" aria-hidden="true">
    <svg viewBox="0 0 64 64" width="72" height="72" fill="none" data-wakeel-svg="">
      <circle cx="32" cy="32" r="29" stroke="rgba(11, 24, 43, .16)" strokeWidth="2.5" />
      <circle className="wakeel-loader-ring" cx="32" cy="32" r="29" stroke="var(--brand-gold)" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="68 114" />
      <circle cx="32" cy="32" r="23.5" fill="var(--brand-navy)" />
      <g transform="translate(12 21) scale(.4)"><BrandMark onDark /></g>
    </svg>
  </span>;
}
