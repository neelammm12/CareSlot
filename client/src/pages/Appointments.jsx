import { ArrowRight, CalendarDays } from "lucide-react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import VisitCard from "../components/appointments/VisitCard.jsx";
import { MoveVisitDialog, ReviewVisitDialog } from "../components/appointments/VisitDialogs.jsx";
import useBookingQuery from "../components/doctors/useBookingQuery.js";
import ConfirmDialog from "../components/ui/ConfirmDialog.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import api, { errorMessage } from "../lib/api.js";
import { formatDate, formatTime } from "../lib/format.js";
import { refreshUnread } from "../store/notifications.js";
import "../components/doctors/booking.css";

const tabs = {
  upcoming: { label: "Upcoming", empty: "No upcoming visits", description: "New bookings will appear here." },
  past: { label: "Past", empty: "No past visits", description: "Completed visits and visits awaiting completion will appear here." },
  cancelled: { label: "Cancelled", empty: "No cancelled visits", description: "Cancelled bookings will appear here." },
};

function updateQuery(params, name, value) {
  const next = new URLSearchParams(params);
  if (value) next.set(name, value);
  else next.delete(name);
  const query = next.toString();
  return query ? `/appointments?${query}` : "/appointments";
}

function getStatus(visit, now) {
  if (visit.status !== "booked") return visit.status;
  return Date.parse(visit.startsAt) <= now ? "awaiting" : "upcoming";
}

function Visits({ tab, params, doctorView }) {
  const dispatch = useDispatch();
  const { data, error, loading, reload } = useBookingQuery(`/appointments?scope=${doctorView ? "doctor" : "patient"}`, { keepPrevious: true });
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(interval);
  }, []);

  const groups = { upcoming: [], past: [], cancelled: [] };
  for (const visit of data?.appointments ?? []) {
    const status = getStatus(visit, now);
    const group = status === "upcoming" || status === "cancelled" ? status : "past";
    groups[group].push({ visit, status });
  }
  const rows = groups[tab];
  if (tab !== "upcoming") rows.reverse();

  function updated(closed) {
    if (closed) setDialog((current) => current === closed ? null : current);
    setNow(Date.now());
    reload();
    dispatch(refreshUnread());
  }

  async function changeVisit(type, visit, closed) {
    if (busy) return;
    setBusy(true);
    try {
      const { data } = await api.put(`/appointments/${visit._id}/${type}`);
      toast.success(data.message);
      updated(closed);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function chooseAction(type, visit) {
    if (type === "complete") changeVisit(type, visit);
    else setDialog({ type, visit });
  }

  const close = () => setDialog(null);

  return (
    <>
      <LayoutGroup id="visit-tabs">
        <nav className="visit-tabs" aria-label="Visit status">
          {Object.entries(tabs).map(([id, info]) => (
            <Link key={id} to={updateQuery(params, "tab", id === "upcoming" ? "" : id)} aria-current={tab === id ? "page" : undefined}>
              {tab === id && <motion.span className="visit-tab-highlight" layoutId="visit-tab" transition={{ duration: 0.2 }} />}
              <span>{info.label}</span><span className="visit-tab-count">{loading && !data ? "–" : groups[id].length}</span>
            </Link>
          ))}
        </nav>
      </LayoutGroup>
      <section className="visit-list" aria-label={`${tabs[tab].label} visits`} aria-busy={loading}>
        {error ? (
          <EmptyState icon={CalendarDays} title="Couldn't load your visits" description={errorMessage(error)}>
            <button className="button button-secondary" type="button" onClick={reload}>Try again</button>
          </EmptyState>
        ) : loading && !data ? (
          [1, 2, 3].map((key) => <Skeleton key={key} className="visit-card-skeleton" />)
        ) : (
          <AnimatePresence initial={false}>
            {rows.map(({ visit, status }) => <VisitCard key={visit._id} visit={visit} status={status} doctorView={doctorView} onAction={chooseAction} busy={busy} />)}
            {!rows.length && !loading && (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <EmptyState icon={CalendarDays} title={tabs[tab].empty} description={tabs[tab].description}>
                  {!doctorView && tab === "upcoming" && <Link className="button button-primary" to="/doctors">Find a doctor <ArrowRight size={17} /></Link>}
                </EmptyState>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </section>
      {dialog?.type === "move" && <MoveVisitDialog visit={dialog.visit} onClose={close} onSaved={() => updated(dialog)} />}
      {dialog?.type === "review" && <ReviewVisitDialog visit={dialog.visit} onClose={close} onSaved={() => updated(dialog)} />}
      <ConfirmDialog
        open={dialog?.type === "cancel"}
        title="Cancel this visit?"
        description={dialog?.type === "cancel" ? `Your visit on ${formatDate(dialog.visit.date)} at ${formatTime(dialog.visit.time)} will be cancelled and the time will open for someone else.` : ""}
        confirmLabel="Cancel visit"
        busy={busy}
        danger
        onClose={close}
        onConfirm={() => changeVisit("cancel", dialog.visit, dialog)}
      />
    </>
  );
}

export default function Appointments() {
  const [params] = useSearchParams();
  const user = useSelector((state) => state.auth.user);
  const doctorView = Boolean(user?.isDoctor) && params.get("view") === "doctor";
  const selectedTab = params.get("tab");
  const tab = Object.hasOwn(tabs, selectedTab) ? selectedTab : "upcoming";
  return (
    <div className="container booking-page">
      <header className="page-heading booking-heading">
        <div>
          <p className="eyebrow">Appointments</p>
          <h1>{doctorView ? "My patients." : "My visits."}</h1>
          <p>{doctorView ? "View appointments with your patients and keep their status up to date." : "See what’s coming up and manage the visits you’ve booked."}</p>
        </div>
        {!doctorView && <Link className="button button-primary" to="/doctors">Find a doctor <ArrowRight size={17} /></Link>}
      </header>
      {user?.isDoctor && (
        <LayoutGroup id="visit-scope">
          <nav className="visit-scope" aria-label="Appointment view">
            {[{ view: "", label: "My visits" }, { view: "doctor", label: "My patients" }].map(({ view, label }) => {
              const active = Boolean(view) === doctorView;
              return (
                <Link key={label} to={updateQuery(params, "view", view)} aria-current={active ? "page" : undefined}>
                  {active && <motion.span className="visit-scope-highlight" layoutId="visit-scope" transition={{ duration: 0.2 }} />}
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </LayoutGroup>
      )}
      <Visits key={doctorView ? "doctor" : "patient"} tab={tab} params={params} doctorView={doctorView} />
    </div>
  );
}
