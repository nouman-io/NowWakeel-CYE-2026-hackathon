import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { AuthCard } from "@/components/auth-shell";
import { InputField } from "@/components/form-fields";
import { resendVerification } from "@/lib/auth/actions";
import { returnPath } from "@/lib/auth/return-path";
import styles from "@/components/auth.module.css";

const messages = {
  invalid: "This verification link is invalid or expired. You can request another email.",
  unavailable: "Account access is temporarily unavailable. Try again later.",
  restricted: "This account cannot access the portal. Contact support if you need help.",
  role: "Your account does not have access to that portal.",
};

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string; sent?: string; next?: string }> }) {
  const params = await searchParams;
  const next = returnPath(params.next);
  const message = Object.hasOwn(messages, params.error ?? "") ? messages[params.error as keyof typeof messages] : undefined;
  const loginHref = next ? `/auth/login?${new URLSearchParams({ next })}` : "/auth/login";

  return (
    <AuthCard title="Verify your email" description="Open the confirmation link in your inbox, then complete your profile.">
      {message && <p role="alert" className={styles.alertBanner}>{message}</p>}
      {params.sent === "1" && <p role="status" className={styles.statusBanner}>If confirmation is required, check your inbox for an email.</p>}
      <AuthForm action={resendVerification} label="Resend verification email" next={next}>
        <InputField name="email" label="Email" type="email" autoComplete="email" maxLength={254} required />
      </AuthForm>
      <div className={styles.authLinks}>
        <Link href={loginHref}>Return to sign in</Link>
        <Link href="/auth/recover">Recover password</Link>
      </div>
    </AuthCard>
  );
}
