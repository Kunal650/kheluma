// Kheluma daily board snapshot (Wave 18, Task 155).
// Zero dependencies. Board numbers (ledger/users/revenue) chaar jagah
// likhe hain; ye tool tools/check-board.mjs se wahi numbers padhkar
// pehle consistency verify karta hai, phir docs/board-history.csv mein
// aaj ki date ke saath ek row append karta hai. Usi date ki row pehle
// se ho to wo update hoti hai (duplicate date kabhi nahi banti), taaki
// din mein kitni bhi baar chalao, CSV mein ek din = ek row rahe aur
// row din ke aakhri verified numbers dikhaye.
//
// Board inconsistent ho (check-board FAIL) to snapshot lene se mana
// kar deta hai — galat numbers history mein freeze nahi honge.
// Maujooda CSV malformed ho to bhi ruk jata hai, history overwrite
// nahi karta.
//
//   node tools/board-snapshot.mjs              # aaj (Asia/Kolkata)
//   node tools/board-snapshot.mjs --date 2026-12-28
//   node tools/board-snapshot.mjs --csv <path> # test/alternate file
//
// CSV format: date,ledger,users,revenue_inr
//   date        YYYY-MM-DD
//   ledger      PASS tasks ki ginti (100,000 mein se), sirf number
//   users       verified users, sirf number
//   revenue_inr verified revenue rupayon mein, sirf number (₹ nahi)
//
// Initial CSV (2026-12-28) mein ek hi row hai kyunki ledger history
// ke saare waves (1-17, ledger 30 -> 147) ek hi din 2026-12-28 ko
// hue — purani dates invent karke intraday wave totals ko alag-alag
// din dikhana jhooth hota. Users 0, revenue 0 pure samay rahe.
// Functions export hain taaki tests fixture/temp files par bina asli
// CSV chhuye check kar saken (test/board-snapshot.test.js).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { checkBoard, readBoardFiles } from "./check-board.mjs";

export const CSV_HEADER = "date,ledger,users,revenue_inr";
export const DEFAULT_CSV_REL = "docs/board-history.csv";

// Asia/Kolkata ki aaj ki date YYYY-MM-DD mein — board India ke din
// ke hisaab se chalta hai, machine ke timezone se nahi.
export function todayIST(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

// Sakht date validation: format ke saath asli calendar date bhi
// (2026-02-30 jaisi date history mein nahi jayegi).
export function isValidDateString(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value ?? ""))) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
  );
}

function assertNonNegativeInt(name, value) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`${name} non-negative integer hona chahiye, mila: ${value}`);
  }
}

// check-board summary se ek CSV row. Summary ke numbers null hon
// (mismatch) to yahan bhi rukega, chahe caller check bhool jaye.
export function rowFromSummary(summary, date) {
  if (!isValidDateString(date)) {
    throw new Error(`date YYYY-MM-DD (asli calendar date) honi chahiye, mili: ${date}`);
  }
  assertNonNegativeInt("ledger", summary?.ledger);
  assertNonNegativeInt("users", summary?.users);
  assertNonNegativeInt("revenue", summary?.revenue);
  return {
    date,
    ledger: summary.ledger,
    users: summary.users,
    revenue_inr: summary.revenue,
  };
}

// CSV text -> rows [{date, ledger, users, revenue_inr}].
// Header exact hona chahiye; har row sakhti se parse hoti hai aur
// duplicate date mile to error — chupchaap history "theek" nahi
// karta, insaan ko dikhata hai ki file kharab hai.
export function parseCsv(text) {
  const lines = String(text ?? "")
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "");
  if (lines.length === 0) return [];
  if (lines[0].trim() !== CSV_HEADER) {
    throw new Error(
      `CSV header "${CSV_HEADER}" hona chahiye, mila: "${lines[0].trim()}"`,
    );
  }
  const rows = [];
  const seen = new Set();
  for (const line of lines.slice(1)) {
    const m = line.trim().match(/^(\d{4}-\d{2}-\d{2}),(\d+),(\d+),(\d+)$/);
    if (!m || !isValidDateString(m[1])) {
      throw new Error(`CSV row malformed hai: "${line.trim()}"`);
    }
    if (seen.has(m[1])) {
      throw new Error(`CSV mein duplicate date hai: ${m[1]}`);
    }
    seen.add(m[1]);
    if (![m[2], m[3], m[4]].every((v) => Number.isSafeInteger(Number(v)))) {
      throw new Error(`CSV row malformed hai: "${line.trim()}"`);
    }
    rows.push({
      date: m[1],
      ledger: Number(m[2]),
      users: Number(m[3]),
      revenue_inr: Number(m[4]),
    });
  }
  return rows;
}

