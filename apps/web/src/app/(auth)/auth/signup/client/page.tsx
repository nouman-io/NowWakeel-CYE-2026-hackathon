import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthCard } from "@/components/auth-shell";
import { GoogleSignIn } from "@/components/google-sign-in";
import { Credentials } from "@/components/account-fields";
import { AuthDivider } from "@/components/interactive-auth";
import { signUp } from "@/lib/auth/actions";
import { returnPath } from "@/lib/auth/return-path";
import { getSignedInPortal } from "@/lib/auth/server";
import styles from "@/components/auth.module.css";

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = returnPath((await searchParams).next);
  const portal = await getSignedInPortal();
  if (portal) redirect(next ?? portal.href);
  const query = next ? `?${new URLSearchParams({ next })}` : "";
  return (
    <AuthCard
      title="Client registration"
      label="Registration"
      loginHref={`/auth/login${query}`}
      description="Create your account and confirm your email. Then submit your full legal name, CNIC number and both sides of your CNIC for admin review."
    >
      <GoogleSignIn next={next} />
      <AuthDivider />
      <AuthForm action={signUp} label="Create client account" next={next}><Credentials signup /></AuthForm>
      <div className={styles.authLinks}>
        <Link href={`/auth/login${query}`}>Already have an account? Sign in</Link>
        <Link href="/auth/signup/lawyer">Register as an advocate instead</Link>
      </div>
    </AuthCard>
  );
}
