export default function Loading() {
  return (
    <div className="route-loading-fallback" role="status" aria-live="polite">
      <div className="global-loading-pill">
        <span className="loading-spinner" aria-hidden="true" />
        <span>Loading page…</span>
      </div>
    </div>
  );
}
