import { AuthForm } from "@/components/auth-form";
import { InputField, SelectField, TextField } from "@/components/form-fields";
import { PakistanCoverageFields } from "@/components/pakistan-location-fields";
import { saveBrief, saveService, saveWindow, startIntake } from "@/lib/catalog/actions";
import { modes, type Area, type Intake, type Offering, type Window } from "@/lib/catalog/api";

function Reference({ item }: { item: { id: string; version: number } }) {
  return <><input type="hidden" name="id" value={item.id} /><input type="hidden" name="version" value={item.version} /></>;
}

const areaChoices = (areas: Area[]) => areas.map(({ slug, name }) => ({ value: slug, label: name }));

export function IntakeForm({ areas, area, intake }: { areas: Area[]; area?: string; intake?: Intake }) {
  return <AuthForm action={intake ? saveBrief : startIntake} label={intake ? "Save brief" : "Start manual intake"}>
    {intake && <Reference item={intake} />}
    <SelectField name="areaSlug" label="Practice area" defaultValue={intake?.areaSlug ?? area ?? ""} options={areaChoices(areas)} required />
    {intake && <>
      <TextField name="summary" label="Brief summary" defaultValue={intake.summary} maxLength={1000} required />
      <p><label><input type="checkbox" name="confirm" value="yes" defaultChecked={intake.confirmed} /> Confirm this brief and search for lawyers</label></p>
    </>}
  </AuthForm>;
}

export function OfferingForm({ areas, item }: { areas: Area[]; item?: Offering }) {
  return <AuthForm action={saveService} label={item ? "Save service changes" : "Add service"}>
    {item && <Reference item={item} />}
    <InputField name="name" label="Service name" defaultValue={item?.name} maxLength={120} required />
    <SelectField name="areaSlug" label="Practice area" defaultValue={item?.areaSlug ?? ""} options={areaChoices(areas)} required />
    <TextField name="scope" label="Service scope" defaultValue={item?.scope} maxLength={1000} required />
    <PakistanCoverageFields initialCities={item?.coverage} compactLocationClassName="lawyer-service-region" />
    <fieldset><legend>Service modes</legend>{modes.map((mode) => (
      <p key={mode.value}><label><input type="checkbox" name="modes" value={mode.value}
        defaultChecked={item?.modes.includes(mode.value)} /> {mode.label}</label></p>
    ))}</fieldset>
    <InputField name="duration" label="Duration in minutes" type="number" min={15} max={240} defaultValue={item?.durationMinutes ?? 30} required />
    <InputField name="fee" label="Fee in PKR" type="number" min={0} max={1000000} step="0.01" defaultValue={item ? (item.amountMinor / 100).toFixed(2) : undefined} required />
    <p><label><input type="checkbox" name="published" value="yes" defaultChecked={item?.published} /> Publish service and fee</label></p>
  </AuthForm>;
}

function pakistanInput(timestamp: string | undefined) {
  if (!timestamp) return undefined;
  return new Date(Date.parse(timestamp) + 5 * 60 * 60 * 1000).toISOString().slice(0,16);
}

export function WindowForm({ item }: { item?: Window }) {
  return <AuthForm action={saveWindow} label={item ? "Save availability changes" : "Add planned availability"}>
    {item && <Reference item={item} />}
    <SelectField name="mode" label="Availability mode" defaultValue={item?.mode ?? ""} options={modes} required />
    <InputField name="start" label="Start (Pakistan time)" type="datetime-local" defaultValue={pakistanInput(item?.startsAt)} required />
    <InputField name="end" label="End (Pakistan time)" type="datetime-local" defaultValue={pakistanInput(item?.endsAt)} required />
    {item && <p><label><input type="checkbox" name="active" value="yes" defaultChecked={item.active} /> Active window</label></p>}
  </AuthForm>;
}
