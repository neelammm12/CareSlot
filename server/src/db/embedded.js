import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { config } from "../config/env.js";
import { ensureWindowsMongod } from "./fetch-mongod-win.js";

/** Asks the database to flush and exit on its own before we stop it. */
async function shutDownCleanly(uri) {
  let connection;
  try {
    connection = await mongoose
      .createConnection(uri, { serverSelectionTimeoutMS: 3000 })
      .asPromise();
    // The server drops the connection as it exits, which surfaces as an error.
    await connection.db.admin().command({ shutdown: 1, force: true });
  } catch {
    // Either it is already gone or it went down mid-reply. Both are fine.
  } finally {
    await connection?.close().catch(() => {});
  }
}

/**
 * Runs a private MongoDB server out of the project's data directory, so the
 * app works without installing a database or signing up for a hosted one.
 * Data is kept on disk between runs.
 */
export async function startEmbeddedMongo({ log = console.log } = {}) {
  const { port, version, dbName } = config.embedded;
  const dbPath = path.join(config.dataDir, "db");
  fs.mkdirSync(dbPath, { recursive: true });

  const binary = { version };
  if (process.platform === "win32" && process.arch === "x64") {
    try {
      binary.systemBinary = await ensureWindowsMongod({
        version,
        dir: path.join(config.dataDir, "bin"),
        log,
      });
    } catch (error) {
      log(`Quick download unavailable (${error.message}); fetching the full archive instead.`);
    }
  }

  const server = await MongoMemoryServer.create({
    binary,
    instance: {
      port,
      dbPath,
      dbName,
      ip: "127.0.0.1",
      storageEngine: "wiredTiger",
      launchTimeout: 90_000,
    },
  });
  const uri = server.getUri(dbName);

  return {
    uri,
    async stop() {
      await shutDownCleanly(uri);
      // Leave the data files where they are.
      await server.stop({ doCleanup: false }).catch(() => {});
    },
  };
}
