import { ArrowLeft, BriefcaseMedical, CalendarDays, Clock3, Languages, MapPin, Star } from "lucide-react";
import { useSelector } from "react-redux";
import { Link, useParams } from "react-router-dom";
import BookingPanel from "../components/doctors/BookingPanel.jsx";
import FavoriteButton from "../components/doctors/FavoriteButton.jsx";
import useBookingQuery from "../components/doctors/useBookingQuery.js";
import Avatar from "../components/ui/Avatar.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import { errorMessage } from "../lib/api.js";
import { formatDate, formatFee, formatTime, fullName } from "../lib/format.js";
import "../components/doctors/booking.css";

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function Reviews({ doctor, reviews }) {
  return (
    <section className="panel doctor-profile-section" aria-labelledby="reviews-title">
      <h2 id="reviews-title">Patient reviews</h2>
      {reviews.length === 0 ? <p className="muted">This doctor hasn’t received a review yet.</p> : (
        <>
          <div className="doctor-review-summary">
            <div>
              <div className="doctor-review-score"><Star size={22} fill="currentColor" /> <strong>{doctor.ratingAvg.toFixed(1)}</strong></div>
              <p className="muted">{doctor.ratingCount} {doctor.ratingCount === 1 ? "review" : "reviews"}</p>
              {doctor.ratingCount > reviews.length && <p className="muted">Breakdown of the {reviews.length} most recent</p>}
            </div>
            <ul className="doctor-rating-bars" aria-label="Rating breakdown">
              {[5, 4, 3, 2, 1].map((stars) => {
                const count = reviews.filter(({ rating }) => rating === stars).length;
                return (
                  <li key={stars} aria-label={`${stars} stars, ${count} ${count === 1 ? "review" : "reviews"}`}>
                    <span>{stars}</span>
                    <span className="doctor-rating-track" aria-hidden="true"><span style={{ width: `${count / reviews.length * 100}%` }} /></span>
                    <span>{count}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="doctor-review-list">
            {reviews.map((review) => (
              <article key={review._id}>
                <div className="doctor-review-meta">
                  <Avatar name={review.patient.name} src={review.patient.pic} size={40} />
                  <div>
                    <strong>{review.patient.name}</strong>
                    <p className="muted">{formatDate(review.createdAt)}</p>
                  </div>
                  <span className="booking-rating" aria-label={`${review.rating} out of 5 stars`}>
                    <Star size={15} fill="currentColor" aria-hidden="true" /> {review.rating}
                  </span>
                </div>
                {review.comment && <p>{review.comment}</p>}
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default function DoctorProfile() {
  const { id } = useParams();
  const userId = useSelector((state) => state.auth.user?._id);
  const { data, loading, error, reload } = useBookingQuery(`/doctors/${encodeURIComponent(id)}`);
  const doctor = data?.doctor;
  const name = doctor && `Dr. ${fullName(doctor.user)}`;
  const unavailable = [400, 404].includes(error?.response?.status);

  return (
    <div className="container booking-page doctor-profile">
      <Link className="booking-back" to="/doctors"><ArrowLeft size={17} /> All doctors</Link>
      {loading ? (
        <div className="doctor-profile-grid" aria-label="Loading doctor profile" aria-busy="true">
          <Skeleton className="doctor-profile-skeleton" />
          <Skeleton className="doctor-profile-skeleton" />
        </div>
      ) : error ? (
        <EmptyState icon={BriefcaseMedical} title={unavailable ? "Doctor unavailable" : "Couldn't load this doctor"} description={errorMessage(error)}>
          {unavailable
            ? <Link className="button button-primary" to="/doctors">Find another doctor</Link>
            : <button type="button" className="button button-secondary" onClick={reload}>Try again</button>}
        </EmptyState>
      ) : doctor && (
        <div className="doctor-profile-grid">
          <div className="doctor-profile-main">
            <header className="panel doctor-profile-hero">
              <div className="doctor-profile-person">
                <Avatar name={name} src={doctor.user.pic} size={100} />
                <FavoriteButton doctor={doctor} label />
              </div>
              <p className="eyebrow">{doctor.specialization}</p>
              <h1>{name}</h1>
              {doctor.qualifications && <p className="doctor-profile-qualifications">{doctor.qualifications}</p>}
              <div className="doctor-profile-highlights">
                <span className="booking-rating">
                  <Star size={16} fill="currentColor" aria-hidden="true" />
                  {doctor.ratingCount ? <><strong>{doctor.ratingAvg.toFixed(1)}</strong> <span className="muted">({doctor.ratingCount} {doctor.ratingCount === 1 ? "review" : "reviews"})</span></> : <span className="muted">No reviews yet</span>}
                </span>
                <span><BriefcaseMedical size={16} /> {doctor.experience} {doctor.experience === 1 ? "year" : "years"} experience</span>
                <span><strong>{formatFee(doctor.fees)}</strong> / visit</span>
              </div>
              {doctor.user._id !== userId && <a className="button button-primary doctor-mobile-book" href="#book">Book a visit <CalendarDays size={17} /></a>}
            </header>
            <section className="panel doctor-profile-section" aria-labelledby="about-doctor">
              <h2 id="about-doctor">About the doctor</h2>
              <p className="doctor-about">{doctor.about || "This doctor hasn’t added a bio yet."}</p>
              {(doctor.clinic || doctor.languages?.length > 0) && (
                <dl className="doctor-info-list">
                  {doctor.clinic && (
                    <div>
                      <MapPin size={19} aria-hidden="true" />
                      <div><dt>Clinic</dt><dd>{doctor.clinic}</dd></div>
                    </div>
                  )}
                  {doctor.languages?.length > 0 && (
                    <div>
                      <Languages size={19} aria-hidden="true" />
                      <div><dt>Languages</dt><dd>{doctor.languages.join(", ")}</dd></div>
                    </div>
                  )}
                </dl>
              )}
            </section>
            <section className="panel doctor-profile-section" aria-labelledby="working-hours">
              <h2 id="working-hours">Clinic hours</h2>
              <ul className="doctor-working-days" aria-label="Working days">
                {[1, 2, 3, 4, 5, 6, 0].map((day) => (
                  <li key={day} className={doctor.availability.days.includes(day) ? "working-day" : "day-off"}>
                    {weekdays[day]}<span className="sr-only">{doctor.availability.days.includes(day) ? ", working day" : ", day off"}</span>
                  </li>
                ))}
              </ul>
              <p className="doctor-hours"><Clock3 size={17} /> {formatTime(doctor.availability.start)} – {formatTime(doctor.availability.end)} <span className="muted">· {doctor.availability.slotMinutes} min visits</span></p>
            </section>
          </div>
          <BookingPanel key={id} doctor={doctor} />
          <div className="doctor-profile-reviews"><Reviews doctor={doctor} reviews={data.reviews} /></div>
        </div>
      )}
    </div>
  );
}
