import { config } from "../config/env.js";
import { Appointment } from "../models/Appointment.js";
import { Doctor } from "../models/Doctor.js";
import { fullName, prettyDate, prettyTime } from "../utils/format.js";
import { badRequest, conflict, forbidden, isDuplicateKey, notFound } from "../utils/http.js";
import { notify } from "../utils/notify.js";
import { buildSlots, dateKey, isBookableDate, startsAt } from "../utils/schedule.js";
import { isDate, isTime, objectId, text } from "../utils/validate.js";

const SLOT_TAKEN = "That slot was just taken. Please pick another time.";

function populated(query) {
  return query
    .populate("userId", "firstname lastname pic age gender mobile")
    .populate("doctorId", "firstname lastname pic")
    .populate("doctor", "specialization fees clinic")
    .lean();
}

/** Flattens a populated appointment into the shape the client works with. */
function present(appointment) {
  const { userId, doctorId, doctor, __v, active, ...rest } = appointment;
  return {
    ...rest,
    patient: userId || null,
    doctor: doctorId
      ? {
          _id: doctor?._id || null,
          userId: doctorId._id,
          firstname: doctorId.firstname,
          lastname: doctorId.lastname,
          pic: doctorId.pic,
          specialization: doctor?.specialization || "",
          fees: doctor?.fees ?? null,
          clinic: doctor?.clinic || "",
        }
      : null,
  };
}

const when = (appointment) => `${prettyDate(appointment.date)} at ${prettyTime(appointment.time)}`;

/** Confirms a slot exists, is still ahead of us, and is free. */
async function assertSlotFree(doctor, date, time, { ignore } = {}) {
  if (!isBookableDate(date)) {
    throw badRequest(`Visits can be booked up to ${config.bookingWindowDays} days ahead`);
  }
  const filter = { doctor: doctor._id, date, active: true };
  if (ignore) filter._id = { $ne: ignore };
  const taken = await Appointment.find(filter).distinct("time");

  const slot = buildSlots(doctor.availability, date, new Set(taken)).find((s) => s.time === time);
  if (!slot) throw badRequest("The doctor isn't seeing patients at that time");
  if (slot.past) throw badRequest("That time has already passed");
  if (slot.booked) throw conflict(SLOT_TAKEN);
}

export async function listAppointments(req, res) {
  const asDoctor = req.query.scope === "doctor";
  const filter = asDoctor ? { doctorId: req.user._id } : { userId: req.user._id };
  const appointments = await populated(Appointment.find(filter).sort({ startsAt: 1 }));
  res.json({ appointments: appointments.map(present) });
}

export async function adminListAppointments(_req, res) {
  const appointments = await populated(Appointment.find().sort({ startsAt: -1 }).limit(500));
  res.json({ appointments: appointments.map(present) });
}

export async function bookAppointment(req, res) {
  const patient = req.user;
  const doctorId = objectId(req.body.doctorId, "doctor");
  const { date, time } = req.body;
  if (!isDate(date) || !isTime(time)) throw badRequest("Pick a date and time for your visit");
  const reason = text(req.body.reason, "Reason for visit", { max: 400, required: false });

  const doctor = await Doctor.findOne({ _id: doctorId, isDoctor: true }).populate("userId", "firstname lastname");
  if (!doctor || !doctor.userId) throw notFound("Doctor not found");
  if (doctor.userId._id.equals(patient._id)) throw badRequest("You can't book a visit with yourself");

  await assertSlotFree(doctor, date, time);
  if (await Appointment.exists({ userId: patient._id, date, time, active: true })) {
    throw conflict("You already have a visit booked at that time");
  }

  let appointment;
  try {
    appointment = await Appointment.create({
      userId: patient._id,
      doctorId: doctor.userId._id,
      doctor: doctor._id,
      date,
      time,
      startsAt: startsAt(date, time),
      reason,
    });
  } catch (error) {
    if (isDuplicateKey(error)) throw conflict(SLOT_TAKEN);
    throw error;
  }

  await Promise.all([
    notify(patient._id, {
      type: "appointment",
      content: `Your visit with Dr. ${fullName(doctor.userId)} is booked for ${when(appointment)}.`,
      link: "/appointments",
    }),
    notify(doctor.userId._id, {
      type: "appointment",
      content: `${fullName(patient)} booked a visit with you on ${when(appointment)}.`,
      link: "/appointments?view=doctor",
    }),
  ]);

  const [saved] = await populated(Appointment.find({ _id: appointment._id }));
  res.status(201).json({ appointment: present(saved) });
}

