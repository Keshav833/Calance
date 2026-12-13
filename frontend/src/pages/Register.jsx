import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { normalizeApiError } from "../api/errors";
import { Button, Input, PasswordInput } from "../components/ui";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const labelClass = "block font-label text-label-lg text-on-surface";
const inputClass = "border-outline bg-surface-container";
const errorText = "mt-1 font-body text-body-sm text-on-error-surface";

function Field({ name, label, type = "text", autoComplete, value, onChange, error }) {
  return (
    <div className="flex flex-col gap-gutter-sm">
      <label htmlFor={name} className={labelClass}>{label}</label>
      {type === "password" ? (
        <PasswordInput
          id={name}
          name={name}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          className={inputClass}
        />
      ) : (
        <Input
          id={name}
          name={name}
          type={type}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          className={inputClass}
        />
      )}
      {error && <p className={errorText}>{error}</p>}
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

  const fieldProps = (name, label, type = "text", autoComplete) => ({
    name, label, type, autoComplete,
    value: form[name],
    onChange: set(name),
    error: fieldErrors[name]?.[0],
  });

  return (
    <div className="flex min-h-[calc(100vh-64px)] flex-col items-center justify-center bg-surface px-gutter-lg py-section">
      <main className="flex w-full max-w-md flex-col gap-gutter-2xl">
        <div className="text-center">
          <h1 className="font-headline text-headline-lg text-on-surface">Create account</h1>
          <p className="mt-1 font-body text-body-md text-on-surface-variant">Join TicketBook to book events.</p>
        </div>

        <section className="flex flex-col gap-gutter-xl rounded-lg border border-outline-variant bg-surface-container p-section shadow-lg">
          {formError && (
            <div role="alert" className="flex items-center gap-gutter-sm rounded bg-error-surface px-gutter-md py-gutter-sm text-on-error-surface">
              <span className="font-body text-body-sm">{formError}</span>
            </div>
          )}

          <form onSubmit={onSubmit} className="flex flex-col gap-gutter-lg" noValidate>
            <Field {...fieldProps("username", "Username", "text", "username")} />
            <Field {...fieldProps("email", "Email", "email", "email")} />
            <Field {...fieldProps("password", "Password", "password", "new-password")} />
            <Field {...fieldProps("confirmPassword", "Confirm password", "password", "new-password")} />

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Creating account…" : "Register"}
            </Button>
          </form>

          <p className="text-center font-body text-body-sm text-on-surface-variant">
            Already have an account?{" "}
            <Link to="/login" className="font-label text-label-md text-primary hover:text-primary-hover">
              Log in
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
