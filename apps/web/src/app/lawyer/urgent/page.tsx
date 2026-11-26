import Link from "next/link";
import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { getCatalog, type Page as Result } from "@/lib/catalog/api";
import type { Presence, RadarView, Summary } from "@/features/emergency/api";
import { UrgentList } from "@/features/emergency/panels";
import { PresencePanel } from "@/features/emergency/presence-panel";
import { LawyerRadar } from "@/features/emergency/lawyer-radar";
import { UrgentLive } from "@/features/emergency/live";
import { IncomingCalls } from "@/features/emergency/incoming-calls";

export default async function Page({ searchParams }: { searchParams: Promise<{ offset?: string }> }) {
  const raw = (await searchParams).offset;
  const offset = typeof raw === "string" && /^\d{1,5}$/.test(raw) && Number(raw) <= 10000 ? Number(raw) : 0;
  const [presence, radar, result] = await Promise.all([
    getCatalog<Presence>("/emergency/availability", true),
    getCatalog<RadarView>("/emergency/radar", true),
    getCatalog<Result<Summary>>(`/emergency/requests?view=lawyer&offset=${offset}`, true),
  ]);

  return (
    <RoutePage
      title="Emergency requests"
      description="Go online with your location ON to receive nearby client broadcasts within 5–10 km and manage active requests."
    >
      {presence.data ? (
        <PresencePanel presence={presence.data} />
      ) : (
        <>
          <UrgentLive />
          <ErrorState>Approved, active professional access is required to change availability.</ErrorState>
        </>
      )}

      {radar.data && <LawyerRadar initial={radar.data} />}

      <h2>Assigned urgent requests</h2>
      <IncomingCalls lawyer />
      {!result.data ? (
        <ErrorState>Your inbox could not be loaded. Reload to retry.</ErrorState>
      ) : (
        <>
          <UrgentList items={result.data.items} lawyer />
          {offset > 0 && <p><Link href={`/lawyer/urgent?offset=${Math.max(0, offset - 20)}`}>Previous page</Link></p>}
          {result.data.nextOffset !== null && <p><Link href={`/lawyer/urgent?offset=${result.data.nextOffset}`}>Next page</Link></p>}
        </>
      )}
    </RoutePage>
  );
}
