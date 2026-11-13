import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { AnimatePresence, LayoutGroup, animate, motion, useInView, useReducedMotion } from "motion/react";
import { Activity, ArrowRight, ArrowUpRight, CalendarCheck, CalendarDays, Check, ChevronDown, ClipboardCheck, Clock3, Compass, HeartPulse, LayoutDashboard, Search, Star, Stethoscope } from "lucide-react";
import { toast } from "sonner";
import { site } from "../config/site.js";
import api, { errorMessage } from "../lib/api.js";
import Avatar from "../components/ui/Avatar.jsx";
import BookingPreview from "../components/home/BookingPreview.jsx";
import "./home.css";

function Reveal({ children, className = "" }) {
  return <motion.div className={className} initial={{ opacity: 0.85, y: 13 }} whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: .1 }} transition={{ duration: .42 }}>{children}</motion.div>;
}

function Count({ value, decimals = 0 }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, amount: .5 });
  const reduced = useReducedMotion();
  const [number, setNumber] = useState(null);
  useEffect(() => {
    if (!seen || reduced || value == null) return;
    const animation = animate(0, value, { duration: .85, ease: "easeOut", onUpdate: setNumber });
    return () => animation.stop();
  }, [seen, reduced, value]);
  const display = reduced ? value : number ?? value;
  return <span ref={ref}>{display == null ? "—" : new Intl.NumberFormat(site.locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(display)}</span>;
}

function SpecialtyMarquee({ specialties }) {
  if (!specialties.length) return null;
  const groups = [specialties.filter((_, i) => i % 2 === 0), specialties.filter((_, i) => i % 2 === 1)];
  return <section className="specialty-section" aria-labelledby="specialty-title">
    <div className="container specialty-heading">
      <h2 id="specialty-title">Browse by specialty</h2>
      <Link to="/doctors">View all doctors <ArrowUpRight size={16} /></Link>
    </div>
    <div className="container marquee-frame">
      {groups.filter((group) => group.length).map((group, row) => <div className={`marquee-lane lane-${row}`} key={row}>
        <div className={`marquee-track${group.length < 4 ? " marquee-short" : ""}`}>
          {(group.length < 4 ? [0] : [0, 1, 2]).map((copy) => <div className="marquee-group" key={copy} aria-hidden={copy > 0 || undefined}>
            {group.map(({ name }) => <Link tabIndex={copy ? -1 : undefined} key={name} to={`/doctors?specialization=${encodeURIComponent(name)}`}>
              <span className="specialty-icon">{row ? <Stethoscope size={15} /> : <Activity size={15} />}</span>{name}<ArrowUpRight size={14} />
            </Link>)}
          </div>)}
        </div>
      </div>)}
    </div>
  </section>;
}

const steps = [
  ["01 / FIND", Search, "Find a doctor", "Browse by specialty or use the care finder to see which kind of doctor fits your concern."],
  ["02 / BOOK", CalendarDays, "Pick a time", "Compare clinic fees and see the actual appointment times available before you book."],
  ["03 / VISIT", CalendarCheck, "Keep track of your visit", "Download a calendar event, or open My visits to make changes if your plans shift."],
];

const roles = [
  { title: "For patients", icon: CalendarDays, heading: "Keep your visits in one place.", features: ["Compare fees and available times", "Save doctors you want to see again", "Book, reschedule or cancel a visit"], url: "/doctors", link: "Browse doctors", preview: ["Upcoming visit", "Consultation booked", "Add to calendar"] },
  { title: "For doctors", icon: Stethoscope, heading: "Set the hours that work for your practice.", features: ["Set clinic hours and visit length", "See upcoming patient visits", "Mark visits complete after seeing a patient"], url: "/apply", link: "List your practice", preview: ["Practice schedule", "Working hours", "Upcoming patients"] },
  { title: "For admins", icon: LayoutDashboard, heading: "See what’s happening across the platform.", features: ["Review practice applications", "Track appointment activity", "Manage contact messages in one inbox"], url: "/dashboard", link: "Open admin console", preview: ["Practice applications", "Review queue", "Contact inbox"] },
];

