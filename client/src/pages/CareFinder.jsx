import { Activity, ArrowRight, Baby, Bone, Brain, CircleHelp, Ear, Eye, Flower2, HeartPulse, Info, Moon, ScanFace, Smile, Stethoscope, Utensils, Wind } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Link } from "react-router-dom";
import DoctorCard from "../components/doctors/DoctorCard.jsx";
import useBookingQuery from "../components/doctors/useBookingQuery.js";
import EmptyState from "../components/ui/EmptyState.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import { errorMessage } from "../lib/api.js";
import { concerns, directoryLink } from "../lib/specialties.js";
import "../components/doctors/booking.css";

const icons = { Activity, Baby, Bone, Brain, Ear, Eye, Flower2, HeartPulse, Moon, ScanFace, Smile, Stethoscope, Utensils, Wind };
const general = "General Physician";

export default function CareFinder() {
  const [concern, setConcern] = useState(null);
  const { data, error, loading, reload } = useBookingQuery(concern ? `/doctors?${new URLSearchParams({ specialization: concern.specialty })}` : null);
  const matching = data?.doctors ?? [];

  return (
    <div className="container booking-page">
      <header className="page-heading booking-heading">
        <div>
          <p className="eyebrow">Care finder</p>
          <h1>Which doctor should I see?</h1>
          <p>Pick a concern to see the relevant speciality and who’s available.</p>
        </div>
        <Link className="button button-secondary" to="/doctors">Browse all doctors <ArrowRight size={17} /></Link>
      </header>

      <aside className="care-notice">
        <Info size={20} aria-hidden="true" />
        <p>This tool offers guidance for choosing a doctor. It doesn’t provide a diagnosis. For an emergency, call your local emergency number.</p>
      </aside>

      <div className="care-grid">
        <section className="panel care-options" aria-labelledby="care-options">
          <h2 id="care-options">What would you like help with?</h2>
          <div className="care-concerns" role="group" aria-label="Health concern">
            {concerns.map((item) => {
              const Icon = icons[item.icon];
              return (
                <button key={item.specialty} type="button" aria-pressed={item === concern} onClick={() => setConcern(item)}>
                  <span className="care-concern-icon"><Icon size={18} aria-hidden="true" /></span>
                  <span>{item.label}</span>
                  <ArrowRight size={15} aria-hidden="true" className="care-concern-arrow" />
                </button>
              );
            })}
          </div>
        </section>
        <section className="care-matches" aria-label="Recommended speciality" aria-busy={loading}>
          <AnimatePresence initial={false} mode="wait">
            {!concern ? (
              <motion.div className="panel care-start" key="start" exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
                <span className="care-start-icon"><CircleHelp size={28} aria-hidden="true" /></span>
                <h2>Start with a concern</h2>
                <p className="muted">Your matching speciality and available doctors will appear here.</p>
              </motion.div>
            ) : (
              <motion.div key={concern.specialty} className="care-result" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                <div className="panel care-result-heading" aria-live="polite">
                  <span className="care-concern-icon"><Stethoscope size={20} aria-hidden="true" /></span>
                  <div>
                    <p className="eyebrow">Suggested speciality</p>
                    <h2>{concern.specialty}</h2>
                    <p className="muted">{concern.label}</p>
                  </div>
                </div>
                {loading ? <Skeleton className="doctor-card-skeleton" /> : error ? (
                  <EmptyState icon={Stethoscope} title="Couldn't load matching doctors" description={errorMessage(error)}>
                    <button type="button" className="button button-secondary" onClick={reload}>Try again</button>
                  </EmptyState>
                ) : matching.length ? (
                  matching.map((doctor, index) => <DoctorCard key={doctor._id} doctor={doctor} index={index} />)
                ) : (
                  <EmptyState
                    icon={Stethoscope}
                    title="No listed doctors in this speciality"
                    description={concern.specialty === general ? "Browse the directory for other doctors." : "A general physician can help you decide where to start."}
                  >
                    <Link className="button button-secondary" to={concern.specialty === general ? "/doctors" : directoryLink(general)}>
                      {concern.specialty === general ? "Browse all doctors" : "Find a general physician"} <ArrowRight size={16} />
                    </Link>
                  </EmptyState>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>
    </div>
  );
}
