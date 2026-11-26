import { SelectField, TextField } from "@/components/form-fields";
import { LocalForm } from "@/components/local-form";
import { PakistanLocationFields } from "@/components/pakistan-location-fields";
import type { UrgentCategory, UrgentMode } from "./types";

const categories: readonly { value: UrgentCategory; label: string }[] = [
  { value: "police-arrest", label: "Police & Arrest" },
  { value: "property-eviction", label: "Property & Eviction" },
  { value: "family-safety-protection", label: "Family Safety & Protection" },
  { value: "court-deadlines", label: "Court & Deadlines" },
  { value: "accident-liability", label: "Accident & Liability" },
  { value: "business-regulatory", label: "Business & Regulatory" },
  { value: "cybercrime-digital-threats", label: "Cybercrime & Digital Threats" },
  { value: "other-urgent", label: "Other Urgent Matters" },
];

const modes: readonly { value: UrgentMode; label: string }[] = [
  { value: "phone", label: "Phone" },
  { value: "video", label: "Video" },
  { value: "on-site", label: "On site" },
];

export function UrgentCategoryForm() {
  return <LocalForm label="Urgent intake form"><SelectField label="Urgent category" options={categories} required /></LocalForm>;
}

export function UrgentDetailsForm() {
  return (
    <LocalForm label="Urgent situation">
      <TextField label="Sample situation" required maxLength={500} />
      <SelectField label="Assistance mode" options={modes} required />
    </LocalForm>
  );
}

export function UrgentLocationForm() {
  return <LocalForm label="Service area"><PakistanLocationFields required /></LocalForm>;
}
