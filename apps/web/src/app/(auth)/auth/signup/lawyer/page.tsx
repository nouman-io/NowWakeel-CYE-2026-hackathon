import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { GoogleSignIn } from "@/components/google-sign-in";
import { InputField } from "@/components/form-fields";
import { PasswordField } from "@/components/interactive-auth";
import { signUpLawyer } from "@/lib/auth/actions";
import { getSignedInPortal } from "@/lib/auth/server";
import "../../../../lawyer/onboarding/dossier.css";

export default async function Page() {
  const portal = await getSignedInPortal();
  if (portal) redirect(portal.href);
  return <div className="advocate-dossier">
    <header className="dossier-header"><span>Wakeel<strong>Now</strong> · Advocate portal</span><Link href="/auth/signup/client">Continue as a client</Link></header>
    <div className="dossier-columns dossier-signup">
      <aside>
        <p className="dossier-caption">For legal professionals</p>
        <h1>Register your practice on WakeelNow</h1>
        <p>Confirm your email, complete your professional profile and submit your credentials for manual review.</p>
        <div className="dossier-card">
          <h2>Have your credentials ready</h2>
          <p>You will need your professional portrait, both sides of your CNIC, your Bar Council enrollment certificate and a current Bar Association card.</p>
        </div>
      </aside>
      <div className="dossier-card">
        <p className="dossier-caption">Advocate registration</p>
        <h1>Create your professional account</h1>
        <p>Use an email address you can access to confirm registration and receive account notices.</p>
        <GoogleSignIn next="/lawyer/onboarding" professional />
        <AuthForm action={signUpLawyer} label="Create professional account" next="/lawyer/onboarding">
          <InputField label="Professional email address" name="email" type="email" autoComplete="email" required maxLength={254} />
          <PasswordField label="Password" name="password" autoComplete="new-password" required minLength={8} maxLength={72} showStrength />
          <PasswordField label="Confirm password" name="confirmPassword" autoComplete="new-password" required minLength={8} maxLength={72} />
          <label className="dossier-declaration"><input name="professionalTerms" type="checkbox" required />
            <span>I accept the WakeelNow <Link href="/legal/terms">terms</Link> and understand that professional access requires manual approval.</span>
          </label>
        </AuthForm>
        <p><Link href="/auth/login?next=%2Flawyer%2Fonboarding">Sign in to your existing account</Link></p>
      </div>
    </div>
  </div>;
}
