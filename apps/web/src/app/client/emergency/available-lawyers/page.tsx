import Link from "next/link";
import { ErrorState } from "@/components/shell";
import { uuid } from "@/lib/catalog/api";
import { dispatchLookup, urgentRoot } from "@/features/emergency/api";
import { LiveDispatchClient } from "@/features/emergency/live-dispatch";
import { EmergencyHeading } from "@/features/emergency/portal";

export default async function Page({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const id = (await searchParams).id;
  const valid = typeof id === "string" && uuid.test(id);
  const result = valid ? await dispatchLookup(id) : null;

  if (!valid || !result?.data) {
    return (
      <>
        <EmergencyHeading
          title="Nearby urgent lawyers"
          description="Broadcast your problem and offer to nearby online lawyers within 5–10 km."
        />
        <div className="emergency-card">
          <div className="emergency-actions">
            <Link className="emergency-action" href={`${urgentRoot}/start`}>Start urgent intake</Link>
            <Link className="emergency-exit" href={`${urgentRoot}/requests`}>Your urgent requests</Link>
          </div>
          {!valid ? (
            <p>Complete your urgent intake first to see nearby online lawyers and live acceptances.</p>
          ) : (
            <ErrorState>Nearby lawyer availability could not be loaded. Reload to retry.</ErrorState>
          )}
        </div>
      </>
    );
  }

  const offerCount = result.data.offers.filter((o) => o.state === "PENDING").length;
  return (
    <>
      <EmergencyHeading
        title={offerCount > 0 ? `${offerCount} lawyer ${offerCount === 1 ? "response" : "responses"} received` : "Nearby urgent lawyers & live offers"}
        description="Broadcast your problem and PKR offer. Registered lawyers with active location within 5–10 km can accept or counter-offer in real time."
      />
      <LiveDispatchClient initial={result.data} />
    </>
  );
}
