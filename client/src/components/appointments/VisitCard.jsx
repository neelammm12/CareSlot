import { CalendarPlus, Check, Clock3, MapPin, Star } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/api.js";
import { formatDate, formatTime, fullName, localDate } from "../../lib/format.js";
import { downloadVisit } from "../../lib/ics.js";
import Avatar from "../ui/Avatar.jsx";

const month = new Intl.DateTimeFormat("en", { month: "short" });

const statuses = {
  upcoming: ["Upcoming", "amber"],
  awaiting: ["Awaiting completion", "amber"],
  completed: ["Completed", "success"],
  cancelled: ["Cancelled", "cancelled"],
};

export default function VisitCard({ visit, status, doctorView, onAction, busy }) {
  const person = doctorView ? visit.patient : visit.doctor;
  const name = person ? `${doctorView ? "" : "Dr. "}${fullName(person)}` : doctorView ? "Former patient" : "Doctor unavailable";
  const canManage = visit.status === "booked";
  const [calendarBusy, setCalendarBusy] = useState(false);
  const [statusLabel, statusStyle] = statuses[status];
  const date = new Date(`${visit.date}T12:00:00`);

  async function calendar() {
    setCalendarBusy(true);
    try {
      const { data } = visit.doctor?._id ? await api.get(`/doctors/${visit.doctor._id}`) : {};
      downloadVisit(visit, data?.doctor.availability.slotMinutes);
    } catch {
      downloadVisit(visit);
    } finally {
      setCalendarBusy(false);
    }
  }

  return (
    <motion.article className="panel visit-card" layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
      <div className="visit-date-tile" aria-hidden="true"><strong>{date.getDate()}</strong><span>{month.format(date)}</span></div>
      <div className="visit-card-content">
        <div className="visit-card-top">
          <div className="visit-person">
            <Avatar name={name} src={person?.pic} size={44} />
            <div>
              <h2>{!doctorView && visit.doctor?._id ? <Link to={`/doctors/${visit.doctor._id}`}>{name}</Link> : name}</h2>
              {visit.doctor?.specialization && <p className="booking-specialty">{visit.doctor.specialization}</p>}
            </div>
          </div>
          <span className={`visit-status visit-status-${statusStyle}`}>{statusLabel}</span>
        </div>
        <div className="visit-details">
          <span><Clock3 size={16} /> <time dateTime={`${visit.date}T${visit.time}`}>{formatDate(visit.date)} at {formatTime(visit.time)}</time></span>
          {visit.doctor?.clinic && <span><MapPin size={16} /> {visit.doctor.clinic}</span>}
        </div>
        {visit.reason && <p className="visit-reason"><strong>Reason for visit</strong> {visit.reason}</p>}
        {!doctorView && visit.reviewed && <p className="visit-reviewed"><Check size={16} /> Review posted</p>}
        {visit.cancelledBy && <p className="visit-reviewed">Cancelled by {visit.cancelledBy === "admin" ? "an administrator" : `the ${visit.cancelledBy}`}</p>}
      </div>
      {(canManage || (!doctorView && visit.status === "completed" && !visit.reviewed)) && (
        <div className="visit-actions">
          {!doctorView && status === "upcoming" && <button className="button button-secondary" type="button" disabled={calendarBusy || busy} onClick={calendar}><CalendarPlus size={16} /> {calendarBusy ? "Preparing…" : "Add to calendar"}</button>}
          {!doctorView && canManage && visit.doctor?._id && <button className="button button-secondary" type="button" disabled={busy} onClick={() => onAction("move", visit)}>Reschedule</button>}
          {doctorView && canManage && visit.date <= localDate() && <button className="button button-primary" type="button" disabled={busy} onClick={() => onAction("complete", visit)}><Check size={16} /> Mark complete</button>}
          {canManage && <button className="button button-quiet visit-cancel-button" type="button" disabled={busy} onClick={() => onAction("cancel", visit)}>Cancel visit</button>}
          {!doctorView && visit.status === "completed" && !visit.reviewed && <button className="button button-primary" type="button" disabled={busy} onClick={() => onAction("review", visit)}><Star size={16} /> Leave a review</button>}
        </div>
      )}
    </motion.article>
  );
}
