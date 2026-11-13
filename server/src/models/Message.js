import mongoose from "mongoose";

const { Schema } = mongoose;

/** A note sent through the contact form, read by administrators. */
const messageSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: ["new", "resolved"], default: "new" },
  },
  { timestamps: true }
);

messageSchema.set("toJSON", {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

export const Message = mongoose.model("Message", messageSchema);
