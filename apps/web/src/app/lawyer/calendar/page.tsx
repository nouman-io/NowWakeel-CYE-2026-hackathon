import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { AppointmentEmptyState } from "@/components/legal-art";
import { WindowForm } from "@/components/catalog/forms";
import { getCatalog, localTime, type Window, type Page as Results } from "@/lib/catalog/api";
import styles from "../management.module.css";

export default async function Page() {
  const result = await getCatalog<Results<Window>>("/non-emergency/availability", true);
  return <RoutePage title="Availability" description="Manage dated planned availability windows in Pakistan time.">
    {!result.data ? <ErrorState>Activate approved professional access before managing availability, or reload to retry.</ErrorState>
      : <div className={styles.records}>
        <section className={styles.editor}><h2>New availability window</h2><WindowForm /></section>
        {!result.data.items.length && <AppointmentEmptyState className={styles.empty} message="No future availability windows." />}
        {result.data.items.map((item) => <details key={item.id}>
          <summary>{localTime(item.startsAt)} to {localTime(item.endsAt)} · {item.mode} · {item.active ? "Active" : "Inactive"}</summary>
          <WindowForm item={item} />
        </details>)}
      </div>}
  </RoutePage>;
}
