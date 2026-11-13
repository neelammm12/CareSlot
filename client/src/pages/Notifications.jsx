import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { ArrowUpRight, Bell, CalendarDays, CheckCheck, ClipboardList, Mail, Star, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import ConfirmDialog from "../components/ui/ConfirmDialog.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import api, { errorMessage } from "../lib/api.js";
import { relativeTime } from "../lib/format.js";
import { refreshSession, safeNext } from "../store/auth.js";
import { refreshUnread } from "../store/notifications.js";
import "../components/account/account.css";

const kinds = {
  appointment: { icon: CalendarDays, label: "Visit" },
  application: { icon: ClipboardList, label: "Application" },
  review: { icon: Star, label: "Review" },
  message: { icon: Mail, label: "Message" },
  system: { icon: Bell, label: "System" },
};

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    api.get("/notifications", { signal: controller.signal })
      .then(({ data }) => setItems(data.notifications))
      .catch((failure) => {
        if (!controller.signal.aborted) setError(errorMessage(failure));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);

  async function update(operation, request, nextItems) {
    if (busy) return false;
    setBusy(operation);
    try {
      await request();
      setItems(nextItems);
      dispatch(refreshUnread());
      return true;
    } catch (failure) {
      toast.error(errorMessage(failure));
      return false;
    } finally {
      setBusy("");
    }
  }

  async function openNotification(item, destination) {
    if (busy) return;
    if (!item.isRead) {
      const read = await update(item._id, () => api.put(`/notifications/${item._id}/read`),
        (current) => current.map((notice) => notice._id === item._id ? { ...notice, isRead: true } : notice));
      if (!read) return;
    }
    if (item.type === "application") await dispatch(refreshSession());
    if (destination) navigate(destination);
  }

  async function clearAll() {
    const cleared = await update("clear", () => api.delete("/notifications"), []);
    if (cleared) setConfirmClear(false);
  }

  const unread = items.filter((item) => !item.isRead).length;

  return (
    <section className="container account-page">
      <header className="account-heading account-heading-actions">
        <div>
          <h1>Notifications</h1>
          <p>Updates about your visits, reviews and account.</p>
        </div>
        {!!items.length && (
          <div className="account-notification-actions">
            <button
              className="button button-secondary"
              type="button"
              disabled={Boolean(busy) || !unread}
              onClick={() => update("read-all", () => api.put("/notifications/read-all"), (current) => current.map((item) => ({ ...item, isRead: true })))}
            >
              <CheckCheck size={17} aria-hidden="true" /> Mark all as read
            </button>
            <button className="button button-quiet" type="button" disabled={Boolean(busy)} onClick={() => setConfirmClear(true)}>
              <Trash2 size={17} aria-hidden="true" /> Clear all
            </button>
          </div>
        )}
      </header>
      {loading ? (
        <div className="account-notification-list" aria-label="Loading notifications" aria-busy="true">
          {[1, 2, 3].map((row) => <Skeleton key={row} className="account-notification-skeleton" />)}
        </div>
      ) : error ? (
        <EmptyState icon={Bell} title="Couldn’t load notifications" description={error}>
          <button className="button button-secondary" type="button" onClick={() => {
            setLoading(true);
            setError("");
            setAttempt((value) => value + 1);
          }}>Try again</button>
        </EmptyState>
      ) : (
        <>
        <ul className="account-notification-list" aria-label="Notifications">
          <AnimatePresence initial={false} mode="popLayout">
            {items.map((item) => {
              const { icon: Icon, label } = kinds[item.type] || kinds.system;
              const destination = item.link && safeNext(item.link, "");
              const content = (
                <>
                  <span className={`account-notification-icon account-notification-${item.type}`}><Icon size={20} aria-hidden="true" /></span>
                  <span className="account-notification-copy">
                    <span className="account-notification-meta">
                      {!item.isRead && <span className="account-unread"><span className="account-visually-hidden">Unread</span></span>}
                      <span>{label}</span>
                      <span aria-hidden="true">·</span>
                      <time dateTime={item.createdAt}>{relativeTime(item.createdAt)}</time>
                    </span>
                    <span>{item.content}</span>
                  </span>
                  {destination && <ArrowUpRight className="account-notification-arrow" size={16} aria-hidden="true" />}
                </>
              );
              return (
                <motion.li
                  layout
                  key={item._id}
                  exit={{ opacity: 0, x: 12 }}
                  transition={{ duration: 0.2 }}
                  className={`panel account-notification${item.isRead ? "" : " account-notification-unread"}`}
                >
                  {destination ? (
                    <Link className="account-notification-body" to={destination} onClick={(event) => {
                      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                      event.preventDefault();
                      openNotification(item, destination);
                    }}>{content}</Link>
                  ) : (
                    <button className="account-notification-body" type="button" disabled={Boolean(busy) || item.isRead} onClick={() => openNotification(item)}>
                      {content}
                    </button>
                  )}
                  <button className="account-icon account-delete-notification" type="button" aria-label="Delete notification" title="Delete notification" disabled={Boolean(busy)}
                    onClick={() => update(item._id, () => api.delete(`/notifications/${item._id}`), (current) => current.filter((notice) => notice._id !== item._id))}>
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
        {!items.length && <EmptyState icon={Bell} title="You’re all caught up" description="New notifications will appear here." />}
        </>
      )}
      <ConfirmDialog
        open={confirmClear}
        onClose={() => !busy && setConfirmClear(false)}
        onConfirm={clearAll}
        title="Clear all notifications?"
        description="This removes every notification from your inbox."
        confirmLabel="Clear all"
        busy={busy === "clear"}
        danger
      />
    </section>
  );
}
