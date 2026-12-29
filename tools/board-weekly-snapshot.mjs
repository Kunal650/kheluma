// Kheluma weekly board snapshot (Wave 19, Task 159).
// Zero dependencies, cron-ready. Daily snapshot (tools/board-snapshot.mjs,
// Wave 18) docs/board-history.csv mein date/ledger/users/revenue rakhta
// hai; ye weekly wala alag file docs/board-weekly-history.csv mein ISO
// week ke saath ledger/users/revenue/COST rakhta hai, taaki hafte-dar-
// hafte trend ek nazar mein dikhe aur daily schema na toote.
//
// Sach ke niyam:
//   - Numbers sirf tools/check-board.mjs se verified board se aate hain;
//     board inconsistent ho to snapshot mana (exit 1), kuch nahi likhta.
//   - Koi backfill/fake history nahi: file 2026-12-28 ki asal row se
//     shuru hui hai. CLI par --date aaj (Asia/Kolkata) se alag ho to
//     asal write mana hai (past/future date par aaj ke numbers chipkana
//     jhooth hota); alag date sirf --dry-run mein chalegi.
//   - Duplicate week guard: ek ISO week = ek hi row. Usi week dobara
//     chalao to nayi row nahi banti — numbers wahi hon to "unchanged",
//     badle hon to usi row mein latest verified numbers "updated".
//
// Cron-ready vyavhaar:
//   - Koi prompt nahi, stdout par ek line, error stderr par.
//   - Exit codes: 0 = added/updated/unchanged/dry-run ok,
//     1 = board inconsistent / CSV malformed / IO fail,
//     2 = usage galti (unknown flag, galat --date, backdate write).
//   - Write atomic hai (temp file + rename): cron beech mein mare to
//     aadhi CSV history nahi banti.
//   - Asal cron schedule yahan NAHI hai; example line aur note
//     docs/BOARD-WEEKLY-SNAPSHOT.md mein hai, schedule boss karega.
//
//   node tools/board-weekly-snapshot.mjs              # aaj ki week row
//   node tools/board-weekly-snapshot.mjs --dry-run    # sirf dikhao
//   node tools/board-weekly-snapshot.mjs --csv <path> # test/alternate
//
// CSV format: week,date,ledger,users,revenue_inr,cost_inr
//   week        ISO week key, jaise 2026-W53 (date se match hona chahiye)
//   date        snapshot ka din YYYY-MM-DD (Asia/Kolkata)
//   ledger      PASS tasks ki ginti (100,000 mein se), sirf number
//   users       verified users, sirf number
//   revenue_inr verified revenue rupayon mein, sirf number (₹ nahi)
//   cost_inr    verified cost rupayon mein, sirf number (₹ nahi)
//
// Functions export hain taaki tests fixture/temp files par bina asli
// CSV chhuye check kar saken (test/board-weekly-snapshot.test.js).
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { checkBoard, readBoardFiles } from "./check-board.mjs";
import { isValidDateString, todayIST } from "./board-snapshot.mjs";

export const WEEKLY_CSV_HEADER = "week,date,ledger,users,revenue_inr,cost_inr";
export const DEFAULT_WEEKLY_CSV_REL = "docs/board-weekly-history.csv";

// YYYY-MM-DD -> ISO week key "YYYY-Www". ISO niyam: week Somvaar se
// shuru, week ka saal uske Guruvaar ka saal. Saal ke kinare par date
// pichle/agale ISO saal ki week mein ja sakti hai (2027-01-01 =
// 2026-W53) — duplicate guard isi key par lagta hai, calendar saal par
// nahi, warna saal badalte hi ek hi week ki do rows ban jati.
export function isoWeekKey(date) {
  if (!isValidDateString(date)) {
    throw new Error(`date YYYY-MM-DD (asli calendar date) honi chahiye, mili: ${date}`);
  }
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  // Guruvaar par le jao: Mon=1..Sun=7, shift = 4 - dayNumber.
  const dayNumber = dt.getUTCDay() === 0 ? 7 : dt.getUTCDay();
  dt.setUTCDate(dt.getUTCDate() + (4 - dayNumber));
  const isoYear = dt.getUTCFullYear();
  const yearStart = Date.UTC(isoYear, 0, 1);
  const week = Math.ceil(((dt.getTime() - yearStart) / 86400000 + 1) / 7);
  return `${isoYear}-W${String(week).padStart(2, "0")}`;
}

