import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Camera, ChevronRight, KeyRound, Star, Stethoscope, UserRound } from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import Avatar from "../components/ui/Avatar.jsx";
import { emailError, Field, FormError, nameErrors, PasswordInput, passwordError } from "../components/account/FormParts.jsx";
import PracticeForm from "../components/account/PracticeForm.jsx";
import api, { errorMessage } from "../lib/api.js";
import { fullName } from "../lib/format.js";
import { prepareProfilePhoto } from "../lib/image.js";
import { setSession, setUser } from "../store/auth.js";
import "../components/account/account.css";

function PersonalForm({ user }) {
  const dispatch = useDispatch();
  const [values, setValues] = useState(() => ({
    firstname: user.firstname,
    lastname: user.lastname,
    email: user.email,
    age: user.age ?? "",
    gender: user.gender || "neither",
    mobile: user.mobile ?? "",
    address: user.address ?? "",
    pic: user.pic ?? "",
  }));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const [preparingPhoto, setPreparingPhoto] = useState(false);

  function change(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: "" }));
    if (serverError) setServerError("");
  }

  function input(name) {
    return { name, value: values[name], disabled: saving, onChange: (event) => change(name, event.target.value) };
  }

  async function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPreparingPhoto(true);
    setErrors((current) => ({ ...current, pic: "" }));
    try {
      change("pic", await prepareProfilePhoto(file));
    } catch (error) {
      setErrors((current) => ({ ...current, pic: error.message }));
    } finally {
      setPreparingPhoto(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (saving || preparingPhoto) return;
    const validation = nameErrors(values);
    const email = emailError(values.email);
    const age = values.age === "" ? null : Number(values.age);
    const mobile = values.mobile.trim();
    if (email) validation.email = email;
    if (age !== null && (!Number.isInteger(age) || age < 0 || age > 130)) validation.age = "Enter a whole number from 0 to 130.";
    if (mobile && !/^[+\d][\d\s-]{5,19}$/.test(mobile)) validation.mobile = "Enter a valid mobile number.";
    setErrors(validation);
    setServerError("");
    if (Object.keys(validation).length) return;
    setSaving(true);
    try {
      const { data } = await api.put("/users/me", {
        ...values,
        firstname: values.firstname.trim(),
        lastname: values.lastname.trim(),
        email: values.email.trim(),
        age,
        mobile,
      });
      dispatch(setUser(data.user));
      setValues(Object.fromEntries(Object.keys(values).map((key) => [key, data.user[key] ?? ""])));
      toast.success("Personal details saved");
    } catch (error) {
      setServerError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="account-form" noValidate onSubmit={submit}>
      <div className="account-photo-edit">
        <Avatar name={fullName(values)} src={values.pic} size={64} />
        <div>
          <div className="account-photo-buttons">
            <label className="button button-secondary account-upload">
              <Camera size={16} aria-hidden="true" />
              {preparingPhoto ? "Preparing photo…" : "Upload photo"}
              <input type="file" accept="image/png,image/jpeg,image/webp" disabled={preparingPhoto || saving} onChange={upload} />
            </label>
            {values.pic && <button className="button button-quiet" type="button" onClick={() => change("pic", "")} disabled={preparingPhoto || saving}>Remove photo</button>}
          </div>
          <small className={errors.pic ? "account-error" : "muted"} role={errors.pic ? "alert" : undefined}>
            {errors.pic || "PNG, JPEG or WebP."}
          </small>
        </div>
      </div>
      <div className="account-form-grid">
        <Field label="First name" error={errors.firstname}>
          <input {...input("firstname")} autoComplete="given-name" maxLength={40} required />
        </Field>
        <Field label="Last name" error={errors.lastname}>
          <input {...input("lastname")} autoComplete="family-name" maxLength={40} required />
        </Field>
        <Field label="Email address" error={errors.email}>
          <input {...input("email")} type="email" autoComplete="email" required />
        </Field>
        <Field label="Mobile number" error={errors.mobile}>
          <input {...input("mobile")} type="tel" autoComplete="tel" maxLength={20} />
        </Field>
        <Field label="Age" error={errors.age}>
          <input {...input("age")} type="number" min={0} max={130} step={1} />
        </Field>
        <Field label="Gender">
          <select {...input("gender")}>
            <option value="neither">Prefer not to say</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
          </select>
        </Field>
        <Field label="Address" wide>
          <textarea {...input("address")} autoComplete="street-address" rows={3} maxLength={300} />
        </Field>
      </div>
      <FormError>{serverError}</FormError>
      <div><button type="submit" className="button button-primary" disabled={saving || preparingPhoto}>{saving ? "Saving…" : "Save changes"}</button></div>
    </form>
  );
}

const blankPasswords = { currentPassword: "", newPassword: "", confirmPassword: "" };

function SecurityForm({ email }) {
  const [values, setValues] = useState(blankPasswords);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  function input(name) {
    return {
      name,
      value: values[name],
      disabled: saving,
      onChange: (event) => {
        setValues((current) => ({ ...current, [name]: event.target.value }));
        setErrors((current) => ({ ...current, [name]: "" }));
        setServerError("");
      },
    };
  }

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const validation = {};
    const newPasswordError = passwordError(values.newPassword);
    if (!values.currentPassword) validation.currentPassword = "Enter your current password.";
    if (newPasswordError) validation.newPassword = newPasswordError;
    else if (values.currentPassword === values.newPassword) validation.newPassword = "Choose a different password.";
    if (values.newPassword !== values.confirmPassword || !values.confirmPassword) validation.confirmPassword = "Enter your new password again.";
    setErrors(validation);
    setServerError("");
    if (Object.keys(validation).length) return;
    setSaving(true);
    try {
      const { data } = await api.put("/users/me/password", {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      setValues(blankPasswords);
      toast.success(data.message);
    } catch (error) {
      setServerError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="account-form account-security-form" noValidate onSubmit={submit}>
      <input className="account-visually-hidden" type="text" name="username" autoComplete="username" value={email} readOnly tabIndex={-1} aria-hidden="true" />
      <Field label="Current password" error={errors.currentPassword}>
        <PasswordInput {...input("currentPassword")} autoComplete="current-password" required />
      </Field>
      <Field label="New password" hint="Use 6 to 72 characters." error={errors.newPassword}>
        <PasswordInput {...input("newPassword")} autoComplete="new-password" required />
      </Field>
      <Field label="Confirm new password" error={errors.confirmPassword}>
        <PasswordInput {...input("confirmPassword")} autoComplete="new-password" required />
      </Field>
      <FormError>{serverError}</FormError>
      <div><button type="submit" className="button button-primary" disabled={saving}>{saving ? "Updating…" : "Update password"}</button></div>
    </form>
  );
}

const tabs = [
  { key: "personal", label: "Personal", icon: UserRound, title: "Personal details", description: "Update your photo and contact information." },
  { key: "security", label: "Security", icon: KeyRound, title: "Change password", description: "Enter your current password to choose a new one." },
  { key: "practice", label: "Practice", icon: Stethoscope, title: "Practice settings", description: "Manage your listing, consultation fee and working hours." },
];

export default function Profile() {
  const { user, doctor } = useSelector((state) => state.auth);
  const [searchParams] = useSearchParams();
  const dispatch = useDispatch();
  const choices = doctor ? tabs : tabs.slice(0, 2);
  const active = choices.find(({ key }) => key === searchParams.get("tab")) || choices[0];
  const name = fullName(user);
  const role = user.isAdmin ? "Administrator" : user.isDoctor ? "Doctor" : user.status === "pending" ? "Doctor applicant" : "Patient";

  async function savePractice(practice) {
    const { data } = await api.put("/doctors/me", practice);
    dispatch(setSession(data));
    toast.success("Practice settings saved");
  }

  return (
    <section className="container account-page">
      <header className="account-heading">
        <h1>Profile</h1>
        <p>Manage your account details and preferences.</p>
      </header>
      <div className="account-profile-grid">
        <aside className="panel account-profile-menu">
          <div className="account-profile-identity">
            <Avatar name={name} src={user.pic} size={52} />
            <div><strong>{name}</strong><span>{role}</span></div>
          </div>
          <nav aria-label="Profile sections">
            {choices.map(({ key, label, icon: Icon }) => (
              <Link to={key === "personal" ? "/profile" : `?tab=${key}`} key={key} aria-current={key === active.key ? "page" : undefined}>
                {key === active.key && <motion.span className="account-tab-bg" layoutId="profile-section" />}
                <Icon size={17} aria-hidden="true" />
                <span>{label}</span>
                <ChevronRight className="account-profile-chevron" size={16} aria-hidden="true" />
              </Link>
            ))}
          </nav>
        </aside>
        <div className="panel account-section">
          <header className="account-section-heading">
            <div>
              <h2>{active.title}</h2>
              <p>{active.description}</p>
            </div>
            {active.key === "practice" && (
              <span className="account-rating">
                <Star size={16} aria-hidden="true" />
                {doctor.ratingCount ? `${doctor.ratingAvg.toFixed(1)} (${doctor.ratingCount})` : "No reviews yet"}
              </span>
            )}
          </header>
          {active.key === "personal" && <PersonalForm key={user._id} user={user} />}
          {active.key === "security" && <SecurityForm email={user.email} />}
          {active.key === "practice" && <PracticeForm key={doctor._id} doctor={doctor} onSave={savePractice} submitLabel="Save practice settings" />}
        </div>
      </div>
    </section>
  );
}
