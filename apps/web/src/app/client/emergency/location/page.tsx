import Link from "next/link";
import { redirect } from "next/navigation";
import { uuid } from "@/lib/catalog/api";
import { intakeLookup } from "@/features/emergency/api";
import { UrgentWizard } from "@/features/emergency/wizard";

export default async function Page({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  if (!id) redirect("/client/emergency/start");
  const row = uuid.test(id) ? await intakeLookup(id) : null;
  if (row?.data) return <UrgentWizard initial={row.data} />;

  return <section className="emergency-card">
    <h1>Intake unavailable</h1>
    <Link href="/client/emergency/start">Start an urgent request</Link>
  </section>;
}
