import Modal from "./Modal.jsx";

export default function ConfirmDialog({ open, onClose, onConfirm, title, description, confirmLabel = "Confirm", busy, danger }) {
  return <Modal open={open} onClose={() => { if (!busy) onClose(); }} title={title}>
    <p className="muted">{description}</p>
    <div className="modal-actions">
      <button type="button" className="button button-secondary" onClick={onClose} disabled={busy}>Keep as is</button>
      <button type="button" className={`button ${danger ? "button-danger" : "button-primary"}`} onClick={onConfirm} disabled={busy}>{busy ? "Working…" : confirmLabel}</button>
    </div>
  </Modal>;
}
