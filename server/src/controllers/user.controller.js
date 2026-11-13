import bcrypt from "bcryptjs";
import { Appointment } from "../models/Appointment.js";
import { Doctor } from "../models/Doctor.js";
import { Notification } from "../models/Notification.js";
import { Review } from "../models/Review.js";
import { User } from "../models/User.js";
import { badRequest, conflict, notFound } from "../utils/http.js";
import { escapeRegex, isEmail, number, objectId, picture, text } from "../utils/validate.js";
import { checkPassword } from "./auth.controller.js";
import { refreshDoctorRating } from "./review.controller.js";

const GENDERS = ["male", "female", "other", "neither"];

export async function updateMe(req, res) {
  const user = req.user;
  const body = req.body;

  if (body.firstname !== undefined) user.firstname = text(body.firstname, "First name", { min: 2, max: 40 });
  if (body.lastname !== undefined) user.lastname = text(body.lastname, "Last name", { min: 1, max: 40 });
  if (body.mobile !== undefined) {
    const mobile = text(body.mobile, "Mobile number", { max: 20, required: false });
    if (mobile && !/^[+\d][\d\s-]{5,19}$/.test(mobile)) throw badRequest("Enter a valid mobile number");
    user.mobile = mobile;
  }
  if (body.address !== undefined) user.address = text(body.address, "Address", { max: 300, required: false });
  if (body.gender !== undefined) {
    if (!GENDERS.includes(body.gender)) throw badRequest("Pick a gender option from the list");
    user.gender = body.gender;
  }
  if (body.age !== undefined) {
    user.age = body.age === "" || body.age === null
      ? null
      : number(body.age, "Age", { min: 0, max: 130, integer: true });
  }
  if (body.pic !== undefined) user.pic = picture(body.pic);

  if (body.email !== undefined) {
    const email = String(body.email).trim().toLowerCase();
    if (!isEmail(email)) throw badRequest("Enter a valid email address");
    if (email !== user.email) {
      if (await User.exists({ email, _id: { $ne: user._id } })) {
        throw conflict("Another account already uses this email");
      }
      user.email = email;
    }
  }

  await user.save();
  res.json({ user });
}

export async function changePassword(req, res) {
  const current = String(req.body.currentPassword || "");
  const next = checkPassword(req.body.newPassword, "New password");

  const user = await User.findById(req.user._id).select("+password");
  if (!(await bcrypt.compare(current, user.password))) {
    throw badRequest("Your current password is incorrect");
  }
  if (current === next) throw badRequest("Choose a password you haven't used here before");

  user.password = await bcrypt.hash(next, 10);
  await user.save();
  res.json({ message: "Password updated" });
}

export async function toggleFavorite(req, res) {
  const doctorId = objectId(req.params.doctorId, "doctor");
  if (!(await Doctor.exists({ _id: doctorId, isDoctor: true }))) throw notFound("Doctor not found");

  const user = req.user;
  const index = user.favorites.findIndex((id) => id.toString() === doctorId);
  if (index >= 0) user.favorites.splice(index, 1);
  else user.favorites.push(doctorId);

  await user.save();
  res.json({ favorites: user.favorites, saved: index < 0 });
}

/* ------------------------------ administrators ----------------------------- */

export async function listUsers(req, res) {
  const filter = {};
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ firstname: pattern }, { lastname: pattern }, { email: pattern }];
  }
  const users = await User.find(filter).sort({ createdAt: -1 });
  res.json({ users });
}

/** Removes an account together with everything that hangs off it. */
export async function deleteUser(req, res) {
  const id = objectId(req.params.id, "user");
  if (id === req.user._id.toString()) throw badRequest("You can't remove your own account");

  const user = await User.findById(id);
  if (!user) throw notFound("User not found");

  const practice = await Doctor.findOne({ userId: id });
  const reviewedDoctors = await Review.distinct("doctor", { patient: id });

  await Promise.all([
    Appointment.deleteMany({ $or: [{ userId: id }, { doctorId: id }] }),
    Notification.deleteMany({ userId: id }),
    Review.deleteMany(practice ? { $or: [{ patient: id }, { doctor: practice._id }] } : { patient: id }),
    practice ? User.updateMany({}, { $pull: { favorites: practice._id } }) : null,
    practice ? practice.deleteOne() : null,
    user.deleteOne(),
  ]);

  // Ratings of doctors this person had reviewed need recalculating.
  await Promise.all(reviewedDoctors.map((doctorId) => refreshDoctorRating(doctorId)));

  res.json({ message: "Account removed" });
}
