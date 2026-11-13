/**
 * `npm run db:reset` clears the embedded database. The sample data is loaded
 * again the next time the app starts.
 */
import fs from "node:fs";
import path from "node:path";

const { config } = await import("../server/src/config/env.js");
const { portInUse } = await import("../server/src/db/port.js");

if (config.mongoUri) {
  console.log("MONGO_URI is set, so there is no embedded database to clear.");
  console.log("To reload the sample data into that database run: npm run seed -- --reset");
  process.exit(0);
}

if (await portInUse(config.embedded.port)) {
  console.error("The embedded database is running. Stop `npm run dev` (or `npm start`) first.");
  process.exit(1);
}

fs.rmSync(path.join(config.dataDir, "db"), { recursive: true, force: true });
console.log("Embedded database cleared. Sample data will be loaded on the next start.");
