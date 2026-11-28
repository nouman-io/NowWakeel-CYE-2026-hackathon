import Link from "next/link";
import { ErrorState } from "@/components/shell";
import { getCatalog } from "@/lib/catalog/api";
import { requireUuid } from "@/lib/route-params";
import { requestLookup, type Presence } from "@/features/emergency/api";
import { LawyerTripView } from "@/features/emergency/lawyer-trip-view";
import { EmergencyHeading } from "@/features/emergency/portal";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const result = await requestLookup(requireUuid((await params).id));
  if (result.data?.viewer === "lawyer") {
    let initialLawyer: { latitude: number; longitude: number } | null = null;
    if (result.data.state === "ACTIVE" && result.data.mode === "ON_SITE") {
      const pres = await getCatalog<Presence>("/emergency/availability", true).catch(() => ({ data: null }));
      if (pres.data?.latitude != null && pres.data?.longitude != null) {
        initialLawyer = { latitude: pres.data.latitude, longitude: pres.data.longitude };
      }
    }
    return <LawyerTripView row={result.data} initialLawyer={initialLawyer} />;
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
