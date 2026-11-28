import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { ActivationForm } from "@/components/verification/forms";
import { OfferingForm } from "@/components/catalog/forms";
import { ServiceSummary } from "@/components/catalog/results";
import { getVerification } from "@/lib/verification/api";
import type { Application } from "@/lib/verification/types";
import { getCatalog, type Area, type Offering, type Page as Results } from "@/lib/catalog/api";
import styles from "../management.module.css";

export default async function Page() {
  const catalogRequest = getCatalog<Results<Area>>("/practice-areas");
  const [verification, services] = await Promise.all([
    getVerification<Application | null>("/lawyer/verification-status"),
    getCatalog<Results<Offering> & { demoPracticeAreas?: string[] }>("/lawyer/services", true),
  ]);
  if ("error" in verification) return <RoutePage title="Lawyer services" description="Manage your published services."><ErrorState>Verification could not be checked.</ErrorState></RoutePage>;
  const app = verification.data;
  const demoAreas = services.data?.demoPracticeAreas;
  if (!demoAreas && (app?.state !== "APPROVED" || !app.profile.servicesActive)) {
    return <RoutePage title="Lawyer services" description="Approved professional access is required.">
      {app?.state === "APPROVED" ? <ActivationForm /> : <p>Your application must be approved before you can publish.</p>}
    </RoutePage>;
  }
  const catalog = await catalogRequest;
  const approved = new Set((demoAreas ?? app?.profile.practiceAreas ?? []).map((name) => name.toLowerCase()));
  const areas = catalog.data?.items.filter((area) => approved.has(area.name.toLowerCase())) ?? [];
  return <RoutePage title="Lawyer services" description={demoAreas ? "DEMO / TEST ACCOUNT · Development services only." : "Manage published scopes, coverage, modes and fees."}>
    {!catalog.data || !services.data ? <ErrorState>Services are unavailable or your account is restricted.</ErrorState>
      : <div className={styles.records}>
        {!areas.length ? <p className={styles.empty}>No approved areas match the canonical catalog.</p> : <section className={styles.editor}>
          <h2>New service</h2><OfferingForm areas={areas} />
        </section>}
        {!services.data.items.length && <p className={styles.empty}>No services yet.</p>}
        {services.data.items.map((item) => <details key={item.id}>
          <summary>{item.name} · {item.published ? "Published" : "Draft"}</summary>
          <p><ServiceSummary service={item} /></p>
          <OfferingForm areas={areas} item={item} />
        </details>)}
      </div>}
  </RoutePage>;
}
