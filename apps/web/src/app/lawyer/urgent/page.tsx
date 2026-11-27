import { Suspense } from "react";
import { RoutePage } from "@/components/route-page";
import { ErrorState, LoadingState } from "@/components/shell";
import { getCatalog, type Page as Result } from "@/lib/catalog/api";
import type { RadarView, Summary } from "@/features/emergency/api";
import { LawyerDriverConsole } from "@/features/emergency/lawyer-driver-console";
import { IncomingCalls } from "@/features/emergency/incoming-calls";
import { UrgentLive } from "@/features/emergency/live";

export default async function Page({ searchParams }: { searchParams: Promise<{ offset?: string }> }) {
  const raw = (await searchParams).offset;
  const offset = typeof raw === "string" && /^\d{1,5}$/.test(raw) && Number(raw) <= 10000 ? Number(raw) : 0;
  return (
    <RoutePage
      title="Emergency driver console"
      description="Go online with live GPS to see nearby client broadcasts on the map, accept or counter-offer, and manage active trips."
    >
      <Suspense fallback={<LoadingState>Loading emergency driver console…</LoadingState>}>
        <DriverConsole offset={offset} />
      </Suspense>
    </RoutePage>
  );
}

async function DriverConsole({ offset }: { offset: number }) {
  const radarRequest = getCatalog<RadarView>("/emergency/radar", true);
  const assigned = getCatalog<Result<Summary>>(`/emergency/requests?view=lawyer&offset=${offset}`, true)
    .then(({ data }) => data ?? { items: [], nextOffset: null })
    .catch(() => ({ items: [], nextOffset: null }));
  const radar = await radarRequest;
  return <>
    <UrgentLive />
    {!radar.data ? (
      <section className="emergency-card">
        <ErrorState>Approved, active professional access is required to use the emergency driver console.</ErrorState>
      </section>
    ) : (
      <LawyerDriverConsole
        initialRadar={radar.data}
        assigned={assigned}
        offset={offset}
        incomingCalls={<IncomingCalls lawyer />}
      />
    )}
  </>;
}
