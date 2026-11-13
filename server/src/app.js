import fs from "node:fs";
import path from "node:path";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { config } from "./config/env.js";
import { apiNotFound, errorHandler } from "./middleware/errors.js";
import { api } from "./routes/index.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");

  // Needed for correct client addresses when hosted behind a reverse proxy.
  if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:", "blob:"],
          fontSrc: ["'self'", "data:"],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
    })
  );

  // The client is normally served from this same origin. Set CORS_ORIGIN
  // (comma separated) only when hosting the front end somewhere else.
  if (config.corsOrigin) {
    app.use(cors({ origin: config.corsOrigin.split(",").map((origin) => origin.trim()) }));
  }

  // Profile pictures arrive as small data URLs, hence the roomier limit.
  app.use(express.json({ limit: "600kb" }));

  app.use("/api", api);
  app.use("/api", apiNotFound);

  // Serve the built client when it exists (after `npm run build`).
  const dist = path.join(config.root, "client", "dist");
  const indexFile = path.join(dist, "index.html");
  if (fs.existsSync(indexFile)) {
    app.use(
      "/assets",
      express.static(path.join(dist, "assets"), { immutable: true, maxAge: "1y", fallthrough: false })
    );
    app.use(express.static(dist, { index: false, maxAge: "1h" }));
    app.use((req, res, next) => {
      if (req.method !== "GET" && req.method !== "HEAD") return next();
      res.sendFile(indexFile);
    });
  } else {
    app.get("/", (_req, res) => {
      res
        .type("text/plain")
        .send("CareSlot API is running.\nRun `npm run dev` for the web app, or `npm run build` to bundle it.");
    });
  }

  app.use(errorHandler);
  return app;
}
