import { site } from "../config/site.js";
import { fullName } from "./format.js";

const escapeText = (value) => String(value ?? "")
  .replaceAll("\\", "\\\\")
  .replace(/\r\n|\r|\n/g, "\\n")
  .replaceAll(",", "\\,")
  .replaceAll(";", "\\;");

const stamp = (date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
const encoder = new TextEncoder();

function foldLine(line) {
  let folded = "";
  let column = 0;
  for (const char of line) {
    const width = encoder.encode(char).length;
    if (column + width > 75) {
      folded += "\r\n ";
      column = 1;
    }
    folded += char;
    column += width;
  }
  return folded;
}

export function visitCalendar(visit, minutes = 30) {
  // Use UTC only for arithmetic so the calendar times remain floating wall-clock values.
  const start = new Date(`${visit.date}T${visit.time}:00Z`);
  const end = new Date(start.getTime() + minutes * 60_000);
  const doctor = visit.doctor;
  const summary = doctor
    ? `Visit with Dr. ${fullName(doctor)}${doctor.specialization ? ` (${doctor.specialization})` : ""}`
    : "Clinic visit";

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${escapeText(site.name)}//Clinic visits//EN`,
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${visit._id}@${site.name.toLowerCase()}.test`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start).slice(0, -1)}`,
    `DTEND:${stamp(end).slice(0, -1)}`,
    `SUMMARY:${escapeText(summary)}`,
    `LOCATION:${escapeText(doctor?.clinic)}`,
    `DESCRIPTION:${escapeText(visit.reason)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].map(foldLine).join("\r\n");
}

export function downloadVisit(visit, minutes) {
  const calendar = new Blob([visitCalendar(visit, minutes)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(calendar);
  const link = document.createElement("a");
  link.href = url;
  link.download = `clinic-visit-${visit.date}.ics`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
