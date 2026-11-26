import Link from "next/link";
import { cookies } from "next/headers";
import { AuthForm } from "@/components/auth-form";
import { AuthCard } from "@/components/auth-shell";
import { InputField } from "@/components/form-fields";
import { PasswordField } from "@/components/interactive-auth";
import { requestRecovery, updatePassword } from "@/lib/auth/actions";
import styles from "@/components/auth.module.css";

export default async function Page() {
  const recovering = (await cookies()).has("wakeelnow-recovery");
  return (
    <AuthCard
      title={recovering ? "Set a new password" : "Recover your account"}
      description={
        recovering ? "Choose a new password for your account." : "Request a password reset link using your email address."
      }
    >
      {recovering ? (
        <AuthForm action={updatePassword} label="Update password">
          <PasswordField name="password" label="New password" autoComplete="new-password" required minLength={8} maxLength={72} showStrength />
        </AuthForm>
      ) : (
        <AuthForm action={requestRecovery} label="Request password reset">
          <InputField name="email" label="Email" type="email" autoComplete="email" required maxLength={254} />
        </AuthForm>
      )}
      <div className={styles.authLinks}>
        <Link href="/auth/login">Return to sign in</Link>
        <Link href="/auth/verify">Resend verification email</Link>
      </div>
    </AuthCard>
  );
}
