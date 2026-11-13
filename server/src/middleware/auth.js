import jwt from "jsonwebtoken";
import { config } from "../config/env.js";
import { User } from "../models/User.js";
import { forbidden, unauthorized } from "../utils/http.js";

export function signToken(user) {
  return jwt.sign({ userId: user._id.toString(), isAdmin: user.isAdmin }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

function readToken(req) {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7).trim() : "";
}

async function resolveUser(token) {
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    return null;
  }
  return User.findById(payload.userId);
}

/** Requires a valid session; the account is loaded fresh on every request. */
export async function requireAuth(req, _res, next) {
  const token = readToken(req);
  if (!token) throw unauthorized();

  const user = await resolveUser(token);
  if (!user) throw unauthorized("Your session has expired. Please sign in again.");

  req.user = user;
  next();
}

/** Attaches the user when a valid session is present, and carries on either way. */
export async function optionalAuth(req, _res, next) {
  const token = readToken(req);
  if (token) req.user = (await resolveUser(token)) || undefined;
  next();
}

/** Must run after requireAuth. Checks the live account, not the token claim. */
export function requireAdmin(req, _res, next) {
  if (!req.user?.isAdmin) throw forbidden("Only administrators can do this");
  next();
}
