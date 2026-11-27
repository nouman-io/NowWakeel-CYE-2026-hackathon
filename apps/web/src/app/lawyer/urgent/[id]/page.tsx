import Link from "next/link";
import { ErrorState } from "@/components/shell";
import { requireUuid } from "@/lib/route-params";
import { requestLookup } from "@/features/emergency/api";
import { LawyerTripView } from "@/features/emergency/lawyer-trip-view";
import { EmergencyHeading } from "@/features/emergency/portal";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const result = await requestLookup(requireUuid((await params).id));
  if (result.data?.viewer === "lawyer") {
    return <LawyerTripView row={result.data} />;
  }
  return (
    <>
      <p>
        <Link href="/lawyer/urgent">← Back to driver console</Link>
      </p>
      <EmergencyHeading title="Urgent assistance request" description="View requests addressed to you." />
      <ErrorState>This urgent request is unavailable.</ErrorState>
    </>
  );
}
