import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import * as appointments from "../controllers/appointment.controller.js";
import * as auth from "../controllers/auth.controller.js";
import * as doctors from "../controllers/doctor.controller.js";
import * as messages from "../controllers/message.controller.js";
import * as meta from "../controllers/meta.controller.js";
import * as notifications from "../controllers/notification.controller.js";
import * as reviews from "../controllers/review.controller.js";
import * as users from "../controllers/user.controller.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

const limiter = (options) =>
  rateLimit({
    standardHeaders: "draft-8",
    legacyHeaders: false,
    ...options,
    message: { message: options.message },
  });

// Only failed sign-ins count, so this slows down password guessing without
// getting in the way of people who type their password correctly.
const loginLimiter = limiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: "Too many failed sign-in attempts. Try again in a few minutes.",
});
const signupLimiter = limiter({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  message: "Too many accounts created from this network. Try again later.",
});
const messageLimiter = limiter({
  windowMs: 10 * 60 * 1000,
  limit: 5,
  message: "You've sent a few messages already. Give us a moment to reply.",
});

export const api = Router();

api.get("/health", (_req, res) => res.json({ ok: true }));
api.get("/meta", meta.getMeta);

/* --------------------------------- accounts -------------------------------- */
api.post("/auth/register", signupLimiter, auth.register);
api.post("/auth/login", loginLimiter, auth.login);
api.get("/auth/me", requireAuth, auth.me);

api.put("/users/me", requireAuth, users.updateMe);
api.put("/users/me/password", requireAuth, users.changePassword);
api.post("/users/me/favorites/:doctorId", requireAuth, users.toggleFavorite);

/* --------------------------------- doctors --------------------------------- */
api.get("/doctors", doctors.listDoctors);
api.get("/doctors/specializations", doctors.listSpecializations);
api.post("/doctors/apply", requireAuth, doctors.applyAsDoctor);
api.put("/doctors/me", requireAuth, doctors.updateMyPractice);
api.get("/doctors/:id", doctors.getDoctor);
api.get("/doctors/:id/slots", doctors.getSlots);

/* ------------------------------- appointments ------------------------------ */
api.get("/appointments", requireAuth, appointments.listAppointments);
api.post("/appointments", requireAuth, appointments.bookAppointment);
api.put("/appointments/:id/complete", requireAuth, appointments.completeAppointment);
api.put("/appointments/:id/cancel", requireAuth, appointments.cancelAppointment);
api.put("/appointments/:id/reschedule", requireAuth, appointments.rescheduleAppointment);

/* ---------------------------------- reviews -------------------------------- */
api.get("/reviews/recent", reviews.recentReviews);
api.post("/reviews", requireAuth, reviews.createReview);

/* ------------------------------- notifications ----------------------------- */
api.get("/notifications", requireAuth, notifications.listNotifications);
api.get("/notifications/unread-count", requireAuth, notifications.unreadCount);
api.put("/notifications/read-all", requireAuth, notifications.markAllRead);
api.put("/notifications/:id/read", requireAuth, notifications.markRead);
api.delete("/notifications", requireAuth, notifications.clearNotifications);
api.delete("/notifications/:id", requireAuth, notifications.removeNotification);

/* --------------------------------- contact --------------------------------- */
api.post("/messages", messageLimiter, messages.sendMessage);

/* ------------------------------ administrators ----------------------------- */
const admin = Router();
admin.use(requireAuth, requireAdmin);

admin.get("/overview", meta.adminOverview);
admin.get("/users", users.listUsers);
admin.delete("/users/:id", users.deleteUser);
admin.get("/doctors", doctors.adminListDoctors);
admin.delete("/doctors/:id", doctors.removeDoctor);
admin.get("/applications", doctors.adminListApplications);
admin.put("/applications/:id/accept", doctors.acceptApplication);
admin.put("/applications/:id/reject", doctors.rejectApplication);
admin.get("/appointments", appointments.adminListAppointments);
admin.get("/messages", messages.listMessages);
admin.put("/messages/:id", messages.updateMessage);
admin.delete("/messages/:id", messages.deleteMessage);

api.use("/admin", admin);
