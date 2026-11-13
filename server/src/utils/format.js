import { parseDateKey } from "./schedule.js";

const DAY = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });

/** "Tue, 12 Nov" */
export const prettyDate = (dateKey) => DAY.format(parseDateKey(dateKey));

/** "4:30 PM" */
export function prettyTime(time) {
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

export const fullName = (user) => `${user.firstname} ${user.lastname}`.trim();