function RoleOverview() {
  const [active, setActive] = useState(0);
  const role = roles[active];
  return <section className="home-section container" aria-labelledby="role-title">
    <Reveal className="section-intro"><span className="eyebrow">Platform overview</span><h2 id="role-title">A place for every part of the visit.</h2></Reveal>
    <LayoutGroup>
      <div className="role-tabs" role="tablist" aria-label="Platform roles" onKeyDown={(event) => {
        const offsets = { ArrowRight: 1, ArrowLeft: -1, Home: -active, End: roles.length - 1 - active };
        if (!(event.key in offsets)) return;
        event.preventDefault();
        const next = (active + offsets[event.key] + roles.length) % roles.length;
        setActive(next);
        event.currentTarget.querySelectorAll("button")[next].focus();
      }}>
        {roles.map(({ title }, index) => <button key={title} id={`role-tab-${index}`} aria-selected={index === active}
          aria-controls="role-preview" tabIndex={index === active ? 0 : -1} role="tab" type="button" onClick={() => setActive(index)}>
          {index === active && <motion.span className="role-indicator" layoutId="role-indicator" />}<span>{title}</span>
        </button>)}
      </div>
    </LayoutGroup>
    <div id="role-preview" role="tabpanel" aria-labelledby={`role-tab-${active}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div className="role-panel panel" key={role.title} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: .16 }}>
          <div className="role-copy"><h3>{role.heading}</h3><ul>{role.features.map((feature) => <li key={feature}><Check size={17} />{feature}</li>)}</ul>
            <Link className="button button-secondary" to={role.url}>{role.link} <ArrowUpRight size={16} /></Link></div>
          <div className="role-visual" aria-hidden="true">
            <div className="role-mini panel">
              <div className="mini-heading"><span><role.icon size={19} /></span><b>{role.preview[0]}</b><ArrowUpRight size={15} /></div>
              <div className="mini-line"><span /><strong>{role.preview[1]}</strong><Check size={16} /></div>
              <div className="mini-line"><span /><strong>{role.preview[2]}</strong><ArrowRight size={16} /></div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  </section>;
}

function Reviews({ reviews, demo }) {
  if (!reviews.length) return null;
  return <section className="home-section reviews-section" aria-labelledby="review-title">
    <Reveal className="container section-intro"><span className="eyebrow">{demo ? "Sample patient reviews" : "Patient reviews"}</span><h2 id="review-title">What patients say after a visit.</h2></Reveal>
    <div className="container marquee-frame review-frame">
      <div className="marquee-lane"><div className={`marquee-track${reviews.length < 4 ? " marquee-short" : ""}`}>
        {(reviews.length < 4 ? [0] : [0, 1, 2]).map((copy) => <div className="marquee-group" key={copy} aria-hidden={copy > 0 || undefined}>
          {reviews.map((review) => <article className="panel review-card" key={review._id}>
            <div className="review-stars" aria-label={`${review.rating} out of 5 stars`}>{Array.from({ length: review.rating }, (_, i) => <Star key={i} size={14} fill="currentColor" />)}</div>
            <p>{review.comment}</p>
            <div className="review-person"><Avatar name={review.patient.name} src={review.patient.pic} size={36} />
              <div><strong>{review.patient.name}</strong><small>Visit with {review.doctor.name}</small></div></div>
          </article>)}
        </div>)}
      </div></div>
    </div>
  </section>;
}

const questions = [
  ["How do I book an appointment?", "Choose a doctor, pick an available date and time, then sign in and confirm the visit. You can see the booking in My visits."],
  ["Can I cancel an appointment?", "Yes. Open My visits and choose Cancel on the booking. Once you confirm, the time becomes available to other patients."],
  ["Can I change my appointment time?", "Open an upcoming booking in My visits and choose Reschedule. Your original time stays booked until the new one is confirmed."],
  ["How much does a visit cost?", "Each practice lists its own visit fee. You can check it before booking. Payment is arranged with the clinic."],
  ["How can I list my practice?", "Create an account and use List your practice to submit your clinic details and hours. An admin reviews your application before the practice appears in search."],
  ["What information can other people see?", "A doctor you book with can see the visit reason and patient details needed for your appointment. The public directory shows practice information, and public reviews show your first name and last initial."],
];

function FAQ() {
  const [active, setActive] = useState(null);
  return <section className="home-section container faq-section" aria-labelledby="faq-title">
    <Reveal className="section-intro"><span className="eyebrow">Booking help</span><h2 id="faq-title">Frequently asked questions</h2></Reveal>
    <div className="faq-list">{questions.map(([question, answer], index) => <div className="faq-row" key={question}>
      <h3><button type="button" aria-expanded={active === index} aria-controls={`faq-answer-${index}`} onClick={() => setActive(active === index ? null : index)}>
        {question}<ChevronDown size={19} />
      </button></h3>
      <div id={`faq-answer-${index}`}>
        <AnimatePresence initial={false}>{active === index && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }} className="faq-answer"><p>{answer}</p></motion.div>}</AnimatePresence>
      </div>
    </div>)}</div>
  </section>;
}

function Contact() {
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(Array.from(new FormData(form), ([key, value]) => [key, value.trim()]));
    const invalid = {};
    if (body.name.length < 2 || body.name.length > 80) invalid.name = "Enter 2 to 80 characters.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) invalid.email = "Enter a valid email address.";
    if (body.message.length < 10 || body.message.length > 2000) invalid.message = "Enter 10 to 2,000 characters.";
    setErrors(invalid);
    if (Object.keys(invalid).length) {
      form.elements.namedItem(Object.keys(invalid)[0]).focus();
      return;
    }
    setSending(true);
    try {
      const { data } = await api.post("/messages", body);
      toast.success(data.message);
      form.reset();
    } catch (error) {
      setErrors({ form: errorMessage(error) });
    } finally {
      setSending(false);
    }
  }
  const details = (name) => ({ "aria-invalid": Boolean(errors[name]), "aria-describedby": errors[name] ? `contact-${name}-error` : undefined });
  const hint = (name) => errors[name] && <small className="field-error" id={`contact-${name}-error`}>{errors[name]}</small>;
  return <section className="home-section container contact-section" id="contact" aria-labelledby="contact-title">
    <div className="contact-panel panel">
      <div className="section-intro"><span className="eyebrow">Contact</span><h2 id="contact-title">How can we help?</h2>
        <p>Send a message about the booking platform. For medical questions, contact your clinic directly.</p></div>
      <form onSubmit={submit} noValidate className="contact-form">
        <div className="contact-fields">
          <label className="field">Name<input className="input" name="name" autoComplete="name" maxLength={80} required {...details("name")} />{hint("name")}</label>
          <label className="field">Email<input className="input" name="email" autoComplete="email" type="email" maxLength={254} required {...details("email")} />{hint("email")}</label>
        </div>
        <label className="field">Message<textarea className="input" name="message" maxLength={2000} rows={4} required {...details("message")} />{hint("message")}</label>
        {errors.form && <p className="field-error" role="alert">{errors.form}</p>}
        <button className="button button-primary" type="submit" disabled={sending}>{sending ? "Sending…" : "Send message"} <ArrowRight size={17} /></button>
      </form>
    </div>
  </section>;
}

const heroLines = [["See", "a", "doctor"], ["this", "week."]];

export default function Home() {
  const { hash } = useLocation();
  const meta = useSelector((state) => state.meta.data);
  const reduced = useReducedMotion();
  const [specialties, setSpecialties] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [doctor, setDoctor] = useState(null);
  const stats = meta?.stats;

  useEffect(() => {
    if (hash === "#contact") document.getElementById("contact")?.scrollIntoView();
  }, [hash]);

  useEffect(() => {
    const request = new AbortController();
    const options = { signal: request.signal };
    api.get("/doctors/specializations", options).then(({ data }) => setSpecialties(data.specializations)).catch(() => {});
    api.get("/reviews/recent", options).then(({ data }) => setReviews(data.reviews)).catch(() => {});
    api.get("/doctors", options).then(({ data }) => setDoctor(data.doctors.find(({ user }) => user.pic === "/avatars/doctor-01.svg") || data.doctors[0])).catch(() => {});
    return () => request.abort();
  }, []);

  return <div className="home">
    <section className="container home-hero">
      <div className="hero-copy">
        <div className="hero-availability"><i />{stats ? `${stats.doctors} doctors taking bookings` : "Book a clinic visit"}</div>
        <h1 aria-label="See a doctor this week.">{heroLines.map((line, row) => <span className="hero-line" key={line.join(" ")}>
          {line.map((word, index) => <motion.span className={word === "week." ? "hero-word hero-highlight" : "hero-word"} key={word}
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduced ? 0 : (row * 3 + index) * .062, duration: reduced ? 0 : .44 }}>
            {word}{word === "week." && <svg viewBox="0 0 220 17" aria-hidden="true" preserveAspectRatio="none"><motion.path d="M3 12C56 1 158 1 215 9M37 15c48-6 101-6 146-2" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" initial={{ pathLength: reduced ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ delay: reduced ? 0 : .42, duration: reduced ? 0 : .65 }} /></svg>}
          </motion.span>)}
        </span>)}</h1>
        <p>Find the right doctor, compare clinic fees, and choose an open time that fits your day.</p>
        <div className="hero-actions">
          <Link className="button button-primary" to="/doctors">Find a doctor <ArrowUpRight size={18} /></Link>
          <Link className="button button-secondary" to="/care-finder"><Compass size={18} /> Not sure who to see?</Link>
        </div>
        {stats?.reviews > 0 && <div className="hero-rating"><Star size={17} fill="currentColor" /><strong>{stats.rating.toFixed(1)} / 5</strong><span>from {stats.reviews} {meta.demo ? "sample patient reviews" : "patient reviews"}</span></div>}
      </div>
      <BookingPreview doctor={doctor} />
    </section>

    <SpecialtyMarquee specialties={specialties} />

    <section className="container home-stats" aria-label="Booking statistics">
      {[["Doctors", stats?.doctors, Stethoscope], ["Specialties", stats?.specializations, Compass], ["Visits booked", stats?.visits, CalendarDays], ["Average rating", stats?.rating, Star]].map(([label, value, Icon]) =>
        <div className="stat-item" key={label}><Icon size={19} /><strong><Count value={value} decimals={label === "Average rating" ? 1 : 0} />{label === "Average rating" && <small> / 5</small>}</strong><span>{label}</span></div>)}
    </section>

    <section className="container home-section" aria-labelledby="steps-title">
      <Reveal className="section-intro"><span className="eyebrow">How it works</span><h2 id="steps-title">From search to confirmed visit.</h2></Reveal>
      <div className="steps-grid">{steps.map(([label, Icon, heading, content]) => <Reveal key={label} className="step-card panel">
        <span className="eyebrow">{label}</span><span className="step-icon"><Icon size={24} /></span><h3>{heading}</h3><p>{content}</p>
      </Reveal>)}</div>
    </section>

    <RoleOverview />

    <section className="container home-section" aria-labelledby="finder-title">
      <Reveal className="finder-teaser">
        <div className="section-intro"><span className="eyebrow"><HeartPulse size={17} /> Care finder</span>
          <h2 id="finder-title">Start with what’s bothering you.</h2><p>Choose a concern to see the type of doctor who usually handles it and who has an opening.</p></div>
        <Link className="button button-primary" to="/care-finder">Open care finder <ArrowRight size={17} /></Link>
      </Reveal>
    </section>

    <Reviews reviews={reviews} demo={meta?.demo} />
    <FAQ />
    <Contact />
    <section className="container home-section closing-cta" aria-labelledby="closing-title">
      <div><span className="eyebrow"><ClipboardCheck size={16} /> Book a visit</span><h2 id="closing-title">Find a time that fits.</h2></div>
      <Link className="button button-primary" to="/doctors">Find a doctor <ArrowUpRight size={17} /></Link>
    </section>
  </div>;
}
