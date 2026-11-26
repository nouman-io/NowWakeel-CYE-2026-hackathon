import Link from "next/link";
import { AccountProfile, ProfileSection } from "@/components/profile/profile";
import { getVerification } from "@/lib/verification/api";
import type { Application } from "@/lib/verification/types";

export default async function Page() {
  const result = await getVerification<Application | null>("/lawyer/verification-status");
  const application = "data" in result ? result.data : null;
  const profile = application?.profile;
  return (
    <AccountProfile role="lawyer" name={profile?.fullName}>
      <ProfileSection title="Professional information" description="Details from your professional application." icon="user">
        {profile ? (
          <>
            <dl><dt>Full legal name</dt><dd>{profile.fullName || "—"}</dd></dl>
            <dl><dt>Phone number</dt><dd>{profile.chamberPhone || profile.contactPhone || "—"}</dd></dl>
          </>
        ) : <p>{"error" in result ? "Professional details could not be loaded." : "No professional application is on file."}</p>}
        <Link href="/lawyer/onboarding">Open professional application →</Link>
      </ProfileSection>
      <ProfileSection title="Practice location" description="Your chamber and legal jurisdiction." icon="briefcase">
        <dl><dt>City</dt><dd>{profile?.city || "—"}</dd></dl>
        <dl><dt>Jurisdiction</dt><dd>{profile?.jurisdiction || "—"}</dd></dl>
        <dl><dt>Chamber address</dt><dd>{profile?.chamberAddress || "—"}</dd></dl>
      </ProfileSection>
      <ProfileSection title="Communication preferences" description="Languages and consultation options from your application." icon="settings">
        <dl><dt>Languages</dt><dd>{profile?.languages?.join(", ") || "—"}</dd></dl>
        <Link href="/lawyer/services">Manage published services →</Link>
      </ProfileSection>
    </AccountProfile>
  );
}
