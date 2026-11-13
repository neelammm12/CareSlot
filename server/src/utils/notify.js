import { Notification } from "../models/Notification.js";
import { User } from "../models/User.js";

/** Leaves an in-app notification for one user. */
export function notify(userId, { type = "system", content, link = "" }) {
  return Notification.create({ userId, type, content, link });
}

/** Leaves the same notification for every administrator. */
export async function notifyAdmins(payload) {
  const admins = await User.find({ isAdmin: true }).select("_id").lean();
  if (admins.length === 0) return;
  await Notification.insertMany(
    admins.map((admin) => ({
      userId: admin._id,
      type: payload.type || "system",
      content: payload.content,
      link: payload.link || "",
    }))
  );
}
