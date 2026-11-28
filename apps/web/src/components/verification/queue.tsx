import Link from "next/link";
import { WorkspaceIcon } from "@/components/workspace/icons";
import styles from "./queue.module.css";

type QueueItem = {
  id: string;
  legalName?: string | null;
  state: string;
  submittedAt: string | null;
  approvedAt?: string | null;
};

const dateFormat = new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeZone: "Asia/Karachi" });

export function VerificationQueue({ items, href, approved = false }: {
  items: QueueItem[];
  href: string;
  approved?: boolean;
}) {
  const id = approved ? "approved-applications" : "incoming-applications";
  return <section className={styles.queue} aria-labelledby={id}>
    <header className={styles.heading}>
      <span className={styles.icon}><WorkspaceIcon name={approved ? "shield" : "clipboard"} /></span>
      <h2 id={id}>{approved ? "Approved applications" : "Incoming verification requests"}</h2>
      <span className={styles.count}>{items.length} shown</span>
    </header>
    {items.length ? <div className="table-scroll" tabIndex={0} role="region" aria-labelledby={id}>
      <table aria-labelledby={id}>
        <thead><tr><th scope="col">Applicant</th><th scope="col">Status</th><th scope="col">{approved ? "Approved on" : "Submitted on"}</th><th scope="col">Action</th></tr></thead>
        <tbody>{items.map(item => {
          const date = approved ? item.approvedAt : item.submittedAt;
          return <tr key={item.id}>
            <td><Link className={styles.applicant} href={`${href}/${item.id}`}>{item.legalName || item.id}</Link></td>
            <td><span className={styles.state} data-state={item.state}>{item.state === "SUBMITTED" ? "Awaiting review" : item.state.replaceAll("_", " ").toLowerCase()}</span></td>
            <td>{date ? <time dateTime={date}>{dateFormat.format(new Date(date))}</time> : "Unavailable"}</td>
            <td><Link className={styles.reference} href={`${href}/${item.id}`}>{approved ? "View record" : "Open application"}<WorkspaceIcon name="arrow" /></Link></td>
          </tr>;
        })}</tbody>
      </table>
    </div> : <p className={styles.empty}>{approved ? "No approved applications to show." : "No verification requests in this queue."}</p>}
  </section>;
}
