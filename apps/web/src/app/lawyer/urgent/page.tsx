import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { getCatalog, type Page as Result } from "@/lib/catalog/api";
import type { RadarView, Summary } from "@/features/emergency/api";
import { LawyerDriverConsole } from "@/features/emergency/lawyer-driver-console";
import { IncomingCalls } from "@/features/emergency/incoming-calls";
import { UrgentLive } from "@/features/emergency/live";

export default async function Page({ searchParams }: { searchParams: Promise<{ offset?: string }> }) {
  const raw = (await searchParams).offset;
  const offset = typeof raw === "string" && /^\d{1,5}$/.test(raw) && Number(raw) <= 10000 ? Number(raw) : 0;
  const [radar, result] = await Promise.all([
    getCatalog<RadarView>("/emergency/radar", true),
    getCatalog<Result<Summary>>(`/emergency/requests?view=lawyer&offset=${offset}`, true),
  ]);

  return (
    <RoutePage
      title="Emergency driver console"
      description="Go online with live GPS to see nearby client broadcasts on the map, accept or counter-offer, and manage active trips."
    >
      <UrgentLive />
      {!radar.data ? (
        <section className="emergency-card">
          <ErrorState>Approved, active professional access is required to use the emergency driver console.</ErrorState>
        </section>
      ) : (
        <LawyerDriverConsole
          initialRadar={radar.data}
          assigned={result.data?.items ?? []}
          offset={offset}
          nextOffset={result.data?.nextOffset ?? null}
          incomingCalls={<IncomingCalls lawyer />}
        />
      )}
    </RoutePage>
  );
}
