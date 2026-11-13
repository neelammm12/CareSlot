import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

/**
 * The official Windows archive of MongoDB weighs in at 600+ MB because it
 * ships debug symbols next to the server. The server itself is under 30 MB
 * compressed, so instead of downloading the whole archive we read the zip
 * index over HTTP range requests and pull out just `bin/mongod.exe`.
 */

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;

async function fetchRange(url, start, end) {
  const res = await fetch(url, { headers: { Range: `bytes=${start}-${end}` } });
  if (res.status !== 206) {
    throw new Error(`range request refused (HTTP ${res.status})`);
  }
  return res;
}

async function readRange(url, start, end) {
  const res = await fetchRange(url, start, end);
  return Buffer.from(await res.arrayBuffer());
}

function findEntry(directory, suffix) {
  let offset = 0;
  while (
    offset + 46 <= directory.length &&
    directory.readUInt32LE(offset) === CENTRAL_SIGNATURE
  ) {
    const method = directory.readUInt16LE(offset + 10);
    const crc = directory.readUInt32LE(offset + 16);
    const compressedSize = directory.readUInt32LE(offset + 20);
    const size = directory.readUInt32LE(offset + 24);
    const nameLength = directory.readUInt16LE(offset + 28);
    const extraLength = directory.readUInt16LE(offset + 30);
    const commentLength = directory.readUInt16LE(offset + 32);
    const headerOffset = directory.readUInt32LE(offset + 42);
    const name = directory.toString("utf8", offset + 46, offset + 46 + nameLength);

    if (name.endsWith(suffix)) {
      return { name, method, crc, compressedSize, size, headerOffset };
    }
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return null;
}

export async function ensureWindowsMongod({ version, dir, log = () => {} }) {
  const target = path.join(dir, `mongod-${version}.exe`);
  if (fs.existsSync(target)) return target;

  const url = `https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-${version}.zip`;

  const head = await fetch(url, { method: "HEAD" });
  if (!head.ok) throw new Error(`archive not reachable (HTTP ${head.status})`);
  const archiveSize = Number(head.headers.get("content-length"));
  if (!archiveSize) throw new Error("archive size unknown");

  // The end-of-central-directory record sits in the last few KB of a zip.
  const tailLength = Math.min(archiveSize, 65_557);
  const tail = await readRange(url, archiveSize - tailLength, archiveSize - 1);
  let eocd = -1;
  for (let i = tail.length - 22; i >= 0; i -= 1) {
    if (tail.readUInt32LE(i) === EOCD_SIGNATURE) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("zip index not found");

  const directorySize = tail.readUInt32LE(eocd + 12);
  const directoryOffset = tail.readUInt32LE(eocd + 16);
  const directory = await readRange(
    url,
    directoryOffset,
    directoryOffset + directorySize - 1
  );

  const entry = findEntry(directory, "/bin/mongod.exe");
  if (!entry) throw new Error("mongod.exe not present in archive");
  if (entry.method !== 8) throw new Error("unexpected compression method");

  const local = await readRange(url, entry.headerOffset, entry.headerOffset + 29);
  if (local.readUInt32LE(0) !== LOCAL_SIGNATURE) {
    throw new Error("corrupt zip entry header");
  }
  const dataStart =
    entry.headerOffset + 30 + local.readUInt16LE(26) + local.readUInt16LE(28);

  fs.mkdirSync(dir, { recursive: true });
  const partial = `${target}.${process.pid}.partial`;
  const megabytes = (entry.compressedSize / 1_048_576).toFixed(0);
  log(`Downloading the MongoDB ${version} server binary (${megabytes} MB, one time only)`);

  let received = 0;
  let lastReported = -1;
  const progress = new Transform({
    transform(chunk, _encoding, done) {
      received += chunk.length;
      const percent = Math.floor((received / entry.compressedSize) * 10) * 10;
      if (percent !== lastReported) {
        lastReported = percent;
        log(`  ${String(percent).padStart(3)}%`);
      }
      done(null, chunk);
    },
  });

  let checksum = 0;
  let written = 0;
  const verify = new Transform({
    transform(chunk, _encoding, done) {
      checksum = zlib.crc32(chunk, checksum);
      written += chunk.length;
      done(null, chunk);
    },
  });

  try {
    const res = await fetchRange(url, dataStart, dataStart + entry.compressedSize - 1);
    await pipeline(
      Readable.fromWeb(res.body),
      progress,
      zlib.createInflateRaw(),
      verify,
      fs.createWriteStream(partial)
    );

    if (written !== entry.size || checksum >>> 0 !== entry.crc >>> 0) {
      throw new Error("downloaded binary failed its integrity check");
    }
    fs.renameSync(partial, target);
  } catch (error) {
    fs.rmSync(partial, { force: true });
    throw error;
  }

  return target;
}
