import { useId, type ComponentPropsWithoutRef } from "react";

export function Button(props: ComponentPropsWithoutRef<"button">) {
  return <button type="button" {...props} />;
}

export function InputField({ label, ...props }: ComponentPropsWithoutRef<"input"> & { label: string }) {
  const id = useId();
  return <div className="field"><label htmlFor={id}>{label}</label><input {...props} id={id} /></div>;
}

export function TextField({ label, ...props }: ComponentPropsWithoutRef<"textarea"> & { label: string }) {
  const id = useId();
  return <div className="field"><label htmlFor={id}>{label}</label><textarea rows={3} {...props} id={id} /></div>;
}

export function SelectField({ label, options, ...props }: ComponentPropsWithoutRef<"select"> & {
  label: string;
  options: readonly { value: string; label: string }[];
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select defaultValue={props.value === undefined ? "" : undefined} {...props} id={id}>
        <option value="">Select an option</option>
        {options.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
      </select>
    </div>
  );
}
