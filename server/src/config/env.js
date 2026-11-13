import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const root = path.resolve(fileURLToPath(new URL("../../..", import.meta.url)));

dotenv.config({ path: path.join(root, ".env"), quiet: true });

const dataDir = process.env.DATA_DIR
  ? path.resolve(root, process.env.DATA_DIR)
  : path.join(root, ".data");

const flag = (value) => {
  if (value === undefined || value === "") return undefined;
  return ["1", "true", "yes", "on"].includes(String(value).toLowerCase());
};

/**
 * Signing key for session tokens. Taken from JWT_SECRET when provided,
 * otherwise generated once and kept in the local data directory so that
 * sessions survive restarts without any manual setup.
 */
function resolveJwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;

  const file = path.join(dataDir, "jwt.secret");
  if (fs.existsSync(file)) {
    const saved = fs.readFileSync(file, "utf8").trim();
    if (saved) return saved;
  }

  const generated = crypto.randomBytes(48).toString("hex");
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(file, generated, { mode: 0o600 });
  return generated;
}

export const config = {
  root,
  dataDir,
  isProd: process.env.NODE_ENV === "production",
  port: Number(process.env.PORT) || 5000,
  mongoUri: (process.env.MONGO_URI || "").trim(),
  corsOrigin: (process.env.CORS_ORIGIN || "").trim(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  // undefined means "decide automatically" (on for the embedded database).
  demoMode: flag(process.env.DEMO_MODE),
  embedded: {
    port: Number(process.env.EMBEDDED_DB_PORT) || 27027,
    version: process.env.EMBEDDED_DB_VERSION || "8.0.4",
    dbName: "careslot",
  },
  // How far ahead patients may book, in days.
  bookingWindowDays: 30,
  get jwtSecret() {
    const value = resolveJwtSecret();
    Object.defineProperty(this, "jwtSecret", { value, writable: false });
    return value;
  },
};
