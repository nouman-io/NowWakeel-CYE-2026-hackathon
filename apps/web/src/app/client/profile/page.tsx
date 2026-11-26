import { redirect } from "next/navigation";
import { RoutePage } from "@/components/route-page";
import { AuthForm } from "@/components/auth-form";
import { AccountProfileFields } from "@/components/account-fields";
import { completeProfile } from "@/lib/auth/actions";
import { identityRequest, type Identity } from "@/lib/auth/identity";
import { accessToken } from "@/lib/auth/server";

export default async function Page() {
  const token = await accessToken();
  if (!token) redirect("/auth/login?next=%2Fclient%2Fprofile");
  const result = await identityRequest<Identity>("/me", token);
  if (!result.data) {
    if (result.status === 401) redirect("/auth/login?next=%2Fclient%2Fprofile");
    return <RoutePage title="Your profile" description="Your profile could not be loaded. Refresh to try again." />;
  }
  return (
    <RoutePage title="Your profile" description="Update your name, city, preferred language and optional contact details.">
      <AuthForm action={completeProfile} label="Save profile">
        <div className="workspace-profile-fields">
          <AccountProfileFields identity={result.data} editing />
        </div>
      </AuthForm>
    </RoutePage>
  );
}
