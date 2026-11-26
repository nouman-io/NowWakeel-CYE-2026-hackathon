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
    <AuthCard title="Welcome back." description="Sign in to continue to your legal workspace." signupHref={`/auth/signup${query}`}>
      {params.reset === "1" && <p role="status" className={styles.statusBanner}>Password updated. Sign in with your new password.</p>}
      <GoogleSignIn next={next} />
      <AuthDivider />
      <AuthForm action={signIn} label="Sign in" next={next}>
        <Credentials passwordAction={<Link href="/auth/recover">Forgot password?</Link>} />
      </AuthForm>
      <p className={styles.secondary}>Don&apos;t have an account? <Link href={`/auth/signup${query}`}>Get started</Link></p>
      <p className={styles.verify}>Didn&apos;t receive your email? <Link href={`/auth/verify${query}`}>Resend verification</Link></p>
    </AuthCard>
  );
}
