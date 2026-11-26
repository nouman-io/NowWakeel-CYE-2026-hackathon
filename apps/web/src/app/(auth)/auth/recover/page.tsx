import { cookies } from "next/headers";
import { RoutePage } from "@/components/route-page";
import { AuthForm } from "@/components/auth-form";
import { InputField } from "@/components/form-fields";
import { requestRecovery, updatePassword } from "@/lib/auth/actions";

export default async function Page() {
  const recovering = (await cookies()).has("wakeelnow-recovery");
  return (
    <RoutePage title={recovering ? "Set a new password" : "Recover your account"} description={
      recovering ? "Choose a new password for your account." : "Request a password reset link using your email address."
    }>
      {recovering
        ? <AuthForm action={updatePassword} label="Update password">
            <InputField name="password" label="New password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} />
          </AuthForm>
        : <AuthForm action={requestRecovery} label="Request password reset">
            <InputField name="email" label="Email" type="email" autoComplete="email" required maxLength={254} />
          </AuthForm>}
    </RoutePage>
  );
}
