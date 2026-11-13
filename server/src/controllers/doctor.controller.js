import { Appointment } from "../models/Appointment.js";
import { Doctor } from "../models/Doctor.js";
import { Review } from "../models/Review.js";
import { User } from "../models/User.js";
import { fullName, prettyDate, prettyTime } from "../utils/format.js";
import { badRequest, conflict, notFound } from "../utils/http.js";
import { notify, notifyAdmins } from "../utils/notify.js";
import { addDays, buildSlots, dateKey, normaliseAvailability } from "../utils/schedule.js";
import { escapeRegex, isDate, number, objectId, text } from "../utils/validate.js";

/** What anyone may see of the person behind a practice. */
const PUBLIC_USER = "firstname lastname pic";
/** What administrators see. */
const ADMIN_USER = "firstname lastname pic email mobile gender age createdAt";

const SORTS = {
  rating: { ratingAvg: -1, ratingCount: -1, experience: -1 },
  experience: { experience: -1, ratingAvg: -1 },
  "fee-low": { fees: 1, ratingAvg: -1 },
  "fee-high": { fees: -1, ratingAvg: -1 },
  newest: { createdAt: -1 },
};

/** Renames the populated `userId` to `user` so responses read naturally. */
function present(doctor) {
  const { userId, __v, ...rest } = doctor;
  return { ...rest, user: userId };
}

/** Finds each doctor's earliest free slot within the next two weeks. */
async function withNextSlot(doctors) {
  if (doctors.length === 0) return doctors;

  const now = new Date();
  const horizon = 14;
  const taken = new Map();
  const appointments = await Appointment.find({
    doctor: { $in: doctors.map((d) => d._id) },
    active: true,
    date: { $gte: dateKey(now), $lte: dateKey(addDays(now, horizon)) },
  })
    .select("doctor date time")
    .lean();

  for (const { doctor, date, time } of appointments) {
    const key = `${doctor}|${date}`;
    if (!taken.has(key)) taken.set(key, new Set());
    taken.get(key).add(time);
  }

  return doctors.map((doctor) => {
    let nextSlot = null;
    for (let offset = 0; offset <= horizon && !nextSlot; offset += 1) {
      const date = dateKey(addDays(now, offset));
      const free = buildSlots(doctor.availability, date, taken.get(`${doctor._id}|${date}`), now).find(
        (slot) => slot.available
      );
      if (free) nextSlot = { date, time: free.time };
    }
    return { ...doctor, nextSlot };
  });
}

/* --------------------------------- public --------------------------------- */

