import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ArrowRight, CalendarDays, Check, Clock3, ShieldCheck, Stethoscope } from "lucide-react";
import Logo from "../layout/Logo.jsx";
import { site } from "../../config/site.js";
import api, { errorMessage } from "../../lib/api.js";
import { refreshUnread } from "../../store/notifications.js";
import { safeNext, setSession } from "../../store/auth.js";
import { emailError, Field, FormError, nameErrors, PasswordInput, passwordError } from "./FormParts.jsx";
import "./account.css";

const demoIcons = { patient: CalendarDays, doctor: Stethoscope, admin: ShieldCheck };

function BrandPanel() {
  return (
    <aside className="account-brand-panel">
      <Logo />
      <div className="account-brand-copy">
        <h2>{site.tagline}</h2>
        <p>Find a doctor, choose a time that fits, and keep track of your visits in one place.</p>
      </div>
      <div className="account-brand-visit">
        <div className="account-brand-visit-icon"><Check size={23} aria-hidden="true" /></div>
        <div>
          <strong>Visit booked</strong>
          <span><Clock3 size={14} aria-hidden="true" /> 30-minute consultation</span>
        </div>
        <CalendarDays size={22} aria-hidden="true" />
      </div>
    </aside>
  );
}

export default function AuthPage({ register = false }) {
  const [values, setValues] = useState({ firstname: "", lastname: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [pending, setPending] = useState("");
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"), "");
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const meta = useSelector((state) => state.meta.data);
  const demoAccounts = !register && meta?.demo ? meta.demoAccounts ?? [] : [];

  function input(name) {
    return {
      name,
      value: values[name],
      onChange: (event) => {
        setValues((current) => ({ ...current, [name]: event.target.value }));
        if (errors[name]) setErrors((current) => ({ ...current, [name]: "" }));
        if (serverError) setServerError("");
      },
    };
  }

  async function authenticate(credentials, source = "form") {
    if (pending) return;
    setPending(source);
    setServerError("");
    try {
      const { data } = await api.post(register ? "/auth/register" : "/auth/login", credentials);
      dispatch(setSession(data));
      dispatch(refreshUnread());
      navigate(next || (data.user.isAdmin ? "/dashboard" : "/appointments"), { replace: true });
    } catch (error) {
      setServerError(errorMessage(error));
    } finally {
      setPending("");
    }
  }

  function submit(event) {
    event.preventDefault();
    const validation = register ? nameErrors(values) : {};
    const email = emailError(values.email);
    const password = register ? passwordError(values.password) : values.password ? "" : "Enter your password.";
    if (email) validation.email = email;
    if (password) validation.password = password;
    setErrors(validation);
    if (Object.keys(validation).length) return;

    const credentials = { email: values.email.trim(), password: values.password };
    if (register) {
      credentials.firstname = values.firstname.trim();
      credentials.lastname = values.lastname.trim();
    }
    authenticate(credentials);
  }

  const oppositePath = `${register ? "/login" : "/register"}${next ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <section className="container account-auth">
      <BrandPanel />
      <div className="account-auth-main">
        <header>
          <h1>{register ? "Create an account" : "Sign in"}</h1>
          <p>{register ? "Book your first visit and manage your appointments." : "Access your visits, saved doctors and account settings."}</p>
        </header>
        <form className="account-form" onSubmit={submit} noValidate>
          {register && (
            <div className="account-form-grid">
              <Field label="First name" error={errors.firstname}>
                <input {...input("firstname")} autoComplete="given-name" maxLength={40} required />
              </Field>
              <Field label="Last name" error={errors.lastname}>
                <input {...input("lastname")} autoComplete="family-name" maxLength={40} required />
              </Field>
            </div>
          )}
          <Field label="Email address" error={errors.email}>
            <input {...input("email")} type="email" autoComplete="email" required />
          </Field>
          <Field label="Password" hint={register ? "Use 6 to 72 characters." : undefined} error={errors.password}>
            <PasswordInput {...input("password")} autoComplete={register ? "new-password" : "current-password"} required />
          </Field>
          <FormError>{serverError}</FormError>
          <button type="submit" className="button button-primary account-auth-submit" disabled={Boolean(pending)}>
            {pending === "form" ? (register ? "Creating account…" : "Signing in…") : register ? "Create account" : "Sign in"}
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </form>
        {demoAccounts.length > 0 && (
          <section className="account-demo" aria-label="Demo accounts">
            <h2>Try a demo account</h2>
            <div className="account-demo-buttons">
              {demoAccounts.map(({ role, label, hint, email, password }) => {
                const Icon = demoIcons[role] || CalendarDays;
                return (
                  <button key={role} className="button button-secondary" type="button" title={hint} disabled={Boolean(pending)} onClick={() => authenticate({ email, password }, role)}>
                    <Icon size={17} aria-hidden="true" />
                    {pending === role ? "Signing in…" : label}
                  </button>
                );
              })}
            </div>
          </section>
        )}
        <p className="account-auth-alternate">
          {register ? "Already have an account?" : "New here?"}{" "}
          <Link to={oppositePath}>{register ? "Sign in" : "Create an account"}</Link>
        </p>
      </div>
    </section>
  );
}
