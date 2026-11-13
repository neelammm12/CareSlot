import mongoose from "mongoose";
import { config } from "../config/env.js";
import { portInUse } from "./port.js";

mongoose.set("strictQuery", true);

/**
 * Connects to MONGO_URI when one is configured. Otherwise uses the embedded
 * database: joins it if it is already running (the dev runner keeps one up
 * across API restarts), or starts it. Returns how to shut down again.
 */
export async function connectDatabase({ log = console.log } = {}) {
  if (config.mongoUri) {
    await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 15_000 });
    return { embedded: false, close: () => mongoose.disconnect() };
  }

  const { port, dbName } = config.embedded;
  if (await portInUse(port)) {
    await mongoose.connect(`mongodb://127.0.0.1:${port}/${dbName}`, {
      serverSelectionTimeoutMS: 15_000,
    });
    return { embedded: true, close: () => mongoose.disconnect() };
  }

  const { startEmbeddedMongo } = await import("./embedded.js");
  log("No MONGO_URI set, starting the embedded database...");
  const embedded = await startEmbeddedMongo({ log });
  await mongoose.connect(embedded.uri);

  return {
    embedded: true,
    close: async () => {
      await mongoose.disconnect();
      await embedded.stop();
    },
  };
}
