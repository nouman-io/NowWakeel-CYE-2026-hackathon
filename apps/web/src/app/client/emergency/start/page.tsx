import { UrgentWizard } from "@/features/emergency/wizard";
import { identityRequest, type Identity } from "@/lib/auth/identity";
import { accessToken } from "@/lib/auth/server";

export default async function Page() {
  const token = await accessToken();
  const profile = token ? (await identityRequest<Identity>("/me", token)).data : null;
  return <UrgentWizard profile={profile ?? undefined} />;
}
