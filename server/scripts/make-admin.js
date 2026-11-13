/**
 * Grants (or removes) administrator rights for an existing account.
 *
 *   npm run make-admin -- someone@example.com
 *   npm run make-admin -- someone@example.com --revoke
 */
import { connectDatabase } from "../src/db/connect.js";
import { User } from "../src/models/User.js";

const email = process.argv.slice(2).find((arg) => !arg.startsWith("--"));
const revoke = process.argv.includes("--revoke");

if (!email) {
  console.error("Usage: npm run make-admin -- <email> [--revoke]");
  process.exit(1);
}

const database = await connectDatabase();

try {
  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user) {
    console.error(`No account found for ${email}. Register it in the app first.`);
    process.exitCode = 1;
  } else if (!revoke && user.isDoctor) {
    console.error("This account holds a practice. Use a separate account for administration.");
    process.exitCode = 1;
  } else {
    user.isAdmin = !revoke;
    await user.save();
    console.log(`${user.email} is ${revoke ? "no longer" : "now"} an administrator.`);
    console.log("Reload the app for the change to show.");
  }
} finally {
  await database.close();
}
