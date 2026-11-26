import { Navigation } from "@/components/navigation";
import { EmptyTable, ErrorState } from "@/components/shell";
import { identityRequest } from "@/lib/auth/identity";
import { accessToken } from "@/lib/auth/server";
import { localTime } from "@/lib/catalog/api";

type Row = { id: string; state: string };
type Operations = {
  planned: (Row & { starts_at: string })[];
  urgent: (Row & { category: string })[];
};

function Summary({ caption, detail, rows }: {
  caption: string;
  detail: string;
  rows: (Row & { display: string })[];
}) {
  const columns = ["Reference", detail, "Recorded status"];
  if (!rows.length) return <EmptyTable caption={caption} columns={columns} message="No records." />;
  return <div className="table-scroll" tabIndex={0} role="region" aria-label={caption}>
    <table>
      <caption>{caption}</caption>
      <thead><tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
      <tbody>{rows.map((row) => <tr key={row.id}>
        <td>{row.id}</td><td>{row.display}</td><td>{row.state}</td>
      </tr>)}</tbody>
    </table>
  </div>;
}

export default async function Page() {
  const token = await accessToken();
  const result = token ? await identityRequest<Operations>("/admin/operations", token) : null;
  const data = result?.data;
  return <div className="route-page">
    <header className="workspace-route-heading"><h1>Booking operations</h1></header>
    <Navigation label="Operations navigation" links={[
      { href: "#planned", label: "Planned bookings" },
      { href: "#urgent", label: "Emergency monitoring" },
    ]} />
    {!data ? <ErrorState>Booking operations are unavailable. Refresh to try again.</ErrorState> : <>
      <p>Showing up to 50 recent records per workflow.</p>
      <section id="planned" aria-labelledby="planned-heading">
        <h2 id="planned-heading">Planned bookings</h2>
        <Summary caption="Scheduled booking records" detail="Appointment"
          rows={data.planned.map((row) => ({ ...row, display: localTime(row.starts_at) }))} />
      </section>
      <section id="urgent" aria-labelledby="urgent-heading">
        <h2 id="urgent-heading">Emergency monitoring</h2>
        <Summary caption="Urgent request records" detail="Category"
          rows={data.urgent.map((row) => ({ ...row, display: row.category }))} />
      </section>
    </>}
  </div>;
}