function assertNonNegativeInt(name, value) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`${name} non-negative integer hona chahiye, mila: ${value}`);
  }
}

// check-board summary se ek weekly row. Summary ke numbers null hon
// (mismatch) to yahan bhi rukega, chahe caller check bhool jaye.
export function weeklyRowFromSummary(summary, date) {
  if (!isValidDateString(date)) {
    throw new Error(`date YYYY-MM-DD (asli calendar date) honi chahiye, mili: ${date}`);
  }
  assertNonNegativeInt("ledger", summary?.ledger);
  assertNonNegativeInt("users", summary?.users);
  assertNonNegativeInt("revenue", summary?.revenue);
  assertNonNegativeInt("cost", summary?.cost);
  return {
    week: isoWeekKey(date),
    date,
    ledger: summary.ledger,
    users: summary.users,
    revenue_inr: summary.revenue,
    cost_inr: summary.cost,
  };
}

// CSV text -> rows. Header exact; har row sakhti se parse hoti hai:
// week key date ki asal ISO week se match kare, duplicate week mile to
// error — chupchaap history "theek" nahi karta, insaan ko dikhata hai.
export function parseWeeklyCsv(text) {
  const lines = String(text ?? "")
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "");
  if (lines.length === 0) return [];
  if (lines[0].trim() !== WEEKLY_CSV_HEADER) {
    throw new Error(
      `CSV header "${WEEKLY_CSV_HEADER}" hona chahiye, mila: "${lines[0].trim()}"`,
    );
  }
  const rows = [];
  const seen = new Set();
  for (const line of lines.slice(1)) {
    const m = line
      .trim()
      .match(/^(\d{4}-W\d{2}),(\d{4}-\d{2}-\d{2}),(\d+),(\d+),(\d+),(\d+)$/);
    if (!m || !isValidDateString(m[2])) {
      throw new Error(`CSV row malformed hai: "${line.trim()}"`);
    }
    if (isoWeekKey(m[2]) !== m[1]) {
      throw new Error(
        `CSV row mein week ${m[1]} date ${m[2]} ki ISO week ${isoWeekKey(m[2])} se match nahi karti`,
      );
    }
    if (seen.has(m[1])) {
      throw new Error(`CSV mein duplicate week hai: ${m[1]}`);
    }
    seen.add(m[1]);
    if (![m[3], m[4], m[5], m[6]].every((v) => Number.isSafeInteger(Number(v)))) {
      throw new Error(`CSV row malformed hai: "${line.trim()}"`);
    }
    rows.push({
      week: m[1],
      date: m[2],
      ledger: Number(m[3]),
      users: Number(m[4]),
      revenue_inr: Number(m[5]),
      cost_inr: Number(m[6]),
    });
  }
  return rows;
}

// Rows -> CSV text, week ke order mein sorted, aakhri newline ke saath.
export function formatWeeklyCsv(rows) {
  const sorted = [...rows].sort((a, b) => a.week.localeCompare(b.week));
  const body = sorted.map(
    (r) =>
      `${r.week},${r.date},${r.ledger},${r.users},${r.revenue_inr},${r.cost_inr}`,
  );
  return [WEEKLY_CSV_HEADER, ...body].join("\n") + "\n";
}

// Duplicate week guard ke saath upsert: week nayi ho to append
// ("added"), week pehle se ho aur numbers badle hon to usi row ko
// latest verified numbers + aaj ki date se badlo ("updated"), sab
// wahi ho to "unchanged". Input rows mutate nahi hote.
export function upsertWeekRow(rows, row) {
  const idx = rows.findIndex((r) => r.week === row.week);
  if (idx === -1) return { rows: [...rows, row], action: "added" };
  const prev = rows[idx];
  if (
    prev.date === row.date &&
    prev.ledger === row.ledger &&
    prev.users === row.users &&
    prev.revenue_inr === row.revenue_inr &&
    prev.cost_inr === row.cost_inr
  ) {
    return { rows: [...rows], action: "unchanged" };
  }
  const next = [...rows];
  next[idx] = row;
  return { rows: next, action: "updated" };
}

// Atomic write: pehle usi directory mein temp file, phir rename.
// Cron/process beech mein mare to purani CSV salamat rehti hai.
function writeCsvAtomic(csvPath, text) {
  const tmpPath = `${csvPath}.tmp-${process.pid}`;
  try {
    writeFileSync(tmpPath, text, "utf8");
    renameSync(tmpPath, csvPath);
  } catch (err) {
    try {
      rmSync(tmpPath, { force: true });
    } catch {
      // temp saaf na ho paye to asal error hi report hoga.
    }
    throw err;
  }
}

