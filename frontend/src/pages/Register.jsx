import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { normalizeApiError } from "../api/errors";
import { Button, Input, PasswordInput } from "../components/ui";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const labelClass = "font-label text-label-lg text-on-surface";
const errorText = "font-label text-label-md text-on-error-surface";

const BrandMark = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
    <rect x="2" y="2" width="20" height="20" rx="6" fill="var(--color-surface-container)" stroke="var(--color-outline-variant)" strokeWidth="1.5" />
    <path d="M8 14.5C8 11.4624 10.4624 9 13.5 9H16.5" stroke="var(--color-primary)" strokeWidth="2" strokeLinecap="round" />
    <circle cx="8" cy="15" r="1.5" fill="var(--color-on-surface)" />
  </svg>
);

function Field({ name, label, type = "text", autoComplete, placeholder, value, onChange, error }) {
  return (
    <div className="flex flex-col gap-gutter-sm">
      <label htmlFor={name} className={labelClass}>{label}</label>
      {type === "password" ? (
        <PasswordInput
          id={name}
          name={name}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
        />
      ) : (
        <Input
          id={name}
          name={name}
          type={type}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
        />
      )}
      {error ? (
        <p className="flex items-center gap-1.5 font-label text-label-md text-on-error-surface">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
            <path d="M12 8v5M12 16h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          {error}
        </p>
      ) : name === "password" ? (
        <span className="font-body text-body-sm text-on-surface-variant">At least 8 characters.</span>
      ) : null}
    </div>
  );
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", password: "", confirmPassword: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const validate = () => {
    const errors = {};
    if (!form.username.trim()) errors.username = ["Username is required."];
    if (!form.email.trim()) errors.email = ["Email is required."];
    else if (!EMAIL_RE.test(form.email.trim())) errors.email = ["Enter a valid email address."];
    if (!form.password) errors.password = ["Password is required."];
    else if (form.password.length < 8) errors.password = ["Password must be at least 8 characters."];
    if (form.password !== form.confirmPassword) errors.confirmPassword = ["Passwords do not match."];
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
      await register({ username: form.username.trim(), email: form.email.trim(), password: form.password });
      navigate("/login");
    } catch (err) {
      const { message, fieldErrors: serverErrors } = normalizeApiError(err);
      setFieldErrors(serverErrors);
      setFormError(Object.keys(serverErrors).length ? "" : message);
    } finally {
      setSubmitting(false);
    }
  };

  const fieldProps = (name, label, type = "text", autoComplete, placeholder) => ({
    name, label, type, autoComplete, placeholder,
    value: form[name],
    onChange: set(name),
    error: fieldErrors[name]?.[0],
  });

  return (
    <div className="auth-bg relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-surface px-gutter-lg py-section">
      <main className="relative z-10 flex w-full max-w-md flex-col gap-gutter-2xl">
        <Link to="/" className="inline-flex items-center gap-gutter-sm self-center rounded text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <BrandMark />
          <span className="font-headline text-headline-md tracking-tight text-on-surface">Cadence</span>
        </Link>

        <section className="neu-lg flex flex-col gap-gutter-xl rounded-lg border border-outline-variant bg-surface p-section dark:bg-surface-container">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-on-surface">Create your account</h1>
            <p className="font-body text-body-md text-on-surface-variant">Book seats for concerts, conferences, sports, and theatre.</p>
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
            <Field {...fieldProps("username", "Username", "text", "username", "Choose a username")} />
            <Field {...fieldProps("email", "Email", "email", "email", "you@example.com")} />
            <Field {...fieldProps("password", "Password", "password", "new-password", "Create a password")} />
            <Field {...fieldProps("confirmPassword", "Confirm password", "password", "new-password", "Repeat your password")} />

            <Button type="submit" disabled={submitting} className="neu-btn w-full">
              {submitting ? "Creating account…" : "Create Account"}
            </Button>
          </form>

          <p className="text-center font-body text-body-sm text-on-surface-variant">
            Already have an account?{" "}
            <Link to="/login" className="font-label text-label-md text-primary transition-colors hover:text-primary-hover">
              Sign in
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