async function loadAppointment(id) {
  const appointment = await Appointment.findById(objectId(id, "appointment"))
    .populate("userId", "firstname lastname")
    .populate("doctorId", "firstname lastname");
  if (!appointment || !appointment.userId || !appointment.doctorId) {
    throw notFound("Appointment not found");
  }
  return appointment;
}

export async function completeAppointment(req, res) {
  const appointment = await loadAppointment(req.params.id);
  const isDoctor = appointment.doctorId._id.equals(req.user._id);
  if (!isDoctor && !req.user.isAdmin) throw forbidden("Only the doctor can complete this visit");
  if (appointment.status !== "booked") throw badRequest("This visit is already closed");
  if (appointment.date > dateKey()) {
    throw badRequest("A visit can be marked complete from the day it takes place");
  }

  appointment.status = "completed";
  await appointment.save();

  await notify(appointment.userId._id, {
    type: "appointment",
    content: `Your visit with Dr. ${fullName(appointment.doctorId)} is complete. How did it go?`,
    link: "/appointments?tab=past",
  });
  res.json({ message: "Visit marked as complete" });
}

export async function cancelAppointment(req, res) {
  const appointment = await loadAppointment(req.params.id);
  const isPatient = appointment.userId._id.equals(req.user._id);
  const isDoctor = appointment.doctorId._id.equals(req.user._id);
  if (!isPatient && !isDoctor && !req.user.isAdmin) throw forbidden();
  if (appointment.status !== "booked") throw badRequest("This visit can no longer be cancelled");

  appointment.status = "cancelled";
  appointment.active = false;
  appointment.cancelledBy = isPatient ? "patient" : isDoctor ? "doctor" : "admin";
  await appointment.save();

  const slot = when(appointment);
  const notes = [];
  if (!isPatient) {
    notes.push(
      notify(appointment.userId._id, {
        type: "appointment",
        content: `Your visit with Dr. ${fullName(appointment.doctorId)} on ${slot} was cancelled${
          isDoctor ? " by the doctor" : ""
        }.`,
        link: "/appointments?tab=cancelled",
      })
    );
  }
  if (!isDoctor) {
    notes.push(
      notify(appointment.doctorId._id, {
        type: "appointment",
        content: `${fullName(appointment.userId)} cancelled their visit on ${slot}. The slot is open again.`,
        link: "/appointments?view=doctor&tab=cancelled",
      })
    );
  }
  await Promise.all(notes);

  res.json({ message: "Visit cancelled" });
}

export async function rescheduleAppointment(req, res) {
  const appointment = await loadAppointment(req.params.id);
  if (!appointment.userId._id.equals(req.user._id)) {
    throw forbidden("Only the patient can move this visit");
  }
  if (appointment.status !== "booked") throw badRequest("This visit can no longer be moved");

  const { date, time } = req.body;
  if (!isDate(date) || !isTime(time)) throw badRequest("Pick a new date and time");
  if (date === appointment.date && time === appointment.time) {
    throw badRequest("That's the time you already have");
  }

  const doctor = await Doctor.findOne({ _id: appointment.doctor, isDoctor: true });
  if (!doctor) throw notFound("This doctor is no longer taking bookings");

  await assertSlotFree(doctor, date, time, { ignore: appointment._id });
  if (
    await Appointment.exists({
      userId: req.user._id,
      date,
      time,
      active: true,
      _id: { $ne: appointment._id },
    })
  ) {
    throw conflict("You already have a visit booked at that time");
  }

  const previous = when(appointment);
  appointment.date = date;
  appointment.time = time;
  appointment.startsAt = startsAt(date, time);
  try {
    await appointment.save();
  } catch (error) {
    if (isDuplicateKey(error)) throw conflict(SLOT_TAKEN);
    throw error;
  }

  await notify(appointment.doctorId._id, {
    type: "appointment",
    content: `${fullName(appointment.userId)} moved their visit from ${previous} to ${when(appointment)}.`,
    link: "/appointments?view=doctor",
  });

  res.json({ message: "Visit rescheduled", date, time });
}
