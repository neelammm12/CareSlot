import { AlertCircle } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Avatar from "../ui/Avatar.jsx";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import Skeleton from "../ui/Skeleton.jsx";
import { fullName } from "../../lib/format.js";

export const visitStatuses = { booked: "Booked", completed: "Completed", cancelled: "Cancelled" };

export function AdminHeading({ title, description, children }) {
  return (
    <header className="admin-heading">
      <div>
        <p className="eyebrow">Admin console</p>
        <h1>{title}</h1>
        <p className="muted">{description}</p>
      </div>
      {children}
    </header>
  );
}

export function AdminLoadError({ message, onRetry }) {
  return (
    <div className="panel admin-load-error">
      <p role="alert"><AlertCircle size={18} aria-hidden="true" />{message}</p>
      <button type="button" className="button button-secondary" onClick={onRetry}>Retry</button>
    </div>
  );
}

export function AdminList({ resource, items, empty, children }) {
  if (resource.error) return <AdminLoadError message={resource.error} onRetry={resource.reload} />;
  if (!resource.data) {
    return (
      <div className="panel admin-list-loading" aria-label="Loading records" aria-busy="true">
        {[0, 1, 2, 3].map((row) => <Skeleton key={row} className="admin-row-skeleton" />)}
      </div>
    );
  }
  if (!items?.length) return <EmptyState {...empty} />;
  return children;
}

export function AdminTable({ title, columns, items }) {
  return (
    <div className="panel admin-table-panel">
      <table className="admin-table" role="table">
        <caption className="admin-visually-hidden">{title}</caption>
        <thead role="rowgroup">
          <tr role="row">
            {columns.map(({ key, label }) => <th role="columnheader" key={key} scope="col">{label}</th>)}
          </tr>
        </thead>
        <tbody role="rowgroup">
          <AnimatePresence initial={false}>
            {items.map((row) => (
              <motion.tr key={row._id} role="row" layout="position" exit={{ opacity: 0 }}>
                {columns.map(({ key, label, render }) => (
                  <td role="cell" key={key}>
                    <span className="admin-mobile-label" aria-hidden="true">{label}</span>
                    <div>{render(row)}</div>
                  </td>
                ))}
              </motion.tr>
            ))}
          </AnimatePresence>
        </tbody>
      </table>
    </div>
  );
}

export function AdminPerson({ person, fallback, doctor = false, detail }) {
  const name = person ? fullName(person) : fallback;
  return (
    <div className="admin-person">
      <Avatar name={name} src={person?.pic} size={38} />
      <div>
        <strong>{doctor && person && "Dr. "}{name}</strong>
        {detail && <span>{detail}</span>}
      </div>
    </div>
  );
}

export function AdminBadge({ tone = "neutral", children }) {
  return <span className={`admin-badge admin-badge-${tone}`}>{children}</span>;
}

export function AdminConfirmation({ actions }) {
  const { confirmation, close, perform, busy } = actions;
  return (
    <ConfirmDialog open={Boolean(confirmation)} onClose={close} onConfirm={() => confirmation && perform(confirmation)}
      title={confirmation?.title} description={confirmation?.description}
      confirmLabel={confirmation?.label} busy={busy} danger={confirmation?.danger} />
  );
}

export function removeItem(resource, key, id) {
  resource.update((data) => data && { ...data, [key]: data[key].filter((item) => item._id !== id) });
}

export function replaceItem(resource, key, id, replace) {
  resource.update((data) => data && { ...data, [key]: data[key].map((item) => item._id === id ? replace(item) : item) });
}
