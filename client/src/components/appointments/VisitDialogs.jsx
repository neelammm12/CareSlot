import { CalendarDays, Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import api, { errorMessage } from "../../lib/api.js";
import { formatDate, formatTime, fullName } from "../../lib/format.js";
import SlotPicker, { firstSelection } from "../doctors/SlotPicker.jsx";
import useBookingQuery from "../doctors/useBookingQuery.js";
import Modal from "../ui/Modal.jsx";
import Skeleton from "../ui/Skeleton.jsx";

function MoveForm({ visit, doctor, onClose, onSaved }) {
  const [selection, setSelection] = useState(() => firstSelection(doctor));
  const [refreshKey, setRefreshKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(event) {
    event.preventDefault();
    if (busy || !selection.time) return;
    setError("");
    setBusy(true);
    try {
      const { data } = await api.put(`/appointments/${visit._id}/reschedule`, selection);
      toast.success(data.message);
      onSaved();
    } catch (error) {
      setError(errorMessage(error));
      if (error.response?.status === 409) {
        setSelection((value) => ({ ...value, time: "" }));
        setRefreshKey((value) => value + 1);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="visit-dialog-form" onSubmit={save}>
      <p className="visit-original"><CalendarDays size={17} /> Current visit: {formatDate(visit.date)} at {formatTime(visit.time)}</p>
      <SlotPicker doctor={doctor} selection={selection} onChange={setSelection} refreshKey={refreshKey} disabled={busy} />
      {error && <p className="booking-error" role="alert">{error}</p>}
      <div className="visit-dialog-actions">
        <button type="button" className="button button-secondary" onClick={onClose} disabled={busy}>Keep current time</button>
        <button type="submit" className="button button-primary" disabled={!selection.time || busy}>{busy ? "Saving…" : "Confirm new time"}</button>
      </div>
    </form>
  );
}

export function MoveVisitDialog({ visit, onClose, onSaved }) {
  const { data, error, loading, reload } = useBookingQuery(`/doctors/${visit.doctor._id}`);
  return (
    <Modal open onClose={onClose} title="Reschedule visit">
      {loading ? <Skeleton className="move-visit-skeleton" /> : error ? (
        <p className="booking-error" role="alert">{errorMessage(error)} <button type="button" className="booking-text-button" onClick={reload}>Retry</button></p>
      ) : <MoveForm visit={visit} doctor={data.doctor} onClose={onClose} onSaved={onSaved} />}
    </Modal>
  );
}

export function ReviewVisitDialog({ visit, onClose, onSaved }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(event) {
    event.preventDefault();
    if (busy || rating === 0) return;
    setError("");
    setBusy(true);
    try {
      await api.post("/reviews", { appointmentId: visit._id, rating, comment: comment.trim() });
      toast.success("Review posted");
      onSaved();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title="Leave a review">
      <form className="visit-dialog-form" onSubmit={save}>
        {visit.doctor && <p className="muted">How was your visit with Dr. {fullName(visit.doctor)}?</p>}
        <fieldset className="review-fieldset">
          <legend>Rating</legend>
          <div className="review-stars">
            {[1, 2, 3, 4, 5].map((value) => (
              <label key={value} className={value <= rating ? "rated" : ""}>
                <input className="sr-only" type="radio" name="rating" value={value} checked={rating === value} disabled={busy} onChange={() => setRating(value)} />
                <Star size={24} fill={value <= rating ? "currentColor" : "none"} aria-hidden="true" />
                <span className="sr-only">{value} {value === 1 ? "star" : "stars"}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="field">
          <span>Comment <span className="muted">(optional)</span></span>
          <textarea className="input" maxLength={600} rows={4} placeholder="What would you share with another patient?" value={comment} disabled={busy} onChange={(event) => setComment(event.target.value)} />
        </label>
        {error && <p className="booking-error" role="alert">{error}</p>}
        <div className="visit-dialog-actions">
          <button type="button" className="button button-secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="button button-primary" disabled={!rating || busy}>{busy ? "Posting…" : "Post review"}</button>
        </div>
      </form>
    </Modal>
  );
}
