import Link from "next/link";
import { AccountProfile, ProfileSection } from "@/components/profile/profile";
import { identityRequest, type Identity } from "@/lib/auth/identity";
import { accessToken } from "@/lib/auth/server";

export default async function Page() {
  const token = await accessToken();
  const result = token ? await identityRequest<Identity>("/me", token) : null;
  const identity = result?.data;

  return (
    <AccountProfile role="admin" name={identity?.displayName}>
      <ProfileSection title="Account information" description="Review your administration account and access." icon="shield">
        {identity ? (
          <>
            <dl><dt>Account name</dt><dd>{identity.displayName || "—"}</dd></dl>
            <dl><dt>Workspace access</dt><dd>{identity.permissions.roles.includes("admin") ? "Administrator" : "Reviewer"}</dd></dl>
          </>
        ) : <p>Account details could not be loaded. Refresh to try again.</p>}
      </ProfileSection>
      <ProfileSection title="Account security" description="Manage access to your account." icon="settings">
        <Link href="/auth/recover">Reset your password →</Link>
      </ProfileSection>
    </AccountProfile>
  );
}
