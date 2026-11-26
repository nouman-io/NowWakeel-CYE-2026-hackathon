import Link from "next/link";
import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { getCatalog, type Page as Result } from "@/lib/catalog/api";
import type { Presence, RadarView, Summary } from "@/features/emergency/api";
import { UrgentList } from "@/features/emergency/panels";
import { PresencePanel } from "@/features/emergency/presence-panel";
import { LawyerRadar } from "@/features/emergency/lawyer-radar";
import { UrgentLive } from "@/features/emergency/live";
import styles from "@/features/emergency/intake.module.css";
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
      <div className={styles.lawyerLayout}>
        <div className={styles.lawyerControls}>
          {presence.data ? <PresencePanel presence={presence.data} /> : (
            <section className="emergency-card">
              <UrgentLive />
              <ErrorState>Approved, active professional access is required to change availability.</ErrorState>
            </section>
          )}
        </div>
        <div className={styles.lawyerFeed}>
          {radar.data ? <LawyerRadar initial={radar.data} /> : (
            <section className="emergency-card">
              <h2>Live request inbox</h2>
              <ErrorState>The live inbox could not be loaded. Refresh to try again.</ErrorState>
            </section>
          )}
          <section className="emergency-card">
            <h2>Assigned urgent requests</h2>
            <IncomingCalls lawyer />
            {!result.data ? <ErrorState>Your assigned requests could not be loaded. Reload to retry.</ErrorState> : (
              <>
                <UrgentList items={result.data.items} lawyer />
                <div className="emergency-actions">
                  {offset > 0 && <Link href={`/lawyer/urgent?offset=${Math.max(0, offset - 20)}`}>Previous page</Link>}
                  {result.data.nextOffset !== null && <Link href={`/lawyer/urgent?offset=${result.data.nextOffset}`}>Next page</Link>}
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </RoutePage>
  );
}
