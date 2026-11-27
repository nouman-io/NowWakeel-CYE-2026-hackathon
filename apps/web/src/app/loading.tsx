export default function Loading() {
  return (
    <div className="route-loading-fallback" role="status" aria-live="polite">
      <div className="route-loading-placeholder" aria-hidden="true"><span /><span /><span /></div>
      <span>Loading page…</span>
    </div>
  );
}
