import { headers } from "next/headers";
import { UrgentWizard } from "@/features/emergency/wizard";
import { emergencyDefaultsHeader, readEmergencyDefaults } from "@/lib/auth/emergency-defaults";

export default async function Page() {
  const profile = readEmergencyDefaults((await headers()).get(emergencyDefaultsHeader));
  return <UrgentWizard profile={profile} />;
}
