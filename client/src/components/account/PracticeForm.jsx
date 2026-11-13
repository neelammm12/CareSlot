import { useEffect, useId, useState } from "react";
import { CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { site } from "../../config/site.js";
import api, { errorMessage } from "../../lib/api.js";
import { formatFee, formatTime } from "../../lib/format.js";
import { Field, FormError } from "./FormParts.jsx";
import "./account.css";

const weekdays = [
  [1, "Mon", "Monday"],
  [2, "Tue", "Tuesday"],
  [3, "Wed", "Wednesday"],
  [4, "Thu", "Thursday"],
  [5, "Fri", "Friday"],
  [6, "Sat", "Saturday"],
  [0, "Sun", "Sunday"],
];
const slotLengths = [15, 20, 30, 45, 60];
const defaultAvailability = { days: [1, 2, 3, 4, 5], start: "09:00", end: "17:00", slotMinutes: 30 };
const currencySymbol = new Intl.NumberFormat(site.locale, { style: "currency", currency: site.currency })
  .formatToParts(0).find(({ type }) => type === "currency").value;

function getInitialValues(doctor) {
  return {
    specialization: doctor?.specialization ?? "",
    experience: doctor?.experience ?? "",
    fees: doctor?.fees ?? "",
    about: doctor?.about ?? "",
    qualifications: doctor?.qualifications ?? "",
    clinic: doctor?.clinic ?? "",
    languages: doctor?.languages?.join(", ") ?? "",
    availability: doctor?.availability ?? defaultAvailability,
  };
}

function minutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function getErrors(values, languages) {
  const errors = {};
  const speciality = values.specialization.trim();
  const { days, start, end, slotMinutes } = values.availability;
  if (speciality.length < 2 || speciality.length > 60) errors.specialization = "Use 2 to 60 characters.";
  if (values.experience === "" || !Number.isInteger(Number(values.experience)) || values.experience < 0 || values.experience > 70) {
    errors.experience = "Enter a whole number from 0 to 70.";
  }
  if (values.fees === "" || !Number.isFinite(Number(values.fees)) || values.fees < 0 || values.fees > 1_000_000) {
    errors.fees = "Enter a fee from 0 to 1,000,000.";
  }
  if (languages.length > 8 || languages.some((language) => language.length > 30)) {
    errors.languages = "Enter up to eight languages of 30 characters each.";
  }
  if (!days.length) errors.days = "Choose at least one working day.";
  if (!start) errors.start = "Enter a start time.";
  if (!end) errors.end = "Enter an end time.";
  else if (start && minutes(end) - minutes(start) < slotMinutes) errors.end = "Working hours must fit at least one appointment.";
  return errors;
}

export function PracticeSummary({ doctor }) {
  const schedule = doctor.availability ?? defaultAvailability;
  return (
    <dl className="account-details">
      <div><dt>Speciality</dt><dd>{doctor.specialization}</dd></div>
      <div><dt>Experience</dt><dd>{doctor.experience} {doctor.experience === 1 ? "year" : "years"}</dd></div>
      <div><dt>Consultation fee</dt><dd>{formatFee(doctor.fees)}</dd></div>
      {doctor.clinic && <div><dt>Clinic</dt><dd>{doctor.clinic}</dd></div>}
      {doctor.qualifications && <div><dt>Qualifications</dt><dd>{doctor.qualifications}</dd></div>}
      {doctor.languages?.length > 0 && <div><dt>Languages</dt><dd>{doctor.languages.join(", ")}</dd></div>}
      <div><dt>Working days</dt><dd>{weekdays.filter(([day]) => schedule.days.includes(day)).map(([, name]) => name).join(", ")}</dd></div>
      <div><dt>Working hours</dt><dd>{formatTime(schedule.start)} – {formatTime(schedule.end)} · {schedule.slotMinutes} min</dd></div>
      {doctor.about && <div className="account-wide"><dt>About</dt><dd>{doctor.about}</dd></div>}
    </dl>
  );
}

export default function PracticeForm({ doctor, onSave, submitLabel }) {
  const [values, setValues] = useState(() => getInitialValues(doctor));
  const [specialities, setSpecialities] = useState([]);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [pending, setPending] = useState(false);
  const specialtiesId = useId();
  const daysErrorId = useId();
  const { availability } = values;

  useEffect(() => {
    if (doctor) return;
    const controller = new AbortController();
    api.get("/doctors/specializations", { signal: controller.signal })
      .then(({ data }) => setSpecialities(data.specializations))
      .catch(() => {});
    return () => controller.abort();
  }, [doctor]);

  function change(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: "" }));
    if (serverError) setServerError("");
  }

  function scheduleChange(name, value) {
    setValues((current) => ({ ...current, availability: { ...current.availability, [name]: value } }));
    setErrors((current) => ({ ...current, [name]: "", end: "" }));
    if (serverError) setServerError("");
  }

  function input(name) {
    return { name, value: values[name], disabled: pending, onChange: (event) => change(name, event.target.value) };
  }

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const languages = [...new Set(values.languages.split(",").map((language) => language.trim()).filter(Boolean))];
    const validation = getErrors(values, languages);
    setErrors(validation);
    setServerError("");
    if (Object.keys(validation).length) return;
    setPending(true);
    try {
      const { specialization, experience, ...details } = values;
      await onSave({
        ...details,
        ...(!doctor && { specialization: specialization.trim(), experience: Number(experience) }),
        fees: Number(values.fees),
        languages,
      });
    } catch (error) {
      const message = errorMessage(error);
      setServerError(message);
      toast.error(message);
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="account-form account-practice-form" noValidate onSubmit={submit}>
      <div className="account-form-grid">
        {doctor ? (
          <div className="account-practice-identity account-wide">
            <strong>{doctor.specialization}</strong>
            <span className="muted">{doctor.experience} {doctor.experience === 1 ? "year" : "years"} of experience</span>
          </div>
        ) : (
          <>
            <Field label="Speciality" hint="Choose a listed speciality or enter your own." error={errors.specialization} wide>
              <input {...input("specialization")} list={specialtiesId} maxLength={60} required />
            </Field>
            <datalist id={specialtiesId}>
              {specialities.map(({ name }) => <option key={name} value={name} />)}
            </datalist>
            <Field label="Years of experience" error={errors.experience}>
              <input {...input("experience")} type="number" min={0} max={70} step={1} required />
            </Field>
          </>
        )}
        <Field label={`Consultation fee (${currencySymbol})`} error={errors.fees}>
          <input {...input("fees")} type="number" min={0} max={1000000} step="any" required />
        </Field>
        <Field label="Clinic">
          <input {...input("clinic")} maxLength={120} autoComplete="organization" />
        </Field>
        <Field label="Qualifications">
          <input {...input("qualifications")} maxLength={200} />
        </Field>
        <Field label="Languages" hint="Separate each language with a comma." error={errors.languages}>
          <input {...input("languages")} placeholder="English, Hindi" />
        </Field>
        <Field label="About your practice" wide>
          <textarea {...input("about")} rows={4} maxLength={1200} />
        </Field>
      </div>
      <fieldset className="account-availability" disabled={pending}>
        <legend><CalendarDays size={18} aria-hidden="true" /> Availability</legend>
        <p className="muted">Choose the days and local hours when patients can book visits.</p>
        <div className="account-day-toggles" role="group" aria-label="Working days" aria-describedby={errors.days ? daysErrorId : undefined}>
          {weekdays.map(([day, short, label]) => {
            const selected = availability.days.includes(day);
            return (
              <button
                key={day}
                className="account-day-toggle"
                type="button"
                aria-label={label}
                aria-pressed={selected}
                onClick={() => scheduleChange("days", selected ? availability.days.filter((value) => value !== day) : [...availability.days, day])}
              >
                {short}
              </button>
            );
          })}
        </div>
        {errors.days && <small id={daysErrorId} className="account-error">{errors.days}</small>}
        <div className="account-form-grid account-availability-times">
          <Field label="Start time" error={errors.start}>
            <input type="time" name="start" value={availability.start} onChange={(event) => scheduleChange("start", event.target.value)} required />
          </Field>
          <Field label="End time" error={errors.end}>
            <input type="time" name="end" value={availability.end} onChange={(event) => scheduleChange("end", event.target.value)} required />
          </Field>
          <Field label="Visit length">
            <select name="slotMinutes" value={availability.slotMinutes} onChange={(event) => scheduleChange("slotMinutes", Number(event.target.value))}>
              {slotLengths.map((length) => <option value={length} key={length}>{length} minutes</option>)}
            </select>
          </Field>
        </div>
      </fieldset>
      <FormError>{serverError}</FormError>
      <div><button type="submit" className="button button-primary" disabled={pending}>{pending ? "Saving…" : submitLabel}</button></div>
    </form>
  );
}
