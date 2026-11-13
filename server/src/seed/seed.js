import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { Appointment } from "../models/Appointment.js";
import { Doctor } from "../models/Doctor.js";
import { Message } from "../models/Message.js";
import { Notification } from "../models/Notification.js";
import { Review } from "../models/Review.js";
import { User } from "../models/User.js";
import { prettyDate, prettyTime } from "../utils/format.js";
import { addDays, dateKey, slotTimes, startsAt } from "../utils/schedule.js";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "./accounts.js";
import * as data from "./data.js";

const MODELS = [User, Doctor, Appointment, Review, Notification, Message];
const DAY = 24 * 60 * 60 * 1000;
const id = () => new mongoose.Types.ObjectId();
const demoEmail = (role) => DEMO_ACCOUNTS.find((account) => account.role === role).email;
const sampleEmail = (person) =>
  `${person.firstname}.${person.lastname}`.toLowerCase().replace(/[^a-z.]/g, "") + "@careslot.test";

export async function hasDemoAccounts() {
  return Boolean(await User.exists({ email: { $in: DEMO_ACCOUNTS.map((a) => a.email) } }));
}

/** Seeds only a brand-new, empty database. Returns whether it did. */
export async function seedIfEmpty() {
  if ((await User.estimatedDocumentCount()) > 0) return false;
  await seedDemoData();
  return true;
}

export async function clearAll() {
  await Promise.all(MODELS.map((Model) => Model.deleteMany({})));
}

/** Nearest working day for a doctor, searching from `offset` days away. */
function workingDate(availability, offset, now) {
  const step = offset < 0 ? -1 : 1;
  for (let i = 0; i < 14; i += 1) {
    const day = addDays(now, offset + i * step);
    if (availability.days.includes(day.getDay())) return dateKey(day);
  }
  return dateKey(addDays(now, offset));
}

