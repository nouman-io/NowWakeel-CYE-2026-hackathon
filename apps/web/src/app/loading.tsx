import { LoadingState } from "@/components/shell";

export default function Loading() {
  return (
    <div className="route-loading-fallback">
      <LoadingState>Loading page…</LoadingState>
    </div>
  );
}
