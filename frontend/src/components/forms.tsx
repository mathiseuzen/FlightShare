import { useEffect, useRef, type HTMLAttributes, type ReactNode } from "react";
import { Icon } from "./ui";

// Form rules: every field has a visible label, errors sit next to the field in text with an icon,
// and an error summary at the top takes the keyboard focus (mockups.md, Accessibility rules).

interface FieldShellProps {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string | null;
  children: (aria: { "aria-invalid": boolean; "aria-describedby"?: string }) => ReactNode;
}

export function FieldShell({ id, label, hint, error, children }: FieldShellProps) {
  const describedBy = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className={`field${error ? " has-error" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {children({ "aria-invalid": Boolean(error), "aria-describedby": describedBy })}
      {hint && (
        <p className="hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="field-error" id={`${id}-error`}>
          <Icon name="alert" size={16} /> <span>{error}</span>
        </p>
      )}
    </div>
  );
}

interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "email" | "password" | "number" | "date" | "time" | "search";
  error?: string | null;
  hint?: ReactNode;
  autoComplete?: string;
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
  min?: string | number;
  max?: string | number;
  step?: string | number;
  maxLength?: number;
  disabled?: boolean;
  /** Text after the input, for example a unit ("EUR", "L/h"). */
  suffix?: string;
  placeholder?: string;
}

export function TextField({ id, label, value, onChange, type = "text", error, hint, suffix, ...rest }: TextFieldProps) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      {(aria) => (
        <div className={suffix ? "input-with-suffix" : undefined}>
          <input id={id} name={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} {...aria} {...rest} />
          {suffix && <span className="suffix">{suffix}</span>}
        </div>
      )}
    </FieldShell>
  );
}

interface SelectFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  error?: string | null;
  hint?: ReactNode;
  disabled?: boolean;
  placeholder?: string;
}

export function SelectField({ id, label, value, onChange, options, error, hint, disabled, placeholder }: SelectFieldProps) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      {(aria) => (
        <select id={id} name={id} value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} {...aria}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </FieldShell>
  );
}

export interface FormIssue {
  /** Id of the field the message is about. */
  id: string;
  message: string;
}

/** Lists the problems at the top of a form. Focus moves here each time `signal` changes. */
export function ErrorSummary({ issues, signal }: { issues: FormIssue[]; signal: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (signal > 0 && issues.length > 0) ref.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signal]);

  if (issues.length === 0) return null;
  return (
    <div className="error-summary" role="alert" tabIndex={-1} ref={ref}>
      <p>
        <Icon name="alert" /> <strong>{issues.length === 1 ? "There is 1 problem" : `There are ${issues.length} problems`}</strong>
      </p>
      <ul>
        {issues.map((i) => (
          <li key={i.id + i.message}>
            <a
              href={`#${i.id}`}
              onClick={(e) => {
                const el = document.getElementById(i.id);
                if (el) {
                  e.preventDefault();
                  el.focus();
                }
              }}
            >
              {i.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
