import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { normalizeApiError } from "../api/errors";

const inputClass =
  "mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Field({ name, label, type = "text", autoComplete, value, onChange, error }) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-gray-700">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        value={value}
        onChange={onChange}
        className={inputClass}
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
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
    name,
    label,
    type,
    autoComplete,
    value: form[name],
    onChange: set(name),
    error: fieldErrors[name]?.[0],
  });

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-16">
      <h1 className="text-2xl font-bold text-gray-900">Create account</h1>
      <p className="mt-1 text-sm text-gray-600">Join TicketBook to book events.</p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4 rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        {formError && (
          <div role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {formError}
          </div>
        )}

        <Field {...fieldProps("username", "Username", "text", "username")} />
        <Field {...fieldProps("email", "Email", "email", "email")} />
        <Field {...fieldProps("password", "Password", "password", "new-password")} />
        <Field {...fieldProps("confirmPassword", "Confirm password", "password", "new-password")} />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Creating account…" : "Register"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-gray-600">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-indigo-700 hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
