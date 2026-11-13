import { Notification } from "../models/Notification.js";
import { notFound } from "../utils/http.js";
import { objectId } from "../utils/validate.js";

export async function listNotifications(req, res) {
  const notifications = await Notification.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.json({ notifications });
}

export async function unreadCount(req, res) {
  const count = await Notification.countDocuments({ userId: req.user._id, isRead: false });
  res.json({ count });
}

export async function markRead(req, res) {
  const updated = await Notification.findOneAndUpdate(
    { _id: objectId(req.params.id, "notification"), userId: req.user._id },
    { isRead: true }
  );
  if (!updated) throw notFound("Notification not found");
  res.json({ message: "Marked as read" });
}

export async function markAllRead(req, res) {
  await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });
  res.json({ message: "All caught up" });
}

export async function removeNotification(req, res) {
  const removed = await Notification.findOneAndDelete({
    _id: objectId(req.params.id, "notification"),
    userId: req.user._id,
  });
  if (!removed) throw notFound("Notification not found");
  res.json({ message: "Notification removed" });
}

export async function clearNotifications(req, res) {
  await Notification.deleteMany({ userId: req.user._id });
  res.json({ message: "Notifications cleared" });
}
