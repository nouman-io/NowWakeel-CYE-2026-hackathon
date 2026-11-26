import { RoutePage } from "@/components/route-page";
import { AuthForm } from "@/components/auth-form";
import { GoogleSignIn } from "@/components/google-sign-in";
import { Credentials } from "@/components/account-fields";
import { signUp } from "@/lib/auth/actions";
import { returnPath } from "@/lib/auth/return-path";

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = returnPath((await searchParams).next);
  return (
    <RoutePage title="Client registration" description="Create your account and confirm your email. Then submit your full legal name, CNIC number and both sides of your CNIC for admin review.">
      <GoogleSignIn next={next} />
      <AuthForm action={signUp} label="Create client account" next={next}><Credentials signup /></AuthForm>
    </RoutePage>
  );
}