// Poora weekly snapshot: board padho -> check-board se verify ->
// week row banao -> CSV upsert -> (dryRun na ho to) likho.
// files override tests ke liye hai (fixture board texts).
// dryRun mein file banti/badalti nahi, sirf action/row report hota hai.
// Return: { action, row, csvPath, totalRows, dryRun }
export function weeklySnapshotBoard({ rootDir, csvPath, date, files, dryRun = false } = {}) {
  const result = checkBoard(files ?? readBoardFiles(rootDir));
  if (!result.ok) {
    throw new Error(
      `board inconsistent hai, weekly snapshot nahi liya:\n  - ${result.problems.join("\n  - ")}`,
    );
  }
  const row = weeklyRowFromSummary(result.summary, date ?? todayIST());
  const existing = existsSync(csvPath)
    ? parseWeeklyCsv(readFileSync(csvPath, "utf8"))
    : [];
  const { rows, action } = upsertWeekRow(existing, row);
  if (!dryRun && action !== "unchanged") {
    writeCsvAtomic(csvPath, formatWeeklyCsv(rows));
  }
  return { action, row, csvPath, totalRows: rows.length, dryRun };
}

const USAGE = `Usage: node tools/board-weekly-snapshot.mjs [--dry-run] [--date YYYY-MM-DD] [--csv <path>]

Board ke verified numbers (ledger/users/revenue/cost) docs/board-weekly-history.csv
mein ISO week ki ek row ke roop mein likhta hai. Ek week = ek row (duplicate guard).
--date asal write mein sirf aaj (Asia/Kolkata) ho sakti hai; alag date sirf --dry-run mein.
Exit codes: 0 ok/unchanged/dry-run, 1 board/CSV/IO fail, 2 usage galti.`;

// Usage galtiyon ke liye alag error taaki main() exit 2 de sake.
class UsageError extends Error {}

function parseArgs(argv) {
  const opts = { dryRun: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") opts.dryRun = true;
    else if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--date" || arg === "--csv") {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith("--")) {
        throw new UsageError(`${arg} ke baad value chahiye`);
      }
      opts[arg === "--date" ? "date" : "csv"] = value;
      i += 1;
    } else {
      throw new UsageError(`unknown argument: ${arg}`);
    }
  }
  if (opts.date !== undefined && !isValidDateString(opts.date)) {
    throw new UsageError(
      `--date YYYY-MM-DD (asli calendar date) honi chahiye, mili: ${opts.date}`,
    );
  }
  return opts;
}

function main() {
  const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Board weekly snapshot FAIL: ${err.message}\n${USAGE}`);
    process.exit(2);
  }
  if (opts.help) {
    console.log(USAGE);
    process.exit(0);
  }
  const today = todayIST();
  if (opts.date !== undefined && opts.date !== today && !opts.dryRun) {
    console.error(
      `Board weekly snapshot FAIL: --date ${opts.date} aaj (${today}, Asia/Kolkata) ` +
        `nahi hai — past/future date par aaj ke numbers nahi likhe jayenge ` +
        `(alag date sirf --dry-run mein chalegi)`,
    );
    process.exit(2);
  }
  try {
    const csvPath = opts.csv ?? join(rootDir, DEFAULT_WEEKLY_CSV_REL);
    const { action, row, totalRows, dryRun } = weeklySnapshotBoard({
      rootDir,
      csvPath,
      date: opts.date ?? today,
      dryRun: opts.dryRun,
    });
    const verb =
      action === "added"
        ? "nayi week row append hui"
        : action === "updated"
          ? "usi week ki row latest numbers se update hui (duplicate week nahi bani)"
          : "usi week ki row pehle se wahi thi, kuch nahi badla";
    console.log(
      `Board weekly snapshot ${dryRun ? "dry-run " : ""}${action}: ` +
        `${row.week},${row.date},${row.ledger},${row.users},${row.revenue_inr},${row.cost_inr} ` +
        `(${verb}${dryRun ? "; dry-run, file nahi likhi" : ""}; ` +
        `${csvPath} mein kul ${totalRows} row${totalRows === 1 ? "" : "s"})`,
    );
    process.exit(0);
  } catch (err) {
    console.error(`Board weekly snapshot FAIL: ${err.message}`);
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
