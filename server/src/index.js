import { createApp } from "./app.js";
import { config } from "./config/env.js";
import { runtime } from "./config/runtime.js";
import { connectDatabase } from "./db/connect.js";
import { DEMO_ACCOUNTS } from "./seed/accounts.js";
import { hasDemoAccounts, seedIfEmpty } from "./seed/seed.js";

const log = (message) => console.log(message);

let database;
try {
  database = await connectDatabase({ log });
} catch (error) {
  console.error("\nCould not connect to the database.");
  console.error(error.message);
  if (config.mongoUri) console.error("Check MONGO_URI in your .env file.");
  process.exit(1);
}

runtime.embedded = database.embedded;

// Sample data: on by default with the embedded database, off otherwise.
const wantsDemo = config.demoMode ?? runtime.embedded;
if (wantsDemo) {
  if (await seedIfEmpty()) log("Loaded sample doctors, patients and visits.");
  runtime.demo = await hasDemoAccounts();
}

const app = createApp();
const server = app.listen(config.port, () => {
  log(`\nCareSlot API listening on http://localhost:${config.port}`);
  log(`Database: ${runtime.embedded ? "embedded (files in .data/db)" : "external MONGO_URI"}`);
  if (runtime.demo) {
    log("\nDemo sign-ins:");
    for (const account of DEMO_ACCOUNTS) {
      log(`  ${account.label.padEnd(8)} ${account.email}  /  ${account.password}`);
    }
  }
  if (config.isProd && !process.env.JWT_SECRET) {
    log("\nNote: JWT_SECRET is not set, using a generated key stored in the data directory.");
  }
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`\nPort ${config.port} is already in use. Set PORT in .env to use another one.`);
  } else {
    console.error(error);
  }
  process.exit(1);
});

let closing = false;
async function shutdown() {
  if (closing) return;
  closing = true;
  server.close();
  try {
    await database.close();
  } finally {
    process.exit(0);
  }
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
