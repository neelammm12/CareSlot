import mongoose from "mongoose";
import { badRequest } from "./http.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export const isEmail = (value) => typeof value === "string" && EMAIL.test(value.trim());
export const isTime = (value) => typeof value === "string" && TIME.test(value);
export const isObjectId = (value) =>
  typeof value === "string" && mongoose.isValidObjectId(value);

/** Accepts only real calendar dates written as YYYY-MM-DD. */
export function isDate(value) {
  if (typeof value !== "string" || !DATE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

/** Trimmed string within length bounds, or a 400 naming the field. */
export function text(value, label, { min = 0, max = 500, required = true } = {}) {
  if (value === undefined || value === null || value === "") {
    if (required && min > 0) throw badRequest(`${label} is required`);
    return "";
  }
  if (typeof value !== "string") throw badRequest(`${label} must be text`);
  const trimmed = value.trim();
  if (trimmed.length < min) {
    throw badRequest(
      min === 1 ? `${label} is required` : `${label} must be at least ${min} characters`
    );
  }
  if (trimmed.length > max) throw badRequest(`${label} must be under ${max} characters`);
  return trimmed;
}

/** Finite number within bounds, or a 400 naming the field. */
export function number(value, label, { min = 0, max = Number.MAX_SAFE_INTEGER, integer = false } = {}) {
  const parsed = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  if (typeof parsed !== "number" || !Number.isFinite(parsed)) {
    throw badRequest(`${label} must be a number`);
  }
  if (integer && !Number.isInteger(parsed)) throw badRequest(`${label} must be a whole number`);
  if (parsed < min || parsed > max) {
    throw badRequest(`${label} must be between ${min} and ${max}`);
  }
  return parsed;
}

export function objectId(value, label = "id") {
  if (!isObjectId(value)) throw badRequest(`Invalid ${label}`);
  return value;
}

/**
 * Profile pictures are either one of the bundled avatars or a small image
 * the browser has already resized and encoded as a data URL.
 */
export function picture(value) {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string") throw badRequest("Invalid profile picture");
  if (/^\/avatars\/[\w-]+\.svg$/.test(value)) return value;
  if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value)) {
    if (value.length > 400_000) throw badRequest("Profile picture is too large");
    return value;
  }
  throw badRequest("Invalid profile picture");
}

export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