// Rows -> CSV text, date ke order mein sorted, aakhri newline ke saath.
export function formatCsv(rows) {
  const sorted = [...rows].sort((a, b) => a.date.localeCompare(b.date));
  const body = sorted.map(
    (r) => `${r.date},${r.ledger},${r.users},${r.revenue_inr}`,
  );
  return [CSV_HEADER, ...body].join("\n") + "\n";
}

// Ek row upsert karo: date nayi ho to append (action "added"),
// date pehle se ho to usi row ko naye numbers se badlo ("updated"),
// numbers bhi wahi hon to "unchanged". Input rows mutate nahi hote.
export function upsertRow(rows, row) {
  const idx = rows.findIndex((r) => r.date === row.date);
  if (idx === -1) return { rows: [...rows, row], action: "added" };
  const prev = rows[idx];
  if (
    prev.ledger === row.ledger &&
    prev.users === row.users &&
    prev.revenue_inr === row.revenue_inr
  ) {
    return { rows: [...rows], action: "unchanged" };
  }
  const next = [...rows];
  next[idx] = row;
  return { rows: next, action: "updated" };
}

// Poora snapshot: board padho -> check-board se verify -> CSV upsert
// -> likho. files override tests ke liye hai (fixture board texts);
// asli run mein rootDir se chaaro board files padhi jati hain.
// Return: { action, row, csvPath, totalRows }
export function snapshotBoard({ rootDir, csvPath, date, files } = {}) {
  const result = checkBoard(files ?? readBoardFiles(rootDir));
  if (!result.ok) {
    throw new Error(
      `board inconsistent hai, snapshot nahi liya:\n  - ${result.problems.join("\n  - ")}`,
    );
  }
  const row = rowFromSummary(result.summary, date ?? todayIST());
  const existing = existsSync(csvPath) ? parseCsv(readFileSync(csvPath, "utf8")) : [];
  const { rows, action } = upsertRow(existing, row);
  if (action !== "unchanged") writeFileSync(csvPath, formatCsv(rows), "utf8");
  return { action, row, csvPath, totalRows: rows.length };
}

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--date") opts.date = argv[++i];
    else if (argv[i] === "--csv") opts.csv = argv[++i];
    else throw new Error(`unknown argument: ${argv[i]} (sirf --date / --csv)`);
  }
  if (opts.date !== undefined && !isValidDateString(opts.date)) {
    throw new Error(`--date YYYY-MM-DD (asli calendar date) honi chahiye, mili: ${opts.date}`);
  }
  return opts;
}

function main() {
  const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
  try {
    const opts = parseArgs(process.argv.slice(2));
    const csvPath = opts.csv ?? join(rootDir, DEFAULT_CSV_REL);
    const { action, row, totalRows } = snapshotBoard({
      rootDir,
      csvPath,
      date: opts.date,
    });
    const verb =
      action === "added"
        ? "row append hui"
        : action === "updated"
          ? "usi date ki row update hui"
          : "row pehle se wahi thi, kuch nahi badla";
    console.log(
      `Board snapshot ${action}: ${row.date},${row.ledger},${row.users},${row.revenue_inr} ` +
        `(${verb}; ${csvPath} mein kul ${totalRows} row${totalRows === 1 ? "" : "s"})`,
    );
  } catch (err) {
    console.error(`Board snapshot FAIL: ${err.message}`);
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
