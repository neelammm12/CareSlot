import {
  CalendarCheck2, CalendarDays, ClipboardCheck, Mail, MessageSquareText,
  Star, Stethoscope, UsersRound,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";
import { site } from "../../config/site.js";
import { formatDate } from "../../lib/format.js";
import Skeleton from "../ui/Skeleton.jsx";
import { AdminHeading, AdminLoadError, visitStatuses } from "./AdminShared.jsx";

const figures = [
  { key: "patients", title: "Patients", icon: UsersRound, to: "/dashboard/users" },
  { key: "doctors", title: "Listed doctors", icon: Stethoscope, to: "/dashboard/doctors" },
  { key: "pendingApplications", title: "Pending applications", icon: ClipboardCheck, to: "/dashboard/applications" },
  { key: "openMessages", title: "New messages", icon: Mail, to: "/dashboard/messages" },
  { key: "upcoming", title: "Upcoming visits", icon: CalendarDays, to: "/dashboard/visits" },
  { key: "visits", title: "Total visits", icon: CalendarCheck2, to: "/dashboard/visits" },
  { key: "rating", title: "Average rating", icon: Star },
  { key: "reviews", title: "Patient reviews", icon: MessageSquareText },
];

const countFormat = new Intl.NumberFormat(site.locale);

function OverviewTile({ figure: { key, title, icon: Icon, to }, value }) {
  const Tile = to ? Link : "div";
  const display = key === "rating" && value > 0 ? value.toFixed(1) : countFormat.format(value);
  return (
    <Tile className="panel admin-tile" to={to}>
      <span className="admin-tile-icon"><Icon size={19} aria-hidden="true" /></span>
      <span className="admin-tile-value">{key === "rating" && !value ? "—" : display}</span>
      <span className="admin-tile-title">{title}</span>
    </Tile>
  );
}

function BookingsChart({ days }) {
  const reduced = useReducedMotion();
  if (!days.length) return <p className="muted">No booking data yet.</p>;

  const maximum = Math.max(4, ...days.map(({ count }) => count));
  const interval = Math.ceil(maximum / 4);
  const ticks = Array.from({ length: 5 }, (_, index) => index * interval);
  const base = 170;
  const gridHeight = 146;
  const position = (count) => base - (count / (interval * 4)) * gridHeight;
  const cell = 550 / days.length;
  const center = (index) => 44 + cell * (index + 0.5);
  const dateLabels = [0, Math.floor(days.length / 2), days.length - 1];
  const line = days.map(({ count }, index) => (index ? "L" : "M") + center(index) + " " + position(count)).join(" ");

  return (
    <>
      <svg className="admin-bookings-chart" viewBox="0 0 610 212" aria-hidden="true">
        {ticks.map((count) => (
          <g key={count}>
            <path className="admin-gridline" d={`M44 ${position(count)} H594`} />
            <text className="admin-axis-label" x="35" y={position(count) + 4} textAnchor="end">{count}</text>
          </g>
        ))}
        {days.map(({ date, count }, index) => (
          <motion.rect
            key={date}
            className="admin-booking-bar"
            x={center(index) - 9}
            y={position(count)}
            width="18"
            height={base - position(count)}
            rx="4"
            style={{ transformBox: "fill-box", transformOrigin: "center bottom" }}
            initial={reduced ? false : { scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: index * 0.022 }}
          >
            <title>{formatDate(date)} · {count} {count === 1 ? "booking" : "bookings"}</title>
          </motion.rect>
        ))}
        <motion.path
          className="admin-trend-line"
          d={line}
          initial={reduced ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.9 }}
        />
        {days.map(({ date }, index) => dateLabels.includes(index) && (
          <text key={date} className="admin-axis-label" x={center(index)} y="194"
            textAnchor={index === 0 ? "start" : index === days.length - 1 ? "end" : "middle"}>
            {formatDate(date)}
          </text>
        ))}
      </svg>
      <table className="admin-visually-hidden">
        <caption>Bookings by date</caption>
        <thead><tr><th scope="col">Date</th><th scope="col">Bookings</th></tr></thead>
        <tbody>
          {days.map(({ date, count }) => <tr key={date}><td>{formatDate(date)}</td><td>{count}</td></tr>)}
        </tbody>
      </table>
    </>
  );
}

function StatusChart({ statuses }) {
  const reduced = useReducedMotion();
  const total = Object.values(statuses).reduce((sum, count) => sum + count, 0);
  const segments = Object.entries(visitStatuses).map(([status, label], index, all) => ({
    status,
    label,
    count: statuses[status],
    start: total ? all.slice(0, index).reduce((sum, [previous]) => sum + statuses[previous], 0) / total * 100 : 0,
    width: total ? statuses[status] / total * 100 : 0,
  }));

  return (
    <>
      <svg className="admin-status-chart" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
        <rect className="admin-chart-track" width="100" height="10" />
        {segments.map(({ status, start, width }) => (
          <motion.rect className={`admin-chart-${status}`} key={status} x={start} height="10" width={width}
            initial={reduced ? false : { width: 0 }} whileInView={{ width }} viewport={{ once: true }}
            transition={{ duration: 0.55 }} />
        ))}
      </svg>
      <ul className="admin-status-legend">
        {segments.map(({ status, label, count }) => (
          <li key={status}>
            <span className={`admin-legend-dot admin-chart-${status}`} aria-hidden="true" />
            <span>{label}</span>
            <strong>{countFormat.format(count)}</strong>
          </li>
        ))}
      </ul>
    </>
  );
}

function SpecialityChart({ rows }) {
  const reduced = useReducedMotion();
  if (!rows.length) return <p className="muted">Specialities appear here as visits are booked.</p>;
  const max = Math.max(1, ...rows.map(({ count }) => count));
  return (
    <ul className="admin-speciality-chart">
      {rows.map(({ name, count }, index) => (
        <li key={name}>
          <span>{name}</span>
          <strong>{countFormat.format(count)}</strong>
          <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
            <rect className="admin-chart-track" width="100" height="8" />
            <motion.rect className="admin-speciality-bar" height="8" width={count / max * 100}
              initial={reduced ? false : { width: 0 }}
              whileInView={{ width: count / max * 100 }} viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.035 }} />
          </svg>
        </li>
      ))}
    </ul>
  );
}

export default function AdminOverview({ overview }) {
  const { data, error, reload } = overview;
  return (
    <>
      <AdminHeading title="Overview" description="Booking activity and work that needs your attention." />
      {error && <AdminLoadError message={error} onRetry={reload} />}
      {!error && !data && (
        <div className="admin-tile-grid" aria-label="Loading overview" aria-busy="true">
          {figures.map(({ key }) => <Skeleton key={key} className="admin-tile-skeleton" />)}
        </div>
      )}
      {data && (
        <>
          <div className="admin-tile-grid">
            {figures.map((figure) => <OverviewTile key={figure.key} figure={figure} value={data.totals[figure.key]} />)}
          </div>
          <div className="admin-chart-grid">
            <section className="panel admin-chart-card">
              <h2>Bookings by day</h2>
              <p className="muted">Appointments created over the last 14 days</p>
              <BookingsChart days={data.bookingsByDay} />
            </section>
            <section className="panel admin-chart-card">
              <h2>Visit status</h2>
              <p className="muted">All recorded appointments</p>
              <StatusChart statuses={data.statuses} />
            </section>
            <section className="panel admin-chart-card admin-specialities-card">
              <h2>Most booked specialities</h2>
              <p className="muted">Booked and completed visits</p>
              <SpecialityChart rows={data.topSpecializations} />
            </section>
          </div>
        </>
      )}
    </>
  );
}
