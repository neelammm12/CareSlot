import mongoose from "mongoose";

const { Schema } = mongoose;

const appointmentSchema = new Schema(
  {
    // The patient.
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    // The doctor's user account, and their practice profile.
    doctorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    doctor: { type: Schema.Types.ObjectId, ref: "Doctor", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    time: { type: String, required: true }, // HH:mm
    startsAt: { type: Date, required: true },
    reason: { type: String, trim: true, maxlength: 400, default: "" },
    status: {
      type: String,
      enum: ["booked", "completed", "cancelled"],
      default: "booked",
    },
    // Cancelled appointments stop holding their slot.
    active: { type: Boolean, default: true },
    cancelledBy: { type: String, enum: ["patient", "doctor", "admin", null], default: null },
    reviewed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// One live appointment per doctor per slot. The database enforces it, so two
// people confirming the same slot at the same moment cannot both succeed.
appointmentSchema.index(
  { doctorId: 1, date: 1, time: 1 },
  { unique: true, partialFilterExpression: { active: true } }
);
appointmentSchema.index({ userId: 1, startsAt: -1 });
appointmentSchema.index({ doctorId: 1, startsAt: -1 });

appointmentSchema.set("toJSON", {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

export const Appointment = mongoose.model("Appointment", appointmentSchema);
