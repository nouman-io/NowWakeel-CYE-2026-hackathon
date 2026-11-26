import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthCard } from "@/components/auth-shell";
import { GoogleSignIn } from "@/components/google-sign-in";
import { Credentials } from "@/components/account-fields";
import { AuthDivider } from "@/components/interactive-auth";
import { signIn } from "@/lib/auth/actions";
import { returnPath } from "@/lib/auth/return-path";
import { getSignedInPortal } from "@/lib/auth/server";
import styles from "@/components/auth.module.css";

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; reset?: string }> }) {
  const params = await searchParams;
  const next = returnPath(params.next);
  const portal = await getSignedInPortal();
  if (portal) redirect(next ?? portal.href);
  const query = next ? `?${new URLSearchParams({ next })}` : "";
  return (
    <AuthCard title="Sign in" description="Sign in with your verified email address or Google account.">
      {params.reset === "1" && <p role="status" className={styles.statusBanner}>Password updated. Sign in with your new password.</p>}
      <GoogleSignIn next={next} />
      <AuthDivider />
      <AuthForm action={signIn} label="Sign in" next={next}><Credentials /></AuthForm>
      <div className={styles.authLinks}>
        <Link href={`/auth/signup${query}`}>Create an account</Link>
        <Link href={`/auth/verify${query}`}>Resend verification</Link>
        <Link href="/auth/recover">Forgot password?</Link>
      </div>
    </AuthCard>
  );
}
