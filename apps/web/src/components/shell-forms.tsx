import { InputField, SelectField, TextField } from "./form-fields";
import { LocalForm } from "./local-form";
import { PakistanLocationFields } from "./pakistan-location-fields";

export function EmailForm() {
  return <LocalForm label="Email field"><InputField label="Sample email" type="email" required /></LocalForm>;
}

export function ProfileForm() {
  return (
    <LocalForm label="Profile fields">
      <InputField label="Display name" required maxLength={80} />
      <PakistanLocationFields />
    </LocalForm>
  );
}

export function PreferencesForm() {
  return (
    <LocalForm label="Preferences">
      <SelectField label="Preferred language" required options={[
        { value: "en", label: "English" },
        { value: "ur", label: "Urdu" },
      ]} />
    </LocalForm>
  );
}

export function EnquiryForm() {
  return (
    <LocalForm label="Enquiry fields">
      <InputField label="Subject" required maxLength={80} />
      <TextField label="Sample message" required maxLength={500} />
    </LocalForm>
  );
}

export function LawyerProfileForm() {
  return (
    <LocalForm label="Professional profile">
      <InputField label="Professional display name" required maxLength={80} />
      <InputField label="Jurisdiction" required maxLength={80} />
    </LocalForm>
  );
}
