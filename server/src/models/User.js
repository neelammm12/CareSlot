import mongoose from "mongoose";

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    firstname: { type: String, required: true, trim: true, minlength: 2, maxlength: 40 },
    lastname: { type: String, required: true, trim: true, minlength: 1, maxlength: 40 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    isAdmin: { type: Boolean, default: false },
    isDoctor: { type: Boolean, default: false },
    // Where the user stands with a doctor application.
    status: {
      type: String,
      enum: ["none", "pending", "accepted", "rejected"],
      default: "none",
    },
    age: { type: Number, min: 0, max: 130, default: null },
    gender: { type: String, enum: ["male", "female", "other", "neither"], default: "neither" },
    mobile: { type: String, trim: true, maxlength: 20, default: "" },
    address: { type: String, trim: true, maxlength: 300, default: "" },
    pic: { type: String, default: "" },
    favorites: [{ type: Schema.Types.ObjectId, ref: "Doctor" }],
  },
  { timestamps: true }
);

userSchema.set("toJSON", {
  transform(_doc, ret) {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

export const User = mongoose.model("User", userSchema);
