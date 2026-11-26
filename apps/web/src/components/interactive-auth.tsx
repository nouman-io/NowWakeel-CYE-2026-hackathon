"use client";

import { useId, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { AuthIcon } from "./auth-icon";
import styles from "./auth.module.css";

export function AuthEmailField({ label = "Email address" }: { label?: string }) {
  const id = useId();
  return (
    <div className={styles.credentialField}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.inputWrap}>
        <AuthIcon name="mail" />
        <input id={id} name="email" type="email" autoComplete="email" placeholder="you@example.com" required maxLength={254} />
      </div>
    </div>
  );
}

function scorePassword(value: string): { score: number; label: string } {
  if (!value) return { score: 0, label: "Use 8+ characters with letters and numbers" };
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/[0-9]/.test(value) || /[^A-Za-z0-9]/.test(value)) score += 1;
  const labels = [
    "Too short (minimum 8 characters)",
    "Weak — add uppercase or numbers",
    "Fair — add a symbol or extra length",
    "Good password",
    "Strong password",
  ] as const;
  return { score, label: labels[score] };
}

export function PasswordField({
  label,
  showStrength = false,
  labelAction,
  ...props
}: Omit<ComponentPropsWithoutRef<"input">, "type"> & {
  label: string;
  showStrength?: boolean;
  labelAction?: ReactNode;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const [value, setValue] = useState("");
  const strength = scorePassword(value);

  return (
    <div className={styles.credentialField}>
      <div className={styles.fieldLabel}>
        <label htmlFor={id}>{label}</label>
        {labelAction}
      </div>
      <div className={`${styles.inputWrap} ${styles.passwordWrap}`}>
        <AuthIcon name="lock" />
        <input
          {...props}
          id={id}
          type={visible ? "text" : "password"}
          onChange={(e) => {
            setValue(e.target.value);
            props.onChange?.(e);
          }}
        />
        <button
          type="button"
          className={styles.passwordToggle}
          data-no-loading
          onClick={() => setVisible((prev) => !prev)}
          aria-pressed={visible}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      {showStrength && (
        <div className={styles.strengthBox} aria-live="polite">
          <div className={styles.strengthBars} data-score={strength.score}>
            <span />
            <span />
            <span />
            <span />
          </div>
          <span className={styles.strengthLabel}>{strength.label}</span>
        </div>
      )}
    </div>
  );
}

export function AuthDivider({ label = "or continue with email" }: { label?: string }) {
  return <div className={styles.divider} role="separator">{label}</div>;
}
