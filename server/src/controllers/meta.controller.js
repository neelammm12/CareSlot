import { config } from "../config/env.js";
import { runtime } from "../config/runtime.js";
import { Appointment } from "../models/Appointment.js";
import { Doctor } from "../models/Doctor.js";
import { Message } from "../models/Message.js";
import { Review } from "../models/Review.js";
import { User } from "../models/User.js";
import { DEMO_ACCOUNTS } from "../seed/accounts.js";
import { addDays, dateKey } from "../utils/schedule.js";

async function ratingSummary() {
  const [row] = await Review.aggregate([
    { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  return {
    rating: row ? Math.round(row.average * 10) / 10 : 0,
    reviews: row ? row.count : 0,
  };
}

/** Public facts the client needs before anyone signs in. */
export async function getMeta(_req, res) {
  const [doctors, specializations, visits, rating] = await Promise.all([
    Doctor.countDocuments({ isDoctor: true }),
    Doctor.distinct("specialization", { isDoctor: true }),
    Appointment.countDocuments({ status: { $ne: "cancelled" } }),
    ratingSummary(),
  ]);

  res.json({
    demo: runtime.demo,
    demoAccounts: runtime.demo ? DEMO_ACCOUNTS : [],
    bookingWindowDays: config.bookingWindowDays,
    stats: { doctors, specializations: specializations.length, visits, ...rating },
  });
}

/** Numbers behind the admin overview screen. */
export async function adminOverview(_req, res) {
  const now = new Date();
  const days = 14;
  const since = addDays(now, -(days - 1));
  since.setHours(0, 0, 0, 0);

  const [
    patients,
    doctors,
    pendingApplications,
    openMessages,
    statusRows,
    recentBookings,
    specialityRows,
    upcoming,
    rating,
  ] = await Promise.all([
    User.countDocuments({ isAdmin: false, isDoctor: false }),
    Doctor.countDocuments({ isDoctor: true }),
    Doctor.countDocuments({ isDoctor: false }),
    Message.countDocuments({ status: "new" }),
    Appointment.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Appointment.find({ createdAt: { $gte: since } }).select("createdAt").lean(),
    Appointment.aggregate([
      { $match: { status: { $ne: "cancelled" } } },
      {
        $lookup: {
          from: Doctor.collection.name,
          localField: "doctor",
          foreignField: "_id",
          as: "practice",
        },
      },
      { $unwind: "$practice" },
      { $group: { _id: "$practice.specialization", count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 6 },
    ]),
    Appointment.countDocuments({ status: "booked", startsAt: { $gte: now } }),
    ratingSummary(),
  ]);

  const statuses = { booked: 0, completed: 0, cancelled: 0 };
  for (const row of statusRows) statuses[row._id] = row.count;

  // Bucket bookings by the local calendar day they were made on.
  const perDay = new Map();
  for (let i = 0; i < days; i += 1) perDay.set(dateKey(addDays(since, i)), 0);
  for (const { createdAt } of recentBookings) {
    const key = dateKey(createdAt);
    if (perDay.has(key)) perDay.set(key, perDay.get(key) + 1);
  }

  res.json({
    totals: {
      patients,
      doctors,
      pendingApplications,
      openMessages,
      upcoming,
      visits: statuses.booked + statuses.completed + statuses.cancelled,
      ...rating,
    },
    statuses,
    bookingsByDay: [...perDay].map(([date, count]) => ({ date, count })),
    topSpecializations: specialityRows.map((row) => ({ name: row._id, count: row.count })),
  });
}
