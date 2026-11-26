import Link from "next/link";
import type { ReactNode } from "react";
import { InputField, SelectField, TextField } from "./form-fields";
import { AuthEmailField, PasswordField } from "./interactive-auth";
import type { Identity } from "@/lib/auth/identity";
import { PakistanLocationFields } from "./pakistan-location-fields";

export function Credentials({ signup = false, passwordAction }: { signup?: boolean; passwordAction?: ReactNode }) {
  return (
    <>
      <AuthEmailField />
      <PasswordField
        label="Password"
        name="password"
        placeholder={signup ? "Create a password" : "Enter your password"}
        labelAction={passwordAction}
        autoComplete={signup ? "new-password" : "current-password"}
        required
        minLength={signup ? 8 : undefined}
        maxLength={72}
        showStrength={signup}
      />
    </>
  );
}

export function AccountProfileFields({ identity, editing = false }: { identity: Identity; editing?: boolean }) {
  return (
    <>
      {editing && <input type="hidden" name="editing" value="1" />}
      <InputField label="Full legal name" name="displayName" readOnly={editing && identity.profileComplete} autoComplete="name" defaultValue={identity.displayName ?? ""} required maxLength={100} />
      <PakistanLocationFields initialCity={identity.city ?? ""} initialDistrict={identity.district ?? undefined} required saveProvince saveDivision />
      <SelectField label="Preferred language" name="language" defaultValue={identity.language ?? ""} required options={[
        { value: "en", label: "English" }, { value: "ur", label: "Urdu" },
      ]} />
      <fieldset className="client-details">
        <legend>Contact details (optional)</legend>
        <InputField label="Mobile number" name="mobileNumber" type="tel" autoComplete="tel"
          defaultValue={identity.mobileNumber ?? ""} placeholder="+923001234567" maxLength={16}
          pattern="[+][1-9][0-9]{7,14}" title="Include the country code, for example +923001234567" />
        <TextField label="Street address" name="streetAddress" autoComplete="street-address"
          defaultValue={identity.streetAddress ?? ""} maxLength={220} />
        <InputField label="Postal code" name="postalCode" inputMode="numeric" autoComplete="postal-code"
          defaultValue={identity.postalCode ?? ""} maxLength={5} pattern="[0-9]{5}" />

      </fieldset>
      {!identity.profileComplete && (
        <p><label>
          <input type="checkbox" name="terms" value="accepted" required /> I accept the <Link href="/legal/terms">development terms</Link>.
        </label></p>
      )}
    </>
  );
}
