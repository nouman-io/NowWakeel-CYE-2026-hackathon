import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthCard } from "@/components/auth-shell";
import { GoogleSignIn, ProfessionalTerms } from "@/components/google-sign-in";
import { AuthDivider, AuthEmailField, PasswordField } from "@/components/interactive-auth";
import { signUpLawyer } from "@/lib/auth/actions";
import { getSignedInPortal } from "@/lib/auth/server";
import styles from "@/components/auth.module.css";

const next = "/lawyer/onboarding";
const loginHref = "/auth/login?next=%2Flawyer%2Fonboarding";

export default async function Page() {
  const portal = await getSignedInPortal();
  if (portal) redirect(portal.href);

  return (
    <AuthCard
      title="Create your professional account"
      description="Confirm your email, then submit your professional portrait, both sides of your CNIC, Bar Council enrollment certificate, and current Bar Association card for manual review."
      label="Advocate registration"
      loginHref={loginHref}
    >
      <GoogleSignIn next={next} professional />
      <AuthDivider />
      <AuthForm action={signUpLawyer} label="Create professional account" next={next}>
        <AuthEmailField label="Professional email address" />
        <PasswordField label="Password" name="password" autoComplete="new-password" required minLength={8} maxLength={72} showStrength />
        <PasswordField label="Confirm password" name="confirmPassword" autoComplete="new-password" required minLength={8} maxLength={72} />
        <ProfessionalTerms />
      </AuthForm>
      <div className={styles.authLinks}>
        <Link href={loginHref}>Sign in to your existing account</Link>
        <Link href="/auth/signup/client">Continue as a client</Link>
      </div>
    </AuthCard>
  );
}
