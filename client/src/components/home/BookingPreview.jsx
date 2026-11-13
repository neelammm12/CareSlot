import { useEffect, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useInView, useReducedMotion } from "motion/react";
import { ArrowRight, CalendarDays, Check, Clock3, MapPin, MousePointer2 } from "lucide-react";
import Avatar from "../ui/Avatar.jsx";
import { formatFee, fullName } from "../../lib/format.js";

const dates = [["Mon", "16"], ["Tue", "17"], ["Wed", "18"], ["Thu", "19"], ["Fri", "20"]];
const times = ["9:00 AM", "9:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM"];

export default function BookingPreview({ doctor }) {
  const ref = useRef(null);
  const inView = useInView(ref, { amount: .35 });
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const stage = reduced ? 3 : step;
  const doctorName = doctor ? `Dr. ${fullName(doctor.user)}` : "Doctor consultation";
  const clinic = doctor?.clinic || "At the clinic";

  useEffect(() => {
    if (!inView || reduced) return;
    const timer = setTimeout(() => setStep((current) => (current + 1) % 4), [1350, 1200, 1500, 4000][step]);
    return () => clearTimeout(timer);
  }, [inView, reduced, step]);

  return <div className="booking-demo" ref={ref} aria-label="A preview of choosing and confirming a visit time">
    <div className="demo-caption"><span><i /> Booking preview</span></div>
    <div className="demo-body" aria-hidden="true">
      <div className="demo-practice">
        <Avatar name={doctorName} src={doctor?.user.pic} size={48} />
        <div><strong>{doctorName}</strong><small>{doctor?.specialization || "In-person visit"}</small></div>
        {doctor && <span className="demo-fee">{formatFee(doctor.fees)} <small>/ visit</small></span>}
      </div>
      <div className="demo-stage">
        <AnimatePresence mode="wait" initial={false}>
          {stage === 3 ? <motion.div className="demo-success" key="booked" initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <span className="demo-check"><svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><motion.path d="m5 12 5 5L20 7" initial={{ pathLength: reduced ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : .45 }} /></svg></span>
            <strong>You’re booked</strong>
            <span>Tuesday, 17 November · 10:00 AM</span>
            <span><MapPin size={13} /> {clinic}</span>
          </motion.div> : <motion.div key="pick" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <LayoutGroup>
              <div className="demo-label"><CalendarDays size={15} /> Select a day <span>November</span></div>
              <div className="demo-days">{dates.map(([day, date], index) => <div key={date} className={stage >= 1 && index === 1 ? "demo-active" : ""}>
                {stage >= 1 && index === 1 && <motion.i layoutId="demo-day" />}
                <span>{day}</span><b>{date}</b>
              </div>)}</div>
              <div className="demo-label"><Clock3 size={15} /> Available times</div>
              <div className="demo-times">{times.map((time, index) => <div key={time} className={stage >= 2 && index === 2 ? "demo-active" : ""}>
                {stage >= 2 && index === 2 && <motion.i layoutId="demo-time" />}
                <span>{time}</span>
              </div>)}</div>
            </LayoutGroup>
            <div className="demo-confirm">Confirm booking <ArrowRight size={15} /></div>
            {!reduced && <motion.span className="demo-pointer" initial={false} animate={{ left: ["18%", "81%", "66%"][stage], top: ["30%", "62%", "96%"][stage] }} transition={{ type: "spring", stiffness: 140, damping: 20 }}>
              <MousePointer2 size={19} fill="currentColor" />
            </motion.span>}
          </motion.div>}
        </AnimatePresence>
      </div>
    </div>
    <div className="demo-footer"><span><Check size={14} /> Instant confirmation</span><span>Local clinic time</span></div>
  </div>;
}
