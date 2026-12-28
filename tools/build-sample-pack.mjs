// Kheluma free sample pack zip builder (Wave 4, Task 52).
// Zero dependencies: the zip container is written by hand (local file
// headers + central directory + end record) and each file is deflated
// with Node's built-in zlib. No external packages, no network.
//
//   node tools/build-sample-pack.mjs [output.zip]
//
// Default output: ./kheluma-sample-pack.zip in the current directory.
// The zip is a build artifact for download — do NOT commit it to the
// repo; commit the script and assets/sample-pack/ sources instead.
// Entries live under a single kheluma-sample-pack/ folder, are sorted
// by name, and carry a fixed timestamp, so rebuilding the same assets
// produces a byte-identical zip.
import { deflateRawSync } from "node:zlib";
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const PACK_DIR_NAME = "kheluma-sample-pack";
const FIXED_DOS_TIME = 0; // 00:00:00
const FIXED_DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1; // 2026-01-01

// ---- CRC32 (same table approach as tools/make-icons.mjs) -----------------
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

export function crc32(buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) {
    c = CRC_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Build a zip archive Buffer from entries: [{ name, data: Buffer }].
 * Names use forward slashes. Each entry is deflate-compressed
 * (method 8); timestamps are fixed for reproducible builds.
 */
export function buildZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  for (const entry of entries) {
    const nameBytes = Buffer.from(entry.name, "utf8");
    const data = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data);
    const compressed = deflateRawSync(data, { level: 9 });
    const crc = crc32(data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); // local file header signature
    local.writeUInt16LE(20, 4); // version needed (deflate)
    local.writeUInt16LE(0x0800, 6); // flags: UTF-8 file names
    local.writeUInt16LE(8, 8); // method: deflate
    local.writeUInt16LE(FIXED_DOS_TIME, 10);
    local.writeUInt16LE(FIXED_DOS_DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    local.writeUInt16LE(0, 28); // extra field length
    localParts.push(local, nameBytes, compressed);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); // central directory signature
    central.writeUInt16LE(20, 4); // version made by
    central.writeUInt16LE(20, 6); // version needed
    central.writeUInt16LE(0x0800, 8); // flags: UTF-8
    central.writeUInt16LE(8, 10); // method: deflate
    central.writeUInt16LE(FIXED_DOS_TIME, 12);
    central.writeUInt16LE(FIXED_DOS_DATE, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    // extra/comment/disk/internal attrs stay 0
    central.writeUInt32LE((0o100644 << 16) >>> 0, 38); // external attrs: regular file 0644
    central.writeUInt32LE(offset, 42); // local header offset
    centralParts.push(central, nameBytes);

    offset += local.length + nameBytes.length + compressed.length;
  }
  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); // end of central directory signature
  end.writeUInt16LE(entries.length, 8); // entries on this disk
  end.writeUInt16LE(entries.length, 10); // total entries
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16); // central directory offset
  return Buffer.concat([...localParts, ...centralParts, end]);
}

/** Recursively list files under dir, as sorted POSIX-style relative paths. */
export function listPackFiles(sourceDir) {
  const out = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir).sort()) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else out.push(relative(sourceDir, full).split(sep).join("/"));
    }
  };
  walk(sourceDir);
  return out.sort();
}

/**
 * Zip assets/sample-pack/ into outFile (parent folders are created).
 * Returns { outFile, bytes, files } where files are the entry names.
 */
export function buildSamplePack({ sourceDir, outFile } = {}) {
  const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
  const source = sourceDir ?? join(repoRoot, "assets", "sample-pack");
  const target = resolve(outFile ?? join(process.cwd(), "kheluma-sample-pack.zip"));
  const relFiles = listPackFiles(source);
  if (relFiles.length === 0) throw new Error(`no files found in ${source}`);
  const entries = relFiles.map((rel) => ({
    name: `${PACK_DIR_NAME}/${rel}`,
    data: readFileSync(join(source, rel)),
  }));
  const zip = buildZip(entries);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, zip);
  return { outFile: target, bytes: zip.length, files: entries.map((e) => e.name) };
}

/** CLI summary line: 1 par file/byte, 2+ par files/bytes (Wave 40). */
export function samplePackSummaryLine(fileCount, bytes) {
  return `kheluma sample pack: ${fileCount} file${fileCount === 1 ? "" : "s"}, ` +
    `${bytes} byte${bytes === 1 ? "" : "s"}`;
}

const isMain =
  process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (isMain) {
  const { outFile, bytes, files } = buildSamplePack({ outFile: process.argv[2] });
  console.log(samplePackSummaryLine(files.length, bytes));
  for (const name of files) console.log(`  ${name}`);
  console.log(`wrote ${outFile}`);
  console.log("note: build artifact for download — do not commit the zip to the repo.");
}
