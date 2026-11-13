import { config } from "../config/env.js";

export const SLOT_LENGTHS = [15, 20, 30, 45, 60];

export const DEFAULT_AVAILABILITY = {
  days: [1, 2, 3, 4, 5],
  start: "09:00",
  end: "17:00",
  slotMinutes: 30,
};

const pad = (n) => String(n).padStart(2, "0");

export const toMinutes = (time) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

export const fromMinutes = (minutes) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

/** Calendar date (YYYY-MM-DD) in the server's local time zone. */
export const dateKey = (date = new Date()) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const parseDateKey = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};

/** Local date-time at which an appointment begins. */
export const startsAt = (date, time) => {
  const day = parseDateKey(date);
  const minutes = toMinutes(time);
  day.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return day;
};

export const addDays = (date, days) => {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
};

/** Is the date inside the window patients are allowed to book in? */
export function isBookableDate(date, now = new Date()) {
  const today = dateKey(now);
  const last = dateKey(addDays(now, config.bookingWindowDays));
  return date >= today && date <= last;
}

/** Every slot start time a doctor offers on a working day. */
export function slotTimes(availability) {
  const { start, end, slotMinutes } = { ...DEFAULT_AVAILABILITY, ...availability };
  const times = [];
  for (let t = toMinutes(start); t + slotMinutes <= toMinutes(end); t += slotMinutes) {
    times.push(fromMinutes(t));
  }
  return times;
}

/**
 * Slots for one doctor on one date. `taken` holds the times that already
 * have an active appointment. Slots that started in the past are returned
 * too (flagged), so the UI can show the shape of the whole day.
 */
export function buildSlots(availability, date, taken = new Set(), now = new Date()) {
  const merged = { ...DEFAULT_AVAILABILITY, ...availability };
  const weekday = parseDateKey(date).getDay();
  if (!merged.days.includes(weekday) || !isBookableDate(date, now)) return [];

  return slotTimes(merged).map((time) => {
    const past = startsAt(date, time).getTime() <= now.getTime();
    const booked = taken.has(time);
    return { time, available: !past && !booked, booked, past };
  });
}

/** Checks an availability object coming from a client and normalises it. */
export function normaliseAvailability(input = {}) {
  const days = Array.isArray(input.days)
    ? [...new Set(input.days.map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort()
    : DEFAULT_AVAILABILITY.days;
  const start = typeof input.start === "string" ? input.start : DEFAULT_AVAILABILITY.start;
  const end = typeof input.end === "string" ? input.end : DEFAULT_AVAILABILITY.end;
  const slotMinutes = SLOT_LENGTHS.includes(Number(input.slotMinutes))
    ? Number(input.slotMinutes)
    : DEFAULT_AVAILABILITY.slotMinutes;

  const valid = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!valid.test(start) || !valid.test(end)) return { error: "Working hours must be valid times" };
  if (days.length === 0) return { error: "Pick at least one working day" };
  if (toMinutes(end) - toMinutes(start) < slotMinutes) {
    return { error: "Working hours must fit at least one appointment" };
  }
  return { value: { days, start, end, slotMinutes } };
}
