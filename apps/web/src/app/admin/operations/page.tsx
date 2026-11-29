import { ErrorState } from "@/components/shell";
import { WorkspaceIcon } from "@/components/workspace/icons";
import { WorkspaceHeadingArt } from "@/components/workspace/workspace-heading-art";
import { identityRequest } from "@/lib/auth/identity";
import { accessToken } from "@/lib/auth/server";
import { localTime } from "@/lib/catalog/api";
import styles from "./operations.module.css";

type Row = { id: string; state: string };
type Operations = {
  planned: (Row & { starts_at: string })[];
  urgent: (Row & { category: string })[];
};

function Summary({ id, title, icon, detail, empty, rows }: {
  id: string;
  title: string;
  icon: "calendar" | "siren";
  detail: string;
  empty: string;
  rows: (Row & { display: string })[];
}) {
  const columns = ["Reference", detail, "Recorded status"];
  const heading = `${id}-heading`;
  return <section id={id} className={styles.card} aria-labelledby={heading}>
    <header className={styles.cardHeader}>
      <span className={styles.icon}><WorkspaceIcon name={icon} /></span>
      <h2 id={heading}>{title}</h2>
      <span className={styles.count}>{rows.length} shown</span>
    </header>
    {rows.length ? <div className="table-scroll" tabIndex={0} role="region" aria-labelledby={heading}>
      <table aria-labelledby={heading}>
        <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.id}>
          <td><code>{row.id}</code></td>
          <td>{row.display}</td>
          <td><span className={styles.state}>{row.state.replaceAll("_", " ")}</span></td>
        </tr>)}</tbody>
      </table>
    </div> : <p className={styles.empty}>{empty}</p>}
  </section>;
}

export default async function Page() {
  const token = await accessToken();
  const result = token ? await identityRequest<Operations>("/admin/operations", token) : null;
  const data = result?.data;
  return <div className={styles.page}>
    <header className={styles.heading} data-workspace-heading>
      <h1>Booking operations</h1>
      <p>View up to 50 recent records per workflow.</p>
      <WorkspaceHeadingArt />
    </header>
    {!data ? <div className={styles.error}><ErrorState>Booking operations are unavailable. Refresh to try again.</ErrorState></div> : <>
      <nav className={styles.jump} aria-label="Operations navigation">
        <a href="#planned">Planned bookings <WorkspaceIcon name="arrow" /></a>
        <a href="#urgent">Emergency monitoring <WorkspaceIcon name="arrow" /></a>
      </nav>
      <Summary id="planned" title="Planned bookings" icon="calendar" detail="Appointment" empty="No planned bookings recorded."
        rows={data.planned.map(row => ({ ...row, display: localTime(row.starts_at) }))} />
      <Summary id="urgent" title="Emergency monitoring" icon="siren" detail="Category" empty="No emergency requests recorded."
        rows={data.urgent.map(row => ({ ...row, display: row.category }))} />
    </>}
  </div>;
}
