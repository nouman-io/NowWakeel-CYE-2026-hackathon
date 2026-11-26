import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { GoogleSignIn } from "@/components/google-sign-in";
import { Credentials } from "@/components/account-fields";
import { RoutePage } from "@/components/route-page";
import { signIn } from "@/lib/auth/actions";
import { returnPath } from "@/lib/auth/return-path";

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; reset?: string }> }) {
  const params = await searchParams;
  const next = returnPath(params.next);
  const query = next ? `?${new URLSearchParams({ next })}` : "";
  return (
    <RoutePage title="Sign in" description="Sign in with your verified email address.">
      {params.reset === "1" && <p role="status">Password updated. Sign in with your new password.</p>}
      <GoogleSignIn next={next} />
      <AuthForm action={signIn} label="Sign in" next={next}><Credentials /></AuthForm>
      <p><Link href={`/auth/signup${query}`}>Create an account</Link></p>
      <p><Link href={`/auth/verify${query}`}>Resend verification email</Link></p>
      <p><Link href="/auth/recover">Forgot your password?</Link></p>
    </RoutePage>
  );
}
