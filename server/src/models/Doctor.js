import mongoose from "mongoose";
import { DEFAULT_AVAILABILITY, SLOT_LENGTHS } from "../utils/schedule.js";

const { Schema } = mongoose;

const availabilitySchema = new Schema(
  {
    // 0 is Sunday, 6 is Saturday.
    days: { type: [Number], default: () => [...DEFAULT_AVAILABILITY.days] },
    start: { type: String, default: DEFAULT_AVAILABILITY.start },
    end: { type: String, default: DEFAULT_AVAILABILITY.end },
    slotMinutes: { type: Number, enum: SLOT_LENGTHS, default: DEFAULT_AVAILABILITY.slotMinutes },
  },
  { _id: false }
);

const doctorSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    specialization: { type: String, required: true, trim: true, maxlength: 60 },
    experience: { type: Number, required: true, min: 0, max: 70 },
    fees: { type: Number, required: true, min: 0 },
    about: { type: String, trim: true, maxlength: 1200, default: "" },
    qualifications: { type: String, trim: true, maxlength: 200, default: "" },
    clinic: { type: String, trim: true, maxlength: 120, default: "" },
    languages: { type: [String], default: () => ["English"] },
    availability: { type: availabilitySchema, default: () => ({}) },
    // Set once an administrator approves the application.
    isDoctor: { type: Boolean, default: false },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

doctorSchema.index({ isDoctor: 1, specialization: 1 });

doctorSchema.set("toJSON", {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

export const Doctor = mongoose.model("Doctor", doctorSchema);
