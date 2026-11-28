import Link from "next/link";
import { RoutePage } from "@/components/route-page";
import { ServiceSummary } from "@/components/catalog/results";
import styles from "@/components/catalog/planned-search.module.css";
import { getCatalog, uuid, type Lawyer, type Page as Results } from "@/lib/catalog/api";
import { requireUuid } from "@/lib/route-params";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ intakeId?: string }> }) {
  const id = requireUuid((await params).id);
  const intake = (await searchParams).intakeId;
  const valid = typeof intake === "string" && uuid.test(intake);
  const result = valid ? await getCatalog<Results<Lawyer>>(`/search/lawyers?intakeId=${intake}&lawyerId=${id}`, true) : null;
  const lawyer = result?.data?.items[0];
  return <RoutePage title={lawyer?.displayName ?? "Planned lawyer and service"} description="Review published services within your confirmed practice area."
    links={[{ href: valid ? `/client/non-emergency/lawyers?intakeId=${intake}` : "/client/non-emergency/intake", label: "Back to planned search" }]}>
    {!lawyer ? <p className={styles.appointmentEmpty}>Confirm an intake and choose an eligible lawyer to see matching services.</p> : <>
      <div className={styles.lawyerOverview}>
        <strong>Verified advocate</strong>
        <span>{lawyer.city} · {lawyer.jurisdiction} · {lawyer.experienceYears} years of experience</span>
      </div>
      <h2>Matching services</h2>
      <ul className={styles.plannedServices}>{lawyer.services.map((service) => <li key={service.id}>
        <div><ServiceSummary service={service} planned /></div>
        <Link className={styles.chooseService} href={`/client/non-emergency/appointment?serviceId=${service.id}&lawyerId=${id}&intakeId=${intake}`}>Choose this lawyer and service</Link>
      </li>)}</ul>
    </>}
  </RoutePage>;
}
