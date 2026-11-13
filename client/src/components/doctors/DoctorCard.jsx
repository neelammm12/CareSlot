import { ArrowUpRight, BriefcaseMedical, Clock3, MapPin, Star } from "lucide-react";
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { formatDate, formatFee, formatTime, fullName, localDate } from "../../lib/format.js";
import Avatar from "../ui/Avatar.jsx";
import FavoriteButton from "./FavoriteButton.jsx";

export default function DoctorCard({ doctor, index = 0 }) {
  const name = `Dr. ${fullName(doctor.user)}`;
  const next = doctor.nextSlot;
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 9 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      whileHover={{ y: -3 }}
      transition={{ duration: 0.22, delay: Math.min(index, 5) * 0.035 }}
      className="panel doctor-card"
    >
      <div className="doctor-card-person">
        <Avatar name={name} src={doctor.user.pic} size={64} />
        <FavoriteButton doctor={doctor} />
      </div>
      <div>
        <h2><Link to={`/doctors/${doctor._id}`}>{name}</Link></h2>
        <p className="booking-specialty">{doctor.specialization}</p>
      </div>
      <div className="doctor-card-details">
        <span className="booking-rating">
          <Star size={15} fill="currentColor" aria-hidden="true" />
          {doctor.ratingCount ? <><strong>{doctor.ratingAvg.toFixed(1)}</strong><span className="muted">({doctor.ratingCount})</span></> : <span className="muted">No reviews yet</span>}
        </span>
        <span><BriefcaseMedical size={15} aria-hidden="true" />{doctor.experience} {doctor.experience === 1 ? "year" : "years"} experience</span>
        {doctor.clinic && <span className="doctor-card-clinic"><MapPin size={15} aria-hidden="true" />{doctor.clinic}</span>}
      </div>
      <div className="doctor-card-next">
        <Clock3 size={15} aria-hidden="true" />
        {next
          ? <span><strong>Next available</strong> · {next.date === localDate() ? "Today" : formatDate(next.date)} at {formatTime(next.time)}</span>
          : <span>No upcoming times listed</span>}
      </div>
      <div className="doctor-card-bottom">
        <div><strong>{formatFee(doctor.fees)}</strong><span className="muted"> / visit</span></div>
        <Link className="button button-secondary" to={`/doctors/${doctor._id}`} aria-label={`View profile for ${name}`}>
          View profile <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </motion.article>
  );
}
