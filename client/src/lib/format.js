import { site } from "../config/site.js";

const fee = new Intl.NumberFormat(site.locale, { style: "currency", currency: site.currency, minimumFractionDigits: 0, maximumFractionDigits: 2 });
const date = new Intl.DateTimeFormat(site.locale, { weekday: "short", day: "numeric", month: "short" });
const time = new Intl.DateTimeFormat(site.locale, { hour: "numeric", minute: "2-digit", hour12: true });
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export const formatFee = (value) => fee.format(value);
export const fullName = (person) => [person?.firstname, person?.lastname].filter(Boolean).join(" ");

export function localDate(value = new Date()) {
  if (typeof value === "string") return value.slice(0, 10);
  const pad = (number) => String(number).padStart(2, "0");
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
}

export function formatDate(value) {
  return value ? date.format(new Date(`${localDate(value)}T12:00:00`)) : "";
}

export function formatTime(value) {
  return value ? time.format(new Date(`2000-01-01T${value.slice(0, 5)}:00`)).toUpperCase() : "";
}

export function relativeTime(value) {
  const seconds = (new Date(value).getTime() - Date.now()) / 1000;
  if (Math.abs(seconds) < 45) return "Just now";
  const units = [[31536000, "year"], [2592000, "month"], [86400, "day"], [3600, "hour"], [60, "minute"]];
  const [scale, unit] = units.find(([scale]) => Math.abs(seconds) >= scale) || units.at(-1);
  return relative.format(Math.round(seconds / scale), unit);
}
