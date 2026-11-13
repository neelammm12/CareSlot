import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ArrowRight, CalendarDays, CircleCheck, Clock3, ListChecks, Stethoscope } from "lucide-react";
import { toast } from "sonner";
import PracticeForm, { PracticeSummary } from "../components/account/PracticeForm.jsx";
import api from "../lib/api.js";
import { setSession } from "../store/auth.js";
import { refreshUnread } from "../store/notifications.js";
import "../components/account/account.css";

export default function Apply() {
  const { user, doctor } = useSelector((state) => state.auth);
  const dispatch = useDispatch();

  async function apply(practice) {
    const { data } = await api.post("/doctors/apply", practice);
    dispatch(setSession(data));
    dispatch(refreshUnread());
    toast.success("Application submitted");
  }

  const approved = user.isDoctor || user.status === "accepted";
  const pending = user.status === "pending";

  return (
    <section className="container account-page">
      <header className="account-heading">
        <h1>List your practice</h1>
        <p>Set your hours and let patients book a visit online.</p>
      </header>
      <div className="account-apply-grid">
        <div className="panel account-section">
          {approved || pending ? (
            <>
              <header className="account-section-heading">
                <div>
                  <span className={`account-state ${approved ? "account-state-approved" : "account-state-pending"}`}>
                    {approved ? <CircleCheck size={15} aria-hidden="true" /> : <Clock3 size={15} aria-hidden="true" />}
                    {approved ? "Approved" : "Under review"}
                  </span>
                  <h2>{approved ? "Your practice is listed" : "Your application is under review"}</h2>
                  <p>{approved ? "Patients can now find your practice and book visits." : "An administrator will review your application. We’ll send you a notification when they make a decision."}</p>
                </div>
              </header>
              {doctor && <PracticeSummary doctor={doctor} />}
              {approved && <Link className="button button-primary account-apply-link" to="/profile?tab=practice">Practice settings <ArrowRight size={17} aria-hidden="true" /></Link>}
            </>
          ) : (
            <>
              <header className="account-section-heading">
                <div>
                  <h2>Practice application</h2>
                  <p>Tell us where you see patients and when you’re available.</p>
                </div>
              </header>
              {user.status === "rejected" && (
                <p className="account-apply-note">Your previous application was declined. You can submit a new application below.</p>
              )}
              <PracticeForm onSave={apply} submitLabel="Submit application" />
            </>
          )}
        </div>
        <aside className="panel account-apply-aside">
          <h2>How listing works</h2>
          <ul>
            <li>
              <Stethoscope size={19} aria-hidden="true" />
              <div><strong>Describe your practice</strong><p>Patients see your speciality, qualifications, clinic and consultation fee.</p></div>
            </li>
            <li>
              <ListChecks size={19} aria-hidden="true" />
              <div><strong>Wait for approval</strong><p>An administrator reviews each application before it appears in the directory.</p></div>
            </li>
            <li>
              <CalendarDays size={19} aria-hidden="true" />
              <div><strong>Start taking bookings</strong><p>Set the days and times patients can book. You can update them in your profile.</p></div>
            </li>
          </ul>
        </aside>
      </div>
    </section>
  );
}
