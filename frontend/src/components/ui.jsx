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

export function Input({ className = "", ...props }) {
  return (
    <input
      className={`mt-1 block w-full rounded-md border border-outline bg-surface-container px-3 py-2 text-sm text-on-surface shadow-sm placeholder:text-on-surface-variant focus:border-primary ${focus} ${className}`}
      {...props}
    />
  );
}

export function PasswordInput({ className = "", ...props }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input type={show ? "text" : "password"} className={`pr-14 ${className}`} {...props} />
      <button
        type="button"
        aria-pressed={show}
        aria-label={show ? "Hide" : "Reveal"}
        onClick={() => setShow((s) => !s)}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-2 py-1 font-label text-label-sm text-on-surface-variant hover:text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {show ? "Hide" : "Reveal"}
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
