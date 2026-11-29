import Link from "next/link";
import { redirect } from "next/navigation";
import { uuid } from "@/lib/catalog/api";
import { intakeLookup } from "@/features/emergency/api";
import { UrgentWizard } from "@/features/emergency/wizard";
import { InteractiveLegalArt } from "@/components/workspace/workspace-heading-art";

export default async function Page({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  if (!id) redirect("/client/emergency/start");
  const row = uuid.test(id) ? await intakeLookup(id) : null;
  if (row?.data) return <UrgentWizard initial={row.data} />;

  return <section className="emergency-card">
    <div className="emergency-art-title"><h1>Intake unavailable</h1><InteractiveLegalArt motif="location" /></div>
    <Link href="/client/emergency/start">Start an urgent request</Link>
  </section>;
}
