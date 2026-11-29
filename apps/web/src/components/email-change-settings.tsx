import { AuthForm } from "./auth-form";
import { InputField, SelectField } from "./form-fields";
import { emailChangeAccess } from "@/lib/auth/email-change-access";
import { confirmEmailChange, requestEmailChange } from "@/lib/auth/email-change-actions";

export async function EmailChangeSettings() {
  const access = await emailChangeAccess();
  if (!access) return null;
  return <section className="panel settings-group">
    <h2>Change sign-in email</h2>
    <p>Current email: {access.email}</p>
    <AuthForm action={requestEmailChange} label="Send verification codes">
      <InputField name="email" label="New email address" type="email" autoComplete="email" maxLength={254} required />
    </AuthForm>
    {access.user.new_email && <>
      <p>Pending email: {access.user.new_email}</p>
      <AuthForm action={confirmEmailChange} label="Verify code">
        <SelectField name="inbox" label="Code received at" options={[
          { value: "current", label: "Current email address" },
          { value: "new", label: "New email address" },
        ]} required />
        <InputField name="code" label="Verification code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" maxLength={10} required />
      </AuthForm>
    </>}
  </section>;
}
