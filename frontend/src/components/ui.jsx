import { useState } from "react";

const focus =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

export function Button({ variant = "primary", className = "", ...props }) {
  const styles = {
    primary: "bg-primary text-on-primary hover:bg-primary-hover",
    secondary: "bg-surface-elevated text-on-surface hover:bg-outline-variant",
    danger: "bg-error-surface text-on-error-surface hover:opacity-90",
    ghost: "text-on-surface-variant hover:bg-surface-elevated",
  }[variant];
  return (
    <button
      className={`inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${styles} ${focus} ${className}`}
      {...props}
    />
  );
}

const inputBase =
  "block w-full rounded border border-transparent bg-surface px-4 py-2 font-body text-body-md text-on-surface placeholder:text-on-surface-variant neu-inset transition-colors focus:border-primary focus:outline-none";

export function Input({ className = "", ...props }) {
  return <input className={`${inputBase} ${className}`} {...props} />;
}

const EyeIcon = ({ off }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
    {off && <path d="M4 4l16 16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
  </svg>
);

export function PasswordInput({ className = "", ...props }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input type={show ? "text" : "password"} className={`pr-12 ${className}`} {...props} />
      <button
        type="button"
        aria-pressed={show}
        aria-label={show ? "Hide" : "Reveal"}
        onClick={() => setShow((s) => !s)}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-on-surface-variant transition-colors hover:text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <EyeIcon off={show} />
      </button>
    </div>
  );
}

export function Card({ className = "", ...props }) {
  return (
    <div
      className={`rounded-lg border border-outline-variant bg-surface-container shadow-sm ${className}`}
      {...props}
    />
  );
}

export function Badge({ className = "", ...props }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${className}`}
      {...props}
    />
  );
}
