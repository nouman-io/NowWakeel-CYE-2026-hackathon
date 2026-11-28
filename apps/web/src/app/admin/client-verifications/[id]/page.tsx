import { AuthForm } from "@/components/auth-form";
import Link from "next/link";
import { SelectField, TextField } from "@/components/form-fields";
import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { WorkspaceIcon } from "@/components/workspace/icons";
import { requireUuid } from "@/lib/route-params";
import { getVerification } from "@/lib/verification/api";
import { decideClientVerification } from "@/lib/verification/client-actions";
import type { ClientVerification } from "@/lib/verification/client-types";
import styles from "@/components/verification/queue.module.css";

type ClientDetail = ClientVerification & {
  cnic: string | null;
  reviewedAt: string | null;
  profile: Record<"city" | "district" | "province" | "streetAddress" | "postalCode" | "mobileNumber" | "language" | "cnicLast4", string | null> | null;
};

const dateFormat = new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeZone: "Asia/Karachi" });

function ClientDetails({ data }: { data: ClientDetail }) {
  const profile = data.profile;
  const rows = [
    ["Legal name", data.legalName],
    ["CNIC number", data.cnic ?? (profile?.cnicLast4 ? `Ending in ${profile.cnicLast4}` : null)],
    ["Mobile number", profile?.mobileNumber],
    ["Street address", profile?.streetAddress],
    ["City", profile?.city],
    ["District", profile?.district],
    ["Province", profile?.province],
    ["Postal code", profile?.postalCode],
    ["Preferred language", profile?.language === "en" ? "English" : profile?.language === "ur" ? "Urdu" : profile?.language],
    ["Submitted on", data.submittedAt && dateFormat.format(new Date(data.submittedAt))],
    ...(data.reviewedAt ? [[data.state === "APPROVED" ? "Approved on" : "Reviewed on", dateFormat.format(new Date(data.reviewedAt))]] : []),
    ...(data.reason ? [["Review note", data.reason]] : []),
  ];
  return <section className={styles.queue} aria-labelledby="client-details-heading">
    <header className={styles.heading}>
      <span className={styles.icon}><WorkspaceIcon name="user" /></span>
      <div><h2 id="client-details-heading">Applicant details</h2><p>{data.legalName}</p></div>
      <span className={`${styles.count} ${styles.state}`} data-state={data.state}>
        {data.state === "SUBMITTED" ? "Awaiting review" : data.state.replaceAll("_", " ").toLowerCase()}
      </span>
    </header>
    <table className={styles.detailsTable} aria-labelledby="client-details-heading">
      <tbody>{rows.map(([label, value]) => <tr key={label}>
        <th scope="row">{label}</th><td>{value || "Unavailable"}</td>
      </tr>)}</tbody>
    </table>
  </section>;
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = requireUuid((await params).id);
  const result = await getVerification<ClientDetail>(`/admin/client-verifications/${id}`);
  const approved = "data" in result && result.data.state === "APPROVED";
  return <RoutePage title={approved ? "Approved client identity" : "Review client identity"}
    description={approved ? "View the approved profile, review decision and submitted identity documents." : "Compare the applicant’s details with both sides of their CNIC before recording your decision."}>
    <Link className={styles.back} href={approved ? "/admin/client-verifications#approved-applications" : "/admin/client-verifications"}><WorkspaceIcon name="arrow" /> Back to verification queue</Link>
    {"error" in result ? <ErrorState>Application is unavailable.</ErrorState> : <div className={styles.reviewLayout}>
      <ClientDetails data={result.data} />
      {approved || result.data.state === "SUBMITTED" ? <div className={styles.reviewSidebar}>
        <section className={styles.queue} aria-labelledby="client-evidence-heading">
          <header className={styles.heading}><span className={styles.icon}><WorkspaceIcon name="folder" /></span><h2 id="client-evidence-heading">Identity documents</h2></header>
          <div className={styles.documents}>{(["front", "back"] as const).map(side => <div key={side}>
            <strong>{side === "front" ? "CNIC front" : "CNIC back"}</strong>
            <a className={styles.reference} href={`/api/client-verification-documents/${id}/${side}?view=inline`}
              target="_blank" rel="noopener noreferrer" aria-label={`View CNIC ${side} (opens in a new tab)`}>View document <WorkspaceIcon name="external" /></a>
          </div>)}</div>
        </section>
        {result.data.state === "SUBMITTED" && <section className={styles.queue} aria-labelledby="client-decision-heading">
        <header className={styles.heading}><span className={styles.icon}><WorkspaceIcon name="clipboard" /></span><h2 id="client-decision-heading">Review decision</h2></header>
        <p>Request replacements for any attachments you cannot read or verify.</p>
        <AuthForm label="Record client decision" action={decideClientVerification}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="version" value={result.data.version} />
          <SelectField name="decision" label="Decision" required options={[
            { value: "APPROVED", label: "Approve client" },
            { value: "CHANGES_REQUESTED", label: "Request corrections" },
            { value: "REJECTED", label: "Reject application" },
          ]} />
          <TextField name="reason" label="Review note visible to the client" maxLength={500} required />
        </AuthForm>
        </section>}
      </div> : null}
    </div>}
  </RoutePage>;
}
