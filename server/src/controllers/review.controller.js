import mongoose from "mongoose";
import { Appointment } from "../models/Appointment.js";
import { Doctor } from "../models/Doctor.js";
import { Review } from "../models/Review.js";
import { fullName } from "../utils/format.js";
import { badRequest, conflict, forbidden, isDuplicateKey, notFound } from "../utils/http.js";
import { notify } from "../utils/notify.js";
import { number, objectId, text } from "../utils/validate.js";

/** Recomputes the stored average and count shown on a doctor's profile. */
export async function refreshDoctorRating(doctorId) {
  const [summary] = await Review.aggregate([
    { $match: { doctor: new mongoose.Types.ObjectId(String(doctorId)) } },
    { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  await Doctor.findByIdAndUpdate(doctorId, {
    ratingAvg: summary ? Math.round(summary.average * 10) / 10 : 0,
    ratingCount: summary ? summary.count : 0,
  });
}

export async function createReview(req, res) {
  const appointmentId = objectId(req.body.appointmentId, "appointment");
  const rating = number(req.body.rating, "Rating", { min: 1, max: 5, integer: true });
  const comment = text(req.body.comment, "Comment", { max: 600, required: false });

  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) throw notFound("Appointment not found");
  if (!appointment.userId.equals(req.user._id)) throw forbidden("You can only review your own visits");
  if (appointment.status !== "completed") throw badRequest("You can review a visit once it's complete");
  if (appointment.reviewed) throw conflict("You've already reviewed this visit");

  let review;
  try {
    review = await Review.create({
      appointment: appointment._id,
      doctor: appointment.doctor,
      patient: req.user._id,
      rating,
      comment,
    });
  } catch (error) {
    if (isDuplicateKey(error)) throw conflict("You've already reviewed this visit");
    throw error;
  }

  appointment.reviewed = true;
  await appointment.save();
  await refreshDoctorRating(appointment.doctor);

  await notify(appointment.doctorId, {
    type: "review",
    content: `${fullName(req.user)} left you a ${rating}-star review.`,
    link: "/profile",
  });

  res.status(201).json({ review });
}

/** A handful of recent, positive, written reviews for the home page. */
export async function recentReviews(_req, res) {
  const reviews = await Review.find({ rating: { $gte: 4 }, comment: { $ne: "" } })
    .sort({ createdAt: -1 })
    .limit(12)
    .populate("patient", "firstname lastname pic")
    .populate({
      path: "doctor",
      select: "specialization userId",
      populate: { path: "userId", select: "firstname lastname" },
    })
    .lean();

  res.json({
    reviews: reviews
      .filter((review) => review.patient && review.doctor?.userId)
      .map((review) => ({
        _id: review._id,
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt,
        patient: {
          name: `${review.patient.firstname} ${review.patient.lastname.charAt(0)}.`,
          pic: review.patient.pic,
        },
        doctor: {
          _id: review.doctor._id,
          name: `Dr. ${fullName(review.doctor.userId)}`,
          specialization: review.doctor.specialization,
        },
      })),
  });
}
