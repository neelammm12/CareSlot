/**
 * Loads the sample data set.
 *
 *   npm run seed              add sample data to an empty database
 *   npm run seed -- --reset   wipe everything first, then load sample data
 */
import { connectDatabase } from "../src/db/connect.js";
import { User } from "../src/models/User.js";
import { DEMO_ACCOUNTS } from "../src/seed/accounts.js";
import { clearAll, seedDemoData } from "../src/seed/seed.js";

const reset = process.argv.includes("--reset");
const database = await connectDatabase();

try {
  const existing = await User.estimatedDocumentCount();
  if (existing > 0 && !reset) {
    console.log(`The database already has ${existing} accounts, so nothing was changed.`);
    console.log("Run `npm run seed -- --reset` to replace everything with the sample data.");
  } else {
    if (reset) await clearAll();
    const summary = await seedDemoData();
    console.log(
      `Loaded ${summary.doctors} doctors, ${summary.users} accounts, ${summary.visits} visits and ${summary.reviews} reviews.`
    );
    console.log("\nDemo sign-ins:");
    for (const account of DEMO_ACCOUNTS) {
      console.log(`  ${account.label.padEnd(8)} ${account.email}  /  ${account.password}`);
    }
  }
} finally {
  await database.close();
}
