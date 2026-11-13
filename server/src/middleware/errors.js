import { config } from "../config/env.js";

export function apiNotFound(req, res) {
  res.status(404).json({ message: `No such endpoint: ${req.method} ${req.originalUrl}` });
}

// Express recognises error handlers by their four arguments.
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, _req, res, _next) {
  // Validation and cast problems raised by the database layer are the
  // caller's fault, not the server's.
  if (error?.name === "ValidationError") {
    const first = Object.values(error.errors || {})[0];
    return res.status(400).json({ message: first?.message || "Invalid data" });
  }
  if (error?.name === "CastError") {
    return res.status(400).json({ message: "Invalid identifier" });
  }
  if (error?.type === "entity.too.large") {
    return res.status(413).json({ message: "That upload is too large" });
  }
  if (error?.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Malformed request body" });
  }

  const status = Number.isInteger(error?.status) ? error.status : 500;
  if (status >= 500) {
    console.error(error);
    return res.status(status).json({
      message: config.isProd ? "Something went wrong on our side" : error.message,
    });
  }
  return res.status(status).json({ message: error.message });
}