export async function listDoctors(req, res) {
  const filter = { isDoctor: true };

  const specialization = typeof req.query.specialization === "string" ? req.query.specialization.trim() : "";
  if (specialization) {
    filter.specialization = new RegExp(`^${escapeRegex(specialization)}$`, "i");
  }

  // Every word of the search has to match the name, speciality or clinic.
  const words = (typeof req.query.q === "string" ? req.query.q : "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 5);
  if (words.length > 0) {
    filter.$and = await Promise.all(
      words.map(async (word) => {
        const pattern = new RegExp(escapeRegex(word.replace(/^dr\.?$/i, "")), "i");
        const people = await User.find({
          isDoctor: true,
          $or: [{ firstname: pattern }, { lastname: pattern }],
        }).distinct("_id");
        return {
          $or: [{ specialization: pattern }, { clinic: pattern }, { userId: { $in: people } }],
        };
      })
    );
  }

  const sort = SORTS[req.query.sort] || SORTS.rating;
  const doctors = await Doctor.find(filter).sort(sort).populate("userId", PUBLIC_USER).lean();

  // A practice whose account has been removed should never be listed.
  const listed = doctors.filter((doctor) => doctor.userId).map(present);
  res.json({ doctors: await withNextSlot(listed) });
}

export async function listSpecializations(_req, res) {
  const rows = await Doctor.aggregate([
    { $match: { isDoctor: true } },
    { $group: { _id: "$specialization", count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);
  res.json({ specializations: rows.map((row) => ({ name: row._id, count: row.count })) });
}

export async function getDoctor(req, res) {
  const id = objectId(req.params.id, "doctor");
  const doctor = await Doctor.findOne({ _id: id, isDoctor: true }).populate("userId", PUBLIC_USER).lean();
  if (!doctor || !doctor.userId) throw notFound("Doctor not found");

  const reviews = await Review.find({ doctor: id })
    .sort({ createdAt: -1 })
    .limit(30)
    .populate("patient", "firstname lastname pic")
    .lean();

  const [withSlot] = await withNextSlot([present(doctor)]);
  res.json({
    doctor: withSlot,
    reviews: reviews.map((review) => ({
      _id: review._id,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
      // Reviewers appear as "Rohan S." rather than under their full name.
      patient: review.patient
        ? {
            name: `${review.patient.firstname} ${review.patient.lastname.charAt(0)}.`,
            pic: review.patient.pic,
          }
        : { name: "Former patient", pic: "" },
    })),
  });
}

export async function getSlots(req, res) {
  const id = objectId(req.params.id, "doctor");
  const date = req.query.date;
  if (!isDate(date)) throw badRequest("Pick a valid date");

  const doctor = await Doctor.findOne({ _id: id, isDoctor: true }).select("availability").lean();
  if (!doctor) throw notFound("Doctor not found");

  const taken = await Appointment.find({ doctor: id, date, active: true }).distinct("time");
  res.json({ date, slots: buildSlots(doctor.availability, date, new Set(taken)) });
}

/* ------------------------------- practitioners ----------------------------- */

function readPractice(body, { partial = false } = {}) {
  const practice = {};
  const has = (key) => body[key] !== undefined;

  if (!partial || has("specialization")) {
    practice.specialization = text(body.specialization, "Speciality", { min: 2, max: 60 });
  }
  if (!partial || has("experience")) {
    practice.experience = number(body.experience, "Experience", { min: 0, max: 70, integer: true });
  }
  if (!partial || has("fees")) {
    practice.fees = number(body.fees, "Consultation fee", { min: 0, max: 1_000_000 });
  }
  if (has("about")) practice.about = text(body.about, "About", { max: 1200, required: false });
  if (has("qualifications")) {
    practice.qualifications = text(body.qualifications, "Qualifications", { max: 200, required: false });
  }
  if (has("clinic")) practice.clinic = text(body.clinic, "Clinic", { max: 120, required: false });
  if (has("languages")) {
    if (!Array.isArray(body.languages)) throw badRequest("Languages must be a list");
    const languages = [...new Set(body.languages.map((l) => String(l).trim()).filter(Boolean))];
    if (languages.length > 8 || languages.some((l) => l.length > 30)) {
      throw badRequest("Keep the language list short");
    }
    practice.languages = languages;
  }
  if (has("availability")) {
    const { value, error } = normaliseAvailability(body.availability);
    if (error) throw badRequest(error);
    practice.availability = value;
  }
  return practice;
}

export async function applyAsDoctor(req, res) {
  const user = req.user;
  if (user.isAdmin) throw badRequest("Administrator accounts can't hold a practice");
  if (await Doctor.exists({ userId: user._id })) {
    throw conflict("You already have an application on file");
  }

  const doctor = await Doctor.create({ ...readPractice(req.body), userId: user._id, isDoctor: false });
  user.status = "pending";
  await user.save();

  await notifyAdmins({
    type: "application",
    content: `${fullName(user)} applied to join as a ${doctor.specialization.toLowerCase()}.`,
    link: "/dashboard/applications",
  });

  res.status(201).json({ doctor, user });
}

export async function updateMyPractice(req, res) {
  const doctor = await Doctor.findOne({ userId: req.user._id });
  if (!doctor) throw notFound("You don't have a practice profile yet");

  Object.assign(doctor, readPractice(req.body, { partial: true }));
  await doctor.save();
  res.json({ doctor });
}

/* ------------------------------ administrators ----------------------------- */

export async function adminListDoctors(_req, res) {
  const doctors = await Doctor.find({ isDoctor: true })
    .sort({ createdAt: -1 })
    .populate("userId", ADMIN_USER)
    .lean();
  res.json({ doctors: doctors.filter((d) => d.userId).map(present) });
}

export async function adminListApplications(_req, res) {
  const applications = await Doctor.find({ isDoctor: false })
    .sort({ createdAt: -1 })
    .populate("userId", ADMIN_USER)
    .lean();
  res.json({ applications: applications.filter((d) => d.userId).map(present) });
}

async function findApplication(id) {
  const doctor = await Doctor.findOne({ _id: objectId(id, "application"), isDoctor: false });
  if (!doctor) throw notFound("Application not found");
  return doctor;
}

export async function acceptApplication(req, res) {
  const doctor = await findApplication(req.params.id);
  doctor.isDoctor = true;
  await doctor.save();
  await User.findByIdAndUpdate(doctor.userId, { isDoctor: true, status: "accepted" });

  await notify(doctor.userId, {
    type: "application",
    content: "Your application was approved. Patients can now book visits with you.",
    link: "/profile",
  });
  res.json({ message: "Application approved" });
}

export async function rejectApplication(req, res) {
  const doctor = await findApplication(req.params.id);
  await doctor.deleteOne();
  await User.findByIdAndUpdate(doctor.userId, { isDoctor: false, status: "rejected" });

  await notify(doctor.userId, {
    type: "application",
    content: "Your application wasn't approved this time. You're welcome to apply again.",
    link: "/apply",
  });
  res.json({ message: "Application declined" });
}

/** Takes a doctor off the platform but leaves their patient account intact. */
export async function removeDoctor(req, res) {
  const doctor = await Doctor.findOne({ _id: objectId(req.params.id, "doctor"), isDoctor: true }).populate(
    "userId",
    "firstname lastname"
  );
  if (!doctor) throw notFound("Doctor not found");

  // Upcoming visits can no longer happen; let those patients know.
  const upcoming = await Appointment.find({
    doctor: doctor._id,
    status: "booked",
    startsAt: { $gte: new Date() },
  });
  const name = doctor.userId ? `Dr. ${fullName(doctor.userId)}` : "your doctor";
  await Promise.all(
    upcoming.map((appointment) =>
      notify(appointment.userId, {
        type: "appointment",
        content: `Your visit with ${name} on ${prettyDate(appointment.date)} at ${prettyTime(
          appointment.time
        )} was cancelled because the doctor is no longer available here.`,
        link: "/appointments",
      })
    )
  );
  await Appointment.updateMany(
    { _id: { $in: upcoming.map((a) => a._id) } },
    { status: "cancelled", active: false, cancelledBy: "admin" }
  );

  await Promise.all([
    Review.deleteMany({ doctor: doctor._id }),
    User.updateMany({}, { $pull: { favorites: doctor._id } }),
    User.findByIdAndUpdate(doctor.userId?._id, { isDoctor: false, status: "none" }),
    doctor.deleteOne(),
  ]);

  if (doctor.userId) {
    await notify(doctor.userId._id, {
      type: "application",
      content: "Your practice profile was removed by an administrator.",
      link: "/apply",
    });
  }
  res.json({ message: "Doctor removed" });
}
