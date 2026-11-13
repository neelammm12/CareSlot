import { ArrowRight, CalendarDays, CalendarPlus, Clock3, MapPin } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation } from "react-router-dom";
import api, { errorMessage } from "../../lib/api.js";
import { formatDate, formatFee, formatTime, fullName } from "../../lib/format.js";
import { downloadVisit } from "../../lib/ics.js";
import { refreshUnread } from "../../store/notifications.js";
import SlotPicker, { firstSelection } from "./SlotPicker.jsx";

function BookingSuccess({ visit, doctor }) {
  return (
    <motion.section
      className="panel booking-panel booking-success"
      id="book"
      key="confirmation"
      aria-labelledby="booking-confirmation"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
    >
      <div className="booking-success-mark">
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <motion.path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.38 }} />
        </svg>
      </div>
      <div role="status">
        <h2 id="booking-confirmation">You're booked.</h2>
        <p className="muted">Your visit with Dr. {fullName(doctor.user)} is confirmed.</p>
      </div>
      <ul className="booking-success-details">
        <li><CalendarDays size={17} /> {formatDate(visit.date)} at {formatTime(visit.time)}</li>
        <li><Clock3 size={17} /> {doctor.availability.slotMinutes} minutes</li>
        {doctor.clinic && <li><MapPin size={17} /> {doctor.clinic}</li>}
      </ul>
      <button type="button" className="button button-secondary" onClick={() => downloadVisit(visit, doctor.availability.slotMinutes)}>
        <CalendarPlus size={18} /> Add to calendar
      </button>
      <Link className="button button-primary" to="/appointments">See my visits <ArrowRight size={17} /></Link>
    </motion.section>
  );
}

export default function BookingPanel({ doctor }) {
  const { pathname, search, hash } = useLocation();
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const [selection, setSelection] = useState(() => firstSelection(doctor));
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [visit, setVisit] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const ownPractice = doctor.user._id === user?._id;

  async function confirm(event) {
    event.preventDefault();
    if (busy || !user || !selection.time || ownPractice) return;
    setError("");
    setBusy(true);
    try {
      const { data } = await api.post("/appointments", { doctorId: doctor._id, ...selection, reason: reason.trim() });
      setVisit(data.appointment);
      dispatch(refreshUnread());
    } catch (error) {
      setError(errorMessage(error));
      if (error.response?.status === 409) {
        setSelection((current) => ({ ...current, time: "" }));
        setRefreshKey((value) => value + 1);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="booking-panel-aside">
      <AnimatePresence mode="wait" initial={false}>
        {visit ? <BookingSuccess key="confirmed" visit={visit} doctor={doctor} /> : (
          <motion.section key="picker" className="panel booking-panel" id="book" aria-labelledby="book-title" exit={{ opacity: 0 }} transition={{ duration: 0.13 }}>
            <div className="booking-panel-heading">
              <div>
                <h2 id="book-title">Book a visit</h2>
                <p className="muted">{doctor.availability.slotMinutes} min · In person</p>
              </div>
              <strong>{formatFee(doctor.fees)}</strong>
            </div>
            {ownPractice ? (
              <p className="slot-empty">This is your practice. <Link to="/profile?tab=practice">Manage your availability in your profile.</Link></p>
            ) : (
              <form onSubmit={confirm} className="booking-form">
                <SlotPicker doctor={doctor} selection={selection} onChange={setSelection} refreshKey={refreshKey} disabled={busy} />
                {user && (
                  <label className="field">
                    <span>Reason for visit <span className="muted">(optional)</span></span>
                    <textarea className="input" rows={2} maxLength={400} placeholder="What would you like to discuss?" value={reason} disabled={busy} onChange={(event) => setReason(event.target.value)} />
                  </label>
                )}
                {error && <p className="booking-error" role="alert">{error}</p>}
                {user ? (
                  <button type="submit" className="button button-primary" disabled={busy || !selection.time}>
                    {busy ? "Confirming…" : "Confirm booking"} <ArrowRight size={17} aria-hidden="true" />
                  </button>
                ) : (
                  <Link className="button button-primary" to={`/login?${new URLSearchParams({ next: pathname + search + hash })}`}>
                    Sign in to book <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                )}
                <p className="booking-panel-note">Times are shown in the clinic’s local time.</p>
              </form>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </aside>
  );
}
