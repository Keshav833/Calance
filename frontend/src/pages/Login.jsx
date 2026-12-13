import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { normalizeApiError } from "../api/errors";
import { Button, Input, PasswordInput } from "../components/ui";

const labelClass = "font-label text-label-lg text-on-surface";
const errorText = "font-body text-body-sm text-on-error-surface";

const BrandMark = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
    <rect x="2" y="2" width="20" height="20" rx="6" fill="var(--color-surface-container)" stroke="var(--color-outline-variant)" strokeWidth="1.5" />
    <path d="M8 14.5C8 11.4624 10.4624 9 13.5 9H16.5" stroke="var(--color-primary)" strokeWidth="2" strokeLinecap="round" />
    <circle cx="8" cy="15" r="1.5" fill="var(--color-on-surface)" />
  </svg>
);

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const validate = () => {
    const errors = {};
    if (!form.username.trim()) errors.username = ["Username is required."];
    if (!form.password) errors.password = ["Password is required."];
    return errors;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setSubmitting(true);
    try {
      await login(form.username.trim(), form.password);
      navigate("/");
    } catch (err) {
      const { message, fieldErrors: serverErrors } = normalizeApiError(err);
      setFieldErrors(serverErrors);
      setFormError(Object.keys(serverErrors).length ? "" : message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-bg relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-surface px-gutter-lg py-section">
      <main className="relative z-10 flex w-full max-w-md flex-col gap-gutter-2xl">
        <Link to="/" className="inline-flex items-center gap-gutter-sm self-center rounded text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <BrandMark />
          <span className="font-headline text-headline-md tracking-tight text-on-surface">Cadence</span>
        </Link>

        <section className="neu-lg flex flex-col gap-gutter-xl rounded-lg border border-outline-variant bg-surface p-section dark:bg-surface-container">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-on-surface">Welcome back</h1>
            <p className="font-body text-body-md text-on-surface-variant">Sign in to manage your tickets and bookings.</p>
          </div>

          {formError && (
            <div role="alert" className="flex items-center gap-gutter-sm rounded border border-on-error-surface bg-error-surface px-gutter-md py-gutter-sm text-on-error-surface">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
                <path d="M12 8v5M12 16h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <span className="font-body text-body-sm">{formError}</span>
            </div>
          )}

          <form onSubmit={onSubmit} className="flex flex-col gap-gutter-lg" noValidate>
            <div className="flex flex-col gap-gutter-sm">
              <label htmlFor="username" className={labelClass}>Username</label>
              <Input id="username" name="username" autoComplete="username" value={form.username} onChange={set("username")} placeholder="Enter your username" />
              {fieldErrors.username && <p className={errorText}>{fieldErrors.username[0]}</p>}
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <label htmlFor="password" className={labelClass}>Password</label>
              <PasswordInput id="password" name="password" autoComplete="current-password" value={form.password} onChange={set("password")} placeholder="Enter your password" />
              {fieldErrors.password && <p className={errorText}>{fieldErrors.password[0]}</p>}
            </div>

            <Button type="submit" disabled={submitting} className="neu-btn w-full">
              {submitting ? "Logging in…" : "Log in"}
            </Button>
          </form>

          <p className="text-center font-body text-body-sm text-on-surface-variant">
            Don&apos;t have an account?{" "}
            <Link to="/register" className="font-label text-label-md text-primary transition-colors hover:text-primary-hover">
              Create one
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
