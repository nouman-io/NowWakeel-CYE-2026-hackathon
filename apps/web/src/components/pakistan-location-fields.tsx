"use client";

import { useId, useState } from "react";
import { punjabDivisions, punjabLocation } from "@/lib/pakistan-cities";
import { SelectField } from "./form-fields";

function CountryProvince({ saveProvince }: { saveProvince?: boolean }) {
  return <>
    <fieldset className="location-choice">
      <legend>Country</legend>
      <label><input type="radio" defaultChecked value="Pakistan" /> Pakistan</label>
    </fieldset>
    <fieldset className="location-choice">
      <legend>Province</legend>
      <label><input type="radio" defaultChecked name={saveProvince ? "province" : undefined} value="Punjab" /> Punjab</label>
    </fieldset>
  </>;
}

type Location = { division: string; district: string };

export function PakistanLocationFields({
  initialCity = "", initialDistrict, value, onChange, required, saveProvince, saveDivision, compactLocationClassName,
}: {
  initialCity?: string; initialDistrict?: string; value?: Location; onChange?: (location: Location) => void;
  required?: boolean; saveProvince?: boolean; saveDivision?: boolean; compactLocationClassName?: string;
}) {
  const initialLocation = punjabLocation(initialCity);
  const savedDistrict = initialDistrict ? punjabLocation(initialDistrict) : initialLocation;
  const [local, setLocal] = useState<Location>({
    division: initialLocation?.division ?? initialCity,
    district: savedDistrict?.division === initialLocation?.division ? savedDistrict?.district ?? "" : "",
  });
  const { division, district } = value ?? local;
  const districts = Object.hasOwn(punjabDivisions, division) ? punjabDivisions[division] : [];
  const legacy = initialCity && !initialLocation;
  const update = (location: Location) => {
    setLocal(location);
    onChange?.(location);
  };
  return <>
    {compactLocationClassName && !saveProvince
      ? <p className={compactLocationClassName}>Region <strong>Punjab, Pakistan</strong></p>
      : <CountryProvince saveProvince={saveProvince && districts.length > 0} />}
    <SelectField label="City / Division" required={required} value={division}
      options={[
        ...(legacy ? [{ label: `${initialCity} (existing)`, value: initialCity }] : []),
        ...Object.keys(punjabDivisions).map((name) => ({ label: `${name} Division`, value: name })),
      ]}
      onChange={(event) => update({ division: event.target.value, district: "" })} />
    <SelectField name="district" label="District" disabled={!districts.length} required={districts.length > 0}
      value={district} options={districts.map((name) => ({ label: name, value: name }))}
      onChange={(event) => update({ division, district: event.target.value })} />
    <input type="hidden" name="city" value={saveDivision ? division : district || division} />
  </>;
}

export function PakistanCoverageFields({ initialCities = [], compactLocationClassName }: {
  initialCities?: string[]; compactLocationClassName?: string;
}) {
  const id = useId();
  const districts = Object.values(punjabDivisions).flat();
  const legacy = initialCities.filter((city) => !districts.includes(city));
  const [selected, setSelected] = useState(initialCities);
  return <>
    {compactLocationClassName ? <p className={compactLocationClassName}>Coverage region <strong>Punjab, Pakistan</strong></p> : <CountryProvince />}
    <div className="field">
      <label htmlFor={id}>Coverage districts</label>
      <select id={id} multiple required value={selected} onChange={(event) => {
        setSelected(Array.from(event.target.selectedOptions, (option) => option.value));
      }}>
        {Object.entries(punjabDivisions).map(([division, names]) => (
          <optgroup key={division} label={`${division} Division`}>
            {names.map((name) => <option key={name} value={name}>{name}</option>)}
          </optgroup>
        ))}
        {legacy.length > 0 && <optgroup label="Existing coverage">
          {legacy.map((name) => <option key={name} value={name}>{name}</option>)}
        </optgroup>}
      </select>
    </div>
    <input type="hidden" name="coverage" value={selected.join(", ")} />
  </>;
}
