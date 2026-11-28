import { BrandLoaderMark } from "@/components/brand-mark";
export default function Loading() {
  return (
    <div className="route-loading-fallback" role="status" aria-live="polite" aria-label="Loading">
      <BrandLoaderMark />
    </div>
  );
}
