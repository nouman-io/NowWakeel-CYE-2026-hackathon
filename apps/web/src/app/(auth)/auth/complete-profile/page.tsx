import { redirect } from "next/navigation";
import { InputField } from "@/components/form-fields";
import { SignOut } from "@/components/sign-out";
import { getVerification } from "@/lib/verification/api";
import type { ClientVerification } from "@/lib/verification/client-types";
import { AuthCard } from "@/components/auth-shell";
import { AuthForm } from "@/components/auth-form";
import { AccountProfileFields } from "@/components/account-fields";
import { completeProfile } from "@/lib/auth/actions";
import { identityRequest, type Identity } from "@/lib/auth/identity";
import { returnPath } from "@/lib/auth/return-path";
import { accessToken } from "@/lib/auth/server";
import styles from "@/components/auth.module.css";

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = returnPath((await searchParams).next);
  const token = await accessToken();
  if (!token) redirect("/auth/login");
  const result = await identityRequest<Identity>("/me", token);
  if (result.status === 401) redirect("/auth/login");
  if (!result.data) redirect("/auth/verify?error=unavailable");
  if (result.data.profileComplete) redirect(next ?? "/client/dashboard");
  const verification = await getVerification<ClientVerification | null>("/me/client-verification");
  if ("error" in verification) {
    return <AuthCard title="Client verification" description="Could not load your verification status. Reload to try again." ><div /></AuthCard>;
  }
  const application = verification.data;
  if (application?.state === "SUBMITTED") {
    return (
      <AuthCard
        title="Client verification under review"
        description="Your profile and CNIC were submitted. Client services become available after approval."
      >
        <p className={styles.statusBanner}>Application for <strong>{application.legalName}</strong></p>
        <SignOut />
      </AuthCard>
    );
  }
  return (
    <AuthCard
      title="Complete your client verification"
      description="Enter your full legal name as printed on your CNIC and upload a clear copy of both sides for manual review."
    >
      {application?.reason && (
        <p role="status" className={styles.alertBanner}>
          {application.state === "REJECTED" ? "Application rejected" : "Changes requested"} · {application.reason}
        </p>
      )}
      <AuthForm action={completeProfile} label="Submit for client verification" next={next}>
        <AccountProfileFields identity={result.data} />
        <fieldset className="client-details">
          <legend>Identity documents</legend>
          <InputField label="Full CNIC number" name="cnic" inputMode="numeric" maxLength={20} placeholder="13 digits, with or without dashes" autoComplete="off" required />
          <p>Attach both sides as PDF, JPEG or PNG, up to 5 MiB each. An admin will compare them with your name and CNIC number.</p>
          <InputField label="CNIC front" name="cnicFront" type="file" accept="application/pdf,image/jpeg,image/png" required />
          <InputField label="CNIC back" name="cnicBack" type="file" accept="application/pdf,image/jpeg,image/png" required />
        </fieldset>
      </AuthForm>
    </AuthCard>
  );
}
