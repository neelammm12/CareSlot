import bcrypt from "bcryptjs";
import { signToken } from "../middleware/auth.js";
import { Doctor } from "../models/Doctor.js";
import { User } from "../models/User.js";
import { badRequest, conflict, isDuplicateKey } from "../utils/http.js";
import { isEmail, picture, text } from "../utils/validate.js";

const PASSWORD_MIN = 6;

export function checkPassword(value, label = "Password") {
  if (typeof value !== "string" || value.length < PASSWORD_MIN) {
    throw badRequest(`${label} must be at least ${PASSWORD_MIN} characters`);
  }
  if (value.length > 72) throw badRequest(`${label} must be under 72 characters`);
  return value;
}

export async function register(req, res) {
  const firstname = text(req.body.firstname, "First name", { min: 2, max: 40 });
  const lastname = text(req.body.lastname, "Last name", { min: 1, max: 40 });
  const email = String(req.body.email || "").trim().toLowerCase();
  if (!isEmail(email)) throw badRequest("Enter a valid email address");
  const password = checkPassword(req.body.password);
  const pic = picture(req.body.pic);

  if (await User.exists({ email })) throw conflict("An account with this email already exists");

  let user;
  try {
    user = await User.create({
      firstname,
      lastname,
      email,
      pic,
      password: await bcrypt.hash(password, 10),
    });
  } catch (error) {
    if (isDuplicateKey(error)) throw conflict("An account with this email already exists");
    throw error;
  }

  res.status(201).json({ token: signToken(user), user, doctor: null });
}

export async function login(req, res) {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  if (!email || !password) throw badRequest("Enter your email and password");

  const user = await User.findOne({ email }).select("+password");
  const matches = user ? await bcrypt.compare(password, user.password) : false;
  if (!matches) throw badRequest("That email and password don't match");

  const doctor = await Doctor.findOne({ userId: user._id });
  res.json({ token: signToken(user), user, doctor });
}

export async function me(req, res) {
  const doctor = await Doctor.findOne({ userId: req.user._id });
  res.json({ user: req.user, doctor });
}
