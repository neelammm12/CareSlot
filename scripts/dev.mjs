/**
 * Development runner: `npm run dev`
 *
 * Starts the embedded database (unless MONGO_URI points somewhere else),
 * then the API with auto-restart and the Vite dev server, and shuts all of
 * it down together. The database stays up while the API restarts on edits.
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));

if (!fs.existsSync(path.join(root, "node_modules"))) {
  console.error("Dependencies are missing. Run `npm install` first.");
  process.exit(1);
}

const { config } = await import("../server/src/config/env.js");
const { portInUse } = await import("../server/src/db/port.js");

const colour = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code, text) => (colour ? `\x1b[${code}m${text}\x1b[0m` : text);
const label = {
  db: paint("33", "db  "),
  api: paint("36", "api "),
  web: paint("35", "web "),
};
const say = (who, line) => console.log(`${label[who]} ${paint("2", "│")} ${line}`);

/* -------------------------------- database -------------------------------- */

let database = null;
if (config.mongoUri) {
  say("db", "using MONGO_URI from .env");
} else if (await portInUse(config.embedded.port)) {
  say("db", `embedded database already running on port ${config.embedded.port}`);
} else {
  say("db", "starting the embedded database...");
  const { startEmbeddedMongo } = await import("../server/src/db/embedded.js");
  try {
    database = await startEmbeddedMongo({ log: (line) => say("db", line) });
  } catch (error) {
    console.error(`\nThe embedded database could not start: ${error.message}`);
    console.error("Set MONGO_URI in .env to use your own MongoDB instead.");
    process.exit(1);
  }
  say("db", `ready on port ${config.embedded.port} (data in .data/db)`);
}

/* -------------------------------- processes -------------------------------- */

const children = [];
let stopping = false;

function run(who, args, cwd) {
  const child = spawn(process.execPath, args, {
    cwd,
    env: { ...process.env, FORCE_COLOR: colour ? "1" : "0" },
    stdio: ["ignore", "pipe", "pipe"],
  });

  for (const stream of [child.stdout, child.stderr]) {
    let pending = "";
    stream.setEncoding("utf8");
    stream.on("data", (chunk) => {
      const lines = (pending + chunk).split(/\r?\n/);
      pending = lines.pop();
      for (const line of lines) if (line.trim()) say(who, line);
    });
    stream.on("end", () => pending.trim() && say(who, pending));
  }

  child.on("exit", (code) => {
    if (stopping) return;
    say(who, `stopped unexpectedly (exit code ${code ?? "unknown"})`);
    shutdown(1);
  });
  children.push(child);
}

function stopChild(child) {
  if (child.exitCode !== null || child.killed) return;
  if (process.platform === "win32") {
    // Take the whole tree down; the API runs as a child of the file watcher.
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    child.kill("SIGTERM");
  }
}

async function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  children.forEach(stopChild);
  if (database) {
    say("db", "stopping...");
    await database.stop();
  }
  process.exit(code);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

const clientDir = path.join(root, "client");
const require = createRequire(path.join(clientDir, "package.json"));
const vitePackage = require.resolve("vite/package.json");
const viteBin = path.join(path.dirname(vitePackage), require(vitePackage).bin.vite);

run("api", ["--watch", "--watch-preserve-output", "src/index.js"], path.join(root, "server"));
run("web", [viteBin], clientDir);
