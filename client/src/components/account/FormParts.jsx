import { cloneElement, useId, useState } from "react";
import { CircleAlert, Eye, EyeOff } from "lucide-react";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function nameErrors(values) {
  const errors = {};
  const first = values.firstname.trim();
  const last = values.lastname.trim();

  if (first.length < 2 || first.length > 40) errors.firstname = "Use 2 to 40 characters.";
  if (!last.length || last.length > 40) errors.lastname = "Use 1 to 40 characters.";
  return errors;
}

export function emailError(value) {
  return EMAIL.test(value.trim()) ? "" : "Enter a valid email address.";
}

export function passwordError(value) {
  return value.length >= 6 && value.length <= 72 ? "" : "Use 6 to 72 characters.";
}

export function Field({ label, hint, error, children, wide = false }) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  return (
    <div className={wide ? "account-field account-wide" : "account-field"}>
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, {
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": [error && errorId, hint && hintId].filter(Boolean).join(" ") || undefined,
      })}
      {hint && <small id={hintId}>{hint}</small>}
      {error && <small className="account-error" id={errorId}>{error}</small>}
    </div>
  );
}

export function PasswordInput(props) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="account-password">
      <input {...props} type={visible ? "text" : "password"} />
      <button
        className="account-icon"
        type="button"
        aria-label={visible ? "Hide password" : "Show password"}
        onClick={() => setVisible(!visible)}
      >
        <Icon size={17} aria-hidden="true" />
      </button>
    </div>
  );
}

export function FormError({ children }) {
  if (!children) return null;
  return <p className="account-form-error" role="alert"><CircleAlert size={17} aria-hidden="true" />{children}</p>;
}
