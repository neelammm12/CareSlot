import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useId, useState } from "react";
import { errorMessage } from "../../lib/api.js";
import { formatDate, formatTime, localDate } from "../../lib/format.js";
import Skeleton from "../ui/Skeleton.jsx";
import useBookingQuery from "./useBookingQuery.js";

const weekday = new Intl.DateTimeFormat("en", { weekday: "short" });
const monthDay = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });

function calendarDays() {
  const now = new Date();
  now.setHours(12, 0, 0, 0);
  return Array.from({ length: 14 }, (_, offset) => {
    const day = new Date(now);
    day.setDate(day.getDate() + offset);
    return { key: localDate(day), day };
  });
}

export function firstSelection(doctor) {
  const dates = calendarDays();
  const next = dates.find(({ key }) => key === doctor.nextSlot?.date);
  const workingDay = dates.find(({ day }) => doctor.availability?.days.includes(day.getDay()));
  return { date: next?.key ?? workingDay?.key ?? dates[0].key, time: "" };
}

function timesByPeriod(slots) {
  return [
    { title: "Morning", slots: slots.filter(({ time }) => time < "12:00") },
    { title: "Afternoon", slots: slots.filter(({ time }) => time >= "12:00" && time < "17:00") },
    { title: "Evening", slots: slots.filter(({ time }) => time >= "17:00") },
  ].filter(({ slots: period }) => period.length);
}

export default function SlotPicker({ doctor, selection, onChange, refreshKey, disabled = false }) {
  const { date, time } = selection;
  const dates = calendarDays();
  const [week, setWeek] = useState(() => dates.findIndex(({ key }) => key === date) >= 7 ? 1 : 0);
  const datesInWeek = dates.slice(week * 7, week * 7 + 7);
  const { data, error, loading, reload } = useBookingQuery(date ? `/doctors/${doctor._id}/slots?date=${date}` : null, { refreshKey });
  const slots = data?.slots ?? [];
  const id = useId();

  return (
    <LayoutGroup id={id}>
      <div className="slot-picker">
        <div className="slot-section-heading">
          <h3>Choose a date</h3>
          <div className="slot-week-controls">
            <button type="button" aria-label="Previous 7 days" onClick={() => setWeek(0)} disabled={!week || disabled}>
              <ChevronLeft size={17} aria-hidden="true" />
            </button>
            <button type="button" aria-label="Next 7 days" onClick={() => setWeek(1)} disabled={week === 1 || disabled}>
              <ChevronRight size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
        <p className="slot-range">{monthDay.format(datesInWeek[0].day)} – {monthDay.format(datesInWeek[6].day)}</p>
        <div className="slot-date-grid" role="group" aria-label="Visit date">
          {datesInWeek.map(({ key, day }) => {
            const open = doctor.availability?.days.includes(day.getDay());
            const active = key === date;
            return (
              <button
                type="button"
                key={key}
                disabled={!open || disabled}
                aria-label={`${formatDate(key)}${open ? "" : ", day off"}`}
                aria-pressed={active}
                onClick={() => !active && onChange({ date: key, time: "" })}
              >
                {active && <motion.span className="slot-highlight" layoutId="date" transition={{ duration: 0.2 }} />}
                <span>{weekday.format(day)}</span>
                <strong>{day.getDate()}</strong>
              </button>
            );
          })}
        </div>
        <div className="slot-section-heading slot-time-heading">
          <h3>Choose a time</h3>
          <span className="slot-range">{formatDate(date)}</span>
        </div>
        <div className="slot-time-content" aria-busy={loading}>
          {loading ? (
            <div className="slot-time-grid" aria-label="Loading times">
              {[1, 2, 3, 4, 5, 6].map((key) => <Skeleton key={key} className="slot-skeleton" />)}
            </div>
          ) : error ? (
            <p className="booking-error" role="alert">{errorMessage(error)} <button type="button" className="booking-text-button" onClick={reload}>Retry</button></p>
          ) : slots.length === 0 ? (
            <p className="slot-empty" role="status">No appointments on this day. Choose another date.</p>
          ) : (
            <>
              {!slots.some(({ available }) => available) && <p className="slot-empty" role="status">All times are unavailable on this day.</p>}
              <AnimatePresence initial={false} mode="wait">
                <motion.div key={date} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
                  {timesByPeriod(slots).map(({ title, slots: period }) => (
                    <div key={title} className="slot-time-group">
                      <h4>{title}</h4>
                      <div className="slot-time-grid" role="group" aria-label={`${title} times`}>
                        {period.map((slot, index) => (
                          <motion.button
                            type="button"
                            key={slot.time}
                            disabled={!slot.available || disabled}
                            aria-pressed={slot.time === time}
                            aria-label={`${formatTime(slot.time)}${slot.booked ? ", booked" : slot.past ? ", passed" : ""}`}
                            title={slot.booked ? "Booked" : slot.past ? "Time passed" : undefined}
                            initial={{ opacity: 0, y: 3 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.12, delay: Math.min(index, 7) * 0.016 }}
                            onClick={() => onChange({ date, time: slot.time })}
                          >
                            {slot.time === time && <motion.span className="slot-highlight" layoutId="time" transition={{ duration: 0.18 }} />}
                            <span>{formatTime(slot.time)}</span>
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  ))}
                </motion.div>
              </AnimatePresence>
            </>
          )}
        </div>
      </div>
    </LayoutGroup>
  );
}