export async function seedDemoData() {
  const now = new Date();
  const password = await bcrypt.hash(DEMO_PASSWORD, 10);

  // Unique indexes must exist before the first insert.
  await Promise.all(MODELS.map((Model) => Model.init()));

  const stamp = (daysAgo, hour = 10, minute = 0) => {
    const date = new Date(now.getTime() - daysAgo * DAY);
    if (daysAgo > 0) date.setHours(hour, minute, 0, 0);
    return date;
  };

  /* --------------------------------- people -------------------------------- */

  const users = [];
  const practices = [];

  const adminId = id();
  users.push({
    _id: adminId,
    ...data.admin,
    email: demoEmail("admin"),
    password,
    isAdmin: true,
    createdAt: stamp(200),
    updatedAt: stamp(200),
  });

  const patientId = {};
  data.patients.forEach((patient, index) => {
    const { key, ...profile } = patient;
    patientId[key] = id();
    const joined = stamp(90 - index * 9, 9 + index);
    users.push({
      _id: patientId[key],
      ...profile,
      email: index === 0 ? demoEmail("patient") : sampleEmail(patient),
      password,
      createdAt: joined,
      updatedAt: joined,
    });
  });

  const doctorUserId = {};
  const practiceId = {};
  const addPractitioner = (person, index, { approved, demo = false }) => {
    const { key, specialization, experience, fees, qualifications, clinic, languages, about, availability, reviews, ...profile } = person;
    doctorUserId[key] = id();
    practiceId[key] = id();
    const joined = stamp(approved ? 180 - index * 11 : 2 - (index % 2), 11, 20);
    users.push({
      _id: doctorUserId[key],
      mobile: `+91 98450 ${10000 + ((index + 3) * 7919) % 90000}`,
      ...profile,
      email: demo ? demoEmail("doctor") : sampleEmail(person),
      password,
      isDoctor: approved,
      status: approved ? "accepted" : "pending",
      createdAt: joined,
      updatedAt: joined,
    });
    practices.push({
      _id: practiceId[key],
      userId: doctorUserId[key],
      specialization,
      experience,
      fees,
      qualifications,
      clinic,
      languages,
      about,
      availability,
      isDoctor: approved,
      ratingAvg: 0,
      ratingCount: 0,
      createdAt: joined,
      updatedAt: joined,
    });
  };
  data.doctors.forEach((doctor, index) => addPractitioner(doctor, index, { approved: true, demo: index === 0 }));
  data.applicants.forEach((person, index) => addPractitioner(person, index, { approved: false }));

  /* --------------------------------- visits -------------------------------- */

  const doctorByKey = Object.fromEntries(data.doctors.map((doctor) => [doctor.key, doctor]));
  const visits = [];
  const reviews = [];
  const held = new Set();

  /**
   * offset: days from today (negative is the past)
   * booked: how many days ago the booking was made
   */
  const addVisit = ({ patient, doctor, offset, slot = 0, status = "booked", reason = "", booked, review, cancelledBy = null }) => {
    const practice = doctorByKey[doctor];
    const date = workingDate(practice.availability, offset, now);
    const times = slotTimes(practice.availability);
    let index = slot % times.length;
    if (status !== "cancelled") {
      while (held.has(`${doctor}|${date}|${times[index]}`)) index = (index + 1) % times.length;
      held.add(`${doctor}|${date}|${times[index]}`);
    }
    const time = times[index];
    const begins = startsAt(date, time);

    const daysAgo = booked ?? Math.max(0, Math.round((now - begins) / DAY)) + 2;
    let createdAt = stamp(daysAgo, 8 + ((visits.length * 5) % 13), (visits.length * 17) % 60);
    if (createdAt >= begins) createdAt = new Date(begins.getTime() - 2 * DAY);
    if (createdAt > now) createdAt = new Date(now.getTime() - 60 * 60 * 1000);

    const visit = {
      _id: id(),
      userId: patientId[patient],
      doctorId: doctorUserId[doctor],
      doctor: practiceId[doctor],
      date,
      time,
      startsAt: begins,
      reason,
      status,
      active: status !== "cancelled",
      cancelledBy,
      reviewed: Boolean(review),
      createdAt,
      updatedAt: createdAt,
    };
    visits.push(visit);

    if (review) {
      const written = new Date(Math.min(begins.getTime() + 20 * 60 * 60 * 1000, now.getTime() - 30 * 60 * 1000));
      reviews.push({
        _id: id(),
        appointment: visit._id,
        doctor: practiceId[doctor],
        patient: patientId[patient],
        rating: review.rating,
        comment: review.comment,
        createdAt: written,
        updatedAt: written,
      });
    }
    return visit;
  };

  // The demo patient's own history.
  const rohanNext = addVisit({ patient: "rohan", doctor: "ananya", offset: 1, slot: 3, booked: 1, reason: "Follow-up on blood pressure readings" });
  const rohanSkin = addVisit({ patient: "rohan", doctor: "priya", offset: 4, slot: 2, booked: 0, reason: "Patchy dry skin on both elbows" });
  addVisit({
    patient: "rohan", doctor: "rahul", offset: -9, slot: 4, status: "completed", reason: "Fever and body ache for three days",
    review: { rating: 5, comment: "Walked in with a list of symptoms and walked out with a plan. Straightforward and kind." },
  });
  addVisit({
    patient: "rohan", doctor: "farhan", offset: -20, slot: 12, status: "completed", reason: "Routine cleaning",
    review: { rating: 4, comment: "Quick cleaning at a fair price, and he was reassuring throughout." },
  });
  const rohanEyes = addVisit({ patient: "rohan", doctor: "kavya", offset: -3, slot: 5, status: "completed", reason: "Eyes feel strained after long screen days" });
  addVisit({ patient: "rohan", doctor: "arjun", offset: 6, slot: 1, status: "cancelled", cancelledBy: "patient", booked: 3, reason: "Knee pain after a weekend football game" });

  // The demo doctor's diary: one visit waiting to be closed, the rest ahead.
  addVisit({ patient: "sneha", doctor: "ananya", offset: -1, slot: 1, booked: 4, reason: "Palpitations after exercise" });
  addVisit({ patient: "daniel", doctor: "ananya", offset: 0, slot: 9, booked: 2, reason: "Annual heart check" });
  addVisit({ patient: "fatima", doctor: "ananya", offset: 2, slot: 2, booked: 1, reason: "Review of cholesterol medication" });
  const aaravVisit = addVisit({ patient: "aarav", doctor: "ananya", offset: 3, slot: 4, booked: 0, reason: "Chest tightness when climbing stairs" });

  // Everyone else: a past visit for each written review, plus a few ahead.
  const others = data.patients.slice(1).map((patient) => patient.key);
  data.doctors.forEach((doctor, i) => {
    doctor.reviews.forEach((review, k) => {
      addVisit({
        patient: others[(i + k) % others.length],
        doctor: doctor.key,
        offset: -(2 + 3 * k + (i % 3)),
        slot: i + 2 * k,
        status: "completed",
        reason: data.reasons[(i + k) % data.reasons.length],
        review,
      });
    });
    addVisit({
      patient: others[(i + 3) % others.length],
      doctor: doctor.key,
      offset: 1 + (i % 5),
      slot: 2 + (i % 3),
      booked: i % 6,
      reason: data.reasons[(i + 4) % data.reasons.length],
    });
    if (i % 4 === 1) {
      addVisit({
        patient: others[(i + 5) % others.length],
        doctor: doctor.key,
        offset: 2 + (i % 3),
        slot: 5,
        status: "cancelled",
        cancelledBy: i % 8 === 1 ? "patient" : "doctor",
        booked: 3 + (i % 4),
      });
    }
  });

  // Ratings shown on each profile come from the reviews above.
  for (const practice of practices) {
    const own = reviews.filter((review) => review.doctor.equals(practice._id));
    if (own.length > 0) {
      practice.ratingCount = own.length;
      practice.ratingAvg = Math.round((own.reduce((sum, r) => sum + r.rating, 0) / own.length) * 10) / 10;
    }
  }

  /* ------------------------------ notifications ---------------------------- */

  const when = (visit) => `${prettyDate(visit.date)} at ${prettyTime(visit.time)}`;
  const note = (userId, type, content, link, hoursAgo, isRead = false) => {
    const createdAt = new Date(now.getTime() - hoursAgo * 60 * 60 * 1000);
    return { userId, type, content, link, isRead, createdAt, updatedAt: createdAt };
  };

  const notifications = [
    note(patientId.rohan, "appointment", `Your visit with Dr. Priya Nair is booked for ${when(rohanSkin)}.`, "/appointments", 2),
    note(patientId.rohan, "appointment", "Your visit with Dr. Kavya Reddy is complete. How did it go?", "/appointments?tab=past", 26),
    note(patientId.rohan, "appointment", `Your visit with Dr. Ananya Rao is booked for ${when(rohanNext)}.`, "/appointments", 30, true),
    note(patientId.rohan, "appointment", "Your visit with Dr. Rahul Mehta is complete. How did it go?", "/appointments?tab=past", 9 * 24, true),

    note(doctorUserId.ananya, "appointment", `Aarav Shah booked a visit with you on ${when(aaravVisit)}.`, "/appointments?view=doctor", 3),
    note(doctorUserId.ananya, "appointment", `Rohan Gupta booked a visit with you on ${when(rohanNext)}.`, "/appointments?view=doctor", 30),
    note(doctorUserId.ananya, "review", "Sneha Kulkarni left you a 5-star review.", "/profile", 3 * 24, true),
    note(doctorUserId.ananya, "application", "Your application was approved. Patients can now book visits with you.", "/profile", 170 * 24, true),

    note(adminId, "message", "New message from Pooja Hegde.", "/dashboard/messages", 4),
    note(adminId, "application", "Nikhil Menon applied to join as a gastroenterologist.", "/dashboard/applications", 20),
    note(adminId, "application", "Tanvi Bhatt applied to join as a pulmonologist.", "/dashboard/applications", 44),
    note(adminId, "message", "New message from Leena D'Souza.", "/dashboard/messages", 4 * 24, true),
  ];

  const messages = data.messages.map(({ daysAgo, ...message }) => {
    const createdAt = new Date(now.getTime() - daysAgo * DAY - 4 * 60 * 60 * 1000);
    return { ...message, createdAt, updatedAt: createdAt };
  });

  // Dates above are part of the sample story, so keep them as written.
  const asWritten = { timestamps: false };
  await User.insertMany(users, asWritten);
  await Doctor.insertMany(practices, asWritten);
  await Appointment.insertMany(visits, asWritten);
  await Review.insertMany(reviews, asWritten);
  await Notification.insertMany(notifications, asWritten);
  await Message.insertMany(messages, asWritten);

  // A couple of saved doctors for the demo patient.
  await User.updateOne(
    { _id: patientId.rohan },
    { favorites: [practiceId.ananya, practiceId.meera, practiceId.neha] }
  );

  return {
    users: users.length,
    doctors: data.doctors.length,
    visits: visits.length,
    reviews: reviews.length,
    pendingReview: rohanEyes._id,
  };
}
