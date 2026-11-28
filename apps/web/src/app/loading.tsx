export default function Loading() {
  return (
    <div className="route-loading-fallback" role="status" aria-live="polite" aria-label="Loading">
      <span className="wakeel-logo-loader" aria-hidden="true">
        <svg viewBox="0 0 64 64" width="72" height="72" fill="none" data-wakeel-svg="">
          <circle cx="32" cy="32" r="29" stroke="rgba(17, 24, 39, 0.16)" strokeWidth="2.5" />
          <circle className="wakeel-loader-ring" cx="32" cy="32" r="29" stroke="#F5C518" strokeWidth="3" strokeLinecap="round" strokeDasharray="68 130" />
          <circle cx="32" cy="32" r="23.5" fill="#111827" stroke="rgba(245, 197, 24, 0.45)" strokeWidth="1.2" />
          <g className="wakeel-loader-scales" stroke="#F5C518" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M32 20v22" />
            <path d="M25.5 42h13" />
            <path d="M21 25.5c2.5 0 6-1.2 11-2.5 5 1.3 8.5 2.5 11 2.5" />
            <path d="m19.5 35.5 3-8.5 3 8.5c-.85.65-1.9 1-3 1s-2.15-.35-3-1Z" fill="#F5C518" fillOpacity="0.22" />
            <path d="m38.5 35.5 3-8.5 3 8.5c-.85.65-1.9 1-3 1s-2.15-.35-3-1Z" fill="#F5C518" fillOpacity="0.22" />
          </g>
        </svg>
      </span>
    </div>
  );
}
