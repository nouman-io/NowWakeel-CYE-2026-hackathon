import { InputField, SelectField, TextField } from "@/components/form-fields";
import { LocalForm } from "@/components/local-form";
import type { PlannedMode } from "./types";

const modes: readonly { value: PlannedMode; label: string }[] = [
  { value: "remote", label: "Remote" },
  { value: "in-person", label: "In person" },
];

export function PlannedIntakeForm() {
  return (
    <LocalForm label="Planned intake">
      <InputField label="Practice area" required maxLength={80} />
      <TextField label="Sample brief" required maxLength={500} />
    </LocalForm>
  );
}

export function AppointmentForm() {
  return (
    <LocalForm label="Appointment preferences">
      <InputField label="Preferred date" type="date" required />
      <SelectField label="Preferred mode" options={modes} required />
    </LocalForm>
  );
}
