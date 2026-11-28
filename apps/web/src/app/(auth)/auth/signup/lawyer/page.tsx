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
      description="Register as an advocate to create a professional profile. You’ll complete your credentials in a private application after signing in."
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
      <details className={styles.registrationGuide}>
        <summary>What happens after registration?</summary>
        <ol>
          <li>Confirm your account using your professional email address.</li>
          <li>Add your bar enrollment, practice areas and required documents.</li>
          <li>Submit your application for manual review.</li>
        </ol>
      </details>
      <div className={styles.authLinks}>
        <Link href={loginHref}>Sign in to your existing account</Link>
        <Link href="/auth/signup/client">Continue as a client</Link>
      </div>
    </AuthCard>
  );
}
