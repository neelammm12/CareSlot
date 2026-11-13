import { Message } from "../models/Message.js";
import { badRequest, notFound } from "../utils/http.js";
import { notifyAdmins } from "../utils/notify.js";
import { isEmail, objectId, text } from "../utils/validate.js";

/** Contact form. Messages land in the admin inbox instead of a third-party service. */
export async function sendMessage(req, res) {
  const name = text(req.body.name, "Name", { min: 2, max: 80 });
  const email = String(req.body.email || "").trim().toLowerCase();
  if (!isEmail(email)) throw badRequest("Enter a valid email address");
  const message = text(req.body.message, "Message", { min: 10, max: 2000 });

  await Message.create({ name, email, message });
  await notifyAdmins({
    type: "message",
    content: `New message from ${name}.`,
    link: "/dashboard/messages",
  });

  res.status(201).json({ message: "Thanks, your message is on its way." });
}

export async function listMessages(_req, res) {
  const messages = await Message.find().sort({ createdAt: -1 }).limit(300).lean();
  res.json({ messages });
}

export async function updateMessage(req, res) {
  const status = req.body.status;
  if (!["new", "resolved"].includes(status)) throw badRequest("Unknown status");

  const message = await Message.findByIdAndUpdate(
    objectId(req.params.id, "message"),
    { status },
    { returnDocument: "after" }
  );
  if (!message) throw notFound("Message not found");
  res.json({ message });
}

export async function deleteMessage(req, res) {
  const removed = await Message.findByIdAndDelete(objectId(req.params.id, "message"));
  if (!removed) throw notFound("Message not found");
  res.json({ message: "Message deleted" });
}
