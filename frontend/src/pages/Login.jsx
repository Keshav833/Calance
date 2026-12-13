import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { normalizeApiError } from "../api/errors";
import { Button, Input, PasswordInput } from "../components/ui";

const labelClass = "block font-label text-label-lg text-on-surface";
const inputClass = "border-outline bg-surface-container";
const errorText = "mt-1 font-body text-body-sm text-on-error-surface";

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
    <div className="flex min-h-[calc(100vh-64px)] flex-col items-center justify-center bg-surface px-gutter-lg py-section">
      <main className="flex w-full max-w-md flex-col gap-gutter-2xl">
        <div className="text-center">
          <h1 className="font-headline text-headline-lg text-on-surface">Welcome back</h1>
          <p className="mt-1 font-body text-body-md text-on-surface-variant">
            Sign in to manage your tickets and bookings.
          </p>
        </div>

        <section className="flex flex-col gap-gutter-xl rounded-lg border border-outline-variant bg-surface-container p-section shadow-lg">
          {formError && (
            <div role="alert" className="flex items-center gap-gutter-sm rounded bg-error-surface px-gutter-md py-gutter-sm text-on-error-surface">
              <span className="font-body text-body-sm">{formError}</span>
            </div>
          )}

          <form onSubmit={onSubmit} className="flex flex-col gap-gutter-lg" noValidate>
            <div className="flex flex-col gap-gutter-sm">
              <label htmlFor="username" className={labelClass}>Username</label>
              <Input id="username" name="username" autoComplete="username" value={form.username} onChange={set("username")} className={inputClass} placeholder="Enter your username" />
              {fieldErrors.username && <p className={`${errorText} text-on-error-surface`}>{fieldErrors.username[0]}</p>}
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <label htmlFor="password" className={labelClass}>Password</label>
              <PasswordInput id="password" name="password" autoComplete="current-password" value={form.password} onChange={set("password")} className={inputClass} placeholder="Enter your password" />
              {fieldErrors.password && <p className={errorText}>{fieldErrors.password[0]}</p>}
            </div>

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Logging in…" : "Log in"}
            </Button>
          </form>

          <p className="text-center font-body text-body-sm text-on-surface-variant">
            No account?{" "}
            <Link to="/register" className="font-label text-label-md text-primary hover:text-primary-hover">
              Register
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
