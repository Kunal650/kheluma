// Kheluma board/ledger consistency check (Wave 10, Task 115).
// Zero dependencies. Honest board ke numbers chaar jagah likhe hain:
// README.md (table), docs/BOARD.md (table), index.html (board line +
// coordinator comment), docs/LEDGER.md (header "Board:" line). Ye script
// verify karta hai ki:
//   1. Ledger number (NNN/100,000) har jagah ek jaisa hai.
//   2. Users / Revenue / Cost jahan likhe hain, sab jagah ek jaise hain.
//   3. LEDGER.md ke PASS verdict rows ki ginti board ledger number se
//      match karti hai (DEFERRED/REWORK/REJECT rows counted nahi hote).
//
// LEDGER.md ke andar purane wave totals (jaise "90 / 100,000" ya
// "Ledger 100/100,000 PASS" wave-8 honest-limits line) historical
// snapshots hain, current claim nahi — isiliye LEDGER.md se sirf header
// "Board:" line current claim mani jati hai. Baaki teen files mein har
// "Ledger NNN/100,000" occurrence current claim hai (index.html ka
// coordinator comment bhi, taaki bump mein wo bhool na jaye).
//
//   node tools/check-board.mjs
//
// Sab theek ho to exit 0 + summary; mismatch ho to exit 1 + har mismatch
// saaf line mein. Functions export hain taaki tests fixture texts dekar
// bina asli files chhuye check kar saken (test/board-check.test.js).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Board claim wali files, repo root se relative.
export const BOARD_FILES = {
  "README.md": "README.md",
  "docs/BOARD.md": "docs/BOARD.md",
  "index.html": "index.html",
  "docs/LEDGER.md": "docs/LEDGER.md",
};

function toNumber(raw) {
  return Number(String(raw).replace(/,/g, ""));
}

// Ek text se board claims nikalo. Har metric ke saare occurrences ki
// list milti hai (ek file ke andar bhi disagreement pakda jaye).
// Formats jo parse hote hain:
//   Table rows:   | Users | 0 |  | Revenue | ₹0 |  | Cost | ₹0 |
//                 | Ledger | 107/100,000 PASS ... |
//   Inline line:  Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 107/100,000 PASS
//   Ledger header: **Board: 107 / 100,000 PASS · Users 0 · ...**
// Pricing/math wale ₹199, ₹999 aadi in anchored patterns se match nahi
// hote — sirf board claim wali jagah hi count hoti hai.
export function extractBoardClaims(text) {
  const claims = { ledger: [], users: [], revenue: [], cost: [] };
  const src = String(text ?? "");

  for (const m of src.matchAll(/Ledger\s*\|?\s*([\d,]+)\s*\/\s*100,000/g)) {
    claims.ledger.push(toNumber(m[1]));
  }
  for (const m of src.matchAll(/\bBoard:\s*([\d,]+)\s*\/\s*100,000/g)) {
    claims.ledger.push(toNumber(m[1]));
  }
  for (const m of src.matchAll(/^\|\s*Users\s*\|\s*([\d,]+)\s*\|/gm)) {
    claims.users.push(toNumber(m[1]));
  }
  for (const m of src.matchAll(/^\|\s*Revenue\s*\|\s*₹\s*([\d,]+)\s*\|/gm)) {
    claims.revenue.push(toNumber(m[1]));
  }
  for (const m of src.matchAll(/^\|\s*Cost\s*\|\s*₹\s*([\d,]+)\s*\|/gm)) {
    claims.cost.push(toNumber(m[1]));
  }
  for (const m of src.matchAll(
    /Users\s+([\d,]+)\s*·\s*Revenue\s+₹\s*([\d,]+)\s*·\s*Cost\s+₹\s*([\d,]+)/g,
  )) {
    claims.users.push(toNumber(m[1]));
    claims.revenue.push(toNumber(m[2]));
    claims.cost.push(toNumber(m[3]));
  }
  return claims;
}

// LEDGER.md task table ke verdict rows gino:
//   | 101 | Task title | PASS | evidence |
// Sirf teesra column (verdict) count hota hai — evidence mein likha
// "PASS" ginti nahi badhata. Duplicate task numbers bhi report hote
// hain, warna ek hi task do baar likhkar count phulaya ja sakta hai.
export function countLedgerVerdicts(ledgerText) {
  const src = String(ledgerText ?? "");
  const counts = { PASS: 0, DEFERRED: 0, REWORK: 0, REJECT: 0 };
  const taskNumbers = [];
  for (const m of src.matchAll(
    /^\|\s*(\d+)\s*\|[^|]*\|\s*(PASS|DEFERRED|REWORK|REJECT)\s*\|/gm,
  )) {
    counts[m[2]] += 1;
    taskNumbers.push(Number(m[1]));
  }
  const seen = new Set();
  const duplicates = [];
  for (const n of taskNumbers) {
    if (seen.has(n) && !duplicates.includes(n)) duplicates.push(n);
    seen.add(n);
  }
  return { counts, taskNumbers, duplicates };
}

// files: { "README.md": text, "docs/BOARD.md": text,
//          "index.html": text, "docs/LEDGER.md": text }
// Return: { ok, problems: [string], summary: {...} }
// summary mein consensus values hain (mismatch par null).
export function checkBoard(files) {
  const problems = [];
  const names = Object.keys(BOARD_FILES);
  const perFile = {};
  for (const name of names) {
    if (typeof files?.[name] !== "string") {
      problems.push(`${name}: file text missing — board claim check nahi ho paya`);
      perFile[name] = { ledger: [], users: [], revenue: [], cost: [] };
    } else if (name === "docs/LEDGER.md") {
      // LEDGER.md mein sirf header "Board:" line current claim hai;
      // neeche ke purane wave totals historical hain (upar comment dekho).
      const header = files[name]
        .split("\n")
        .find((line) => /\bBoard:\s*[\d,]+\s*\/\s*100,000/.test(line));
      if (header === undefined) {
        problems.push(
          `${name}: header "Board: NNN / 100,000 PASS" line nahi mili`,
        );
        perFile[name] = { ledger: [], users: [], revenue: [], cost: [] };
      } else {
        perFile[name] = extractBoardClaims(header);
      }
    } else {
      perFile[name] = extractBoardClaims(files[name]);
    }
  }

  const summary = { ledger: null, users: null, revenue: null, cost: null };
  const labels = {
    ledger: "Ledger",
    users: "Users",
    revenue: "Revenue",
    cost: "Cost",
  };
  for (const metric of Object.keys(labels)) {
    const distinct = new Set();
    for (const name of names) {
      const values = perFile[name][metric];
      if (values.length === 0) {
        problems.push(`${name}: ${labels[metric]} board claim nahi mila`);
      }
      for (const v of values) distinct.add(v);
    }
    if (distinct.size === 1 && Number.isSafeInteger([...distinct][0])) {
      summary[metric] = [...distinct][0];
    } else if (distinct.size === 1) {
      // Wave46: 400-ank claim Infinity bankar PASS na de.
      problems.push(`${labels[metric]} board claim surakshit sankhya nahi hai`);
    } else if (distinct.size > 1) {
      const detail = names
        .map((name) => `${name}=${perFile[name][metric].join("/") || "missing"}`)
        .join(", ");
      problems.push(`${labels[metric]} mismatch: ${detail}`);
    }
  }

  // LEDGER.md PASS rows ki ginti board number se match kare. Board
  // number ke liye LEDGER header claim hi reference hai (baaki files se
  // mismatch upar alag se report ho chuka hoga).
  let verdicts = { counts: { PASS: 0, DEFERRED: 0, REWORK: 0, REJECT: 0 }, duplicates: [] };
  if (typeof files?.["docs/LEDGER.md"] === "string") {
    verdicts = countLedgerVerdicts(files["docs/LEDGER.md"]);
    const ledgerClaim = perFile["docs/LEDGER.md"].ledger[0];
    if (ledgerClaim !== undefined && verdicts.counts.PASS !== ledgerClaim) {
      problems.push(
        // Wave 40 Task 264: 1 par row/hai, 0 aur 2+ par rows/hain.
        `docs/LEDGER.md: PASS row${verdicts.counts.PASS === 1 ? "" : "s"} ${verdicts.counts.PASS} ${verdicts.counts.PASS === 1 ? "hai" : "hain"} lekin board ledger ${ledgerClaim}/100,000 kehta hai`,
      );
    }
    if (verdicts.duplicates.length > 0) {
      problems.push(
        `docs/LEDGER.md: duplicate task number${verdicts.duplicates.length === 1 ? "" : "s"} ${verdicts.duplicates.join(", ")} — PASS count bharosemand nahi`,
      );
    }
  }
  summary.passRows = verdicts.counts.PASS;
  summary.deferredRows = verdicts.counts.DEFERRED;

  return { ok: problems.length === 0, problems, summary };
}

export function readBoardFiles(rootDir) {
  const files = {};
  for (const [name, rel] of Object.entries(BOARD_FILES)) {
    files[name] = readFileSync(join(rootDir, rel), "utf8");
  }
  return files;
}

// CLI summary line (Wave 41 Task 269): PASS row count 1 ho to
// "row 1", 0 aur 2+ par purana "rows N" roop waisa hi. Baaki
// Users/Revenue/Cost/DEFERRED label hain, count-vaakya nahi.
export function boardCheckPassLine(s) {
  return (
    `Board check PASS: Ledger ${s.ledger}/100,000 · Users ${s.users} · ` +
    `Revenue ₹${s.revenue} · Cost ₹${s.cost} · ` +
    `LEDGER PASS row${s.passRows === 1 ? "" : "s"} ${s.passRows} (DEFERRED ${s.deferredRows}) — ` +
    `README.md, docs/BOARD.md, index.html, docs/LEDGER.md sab consistent`
  );
}

// FAIL header: ek hi problem ho to "mismatch:", 2+ par purana
// "mismatches:" roop waisa hi.
export function boardCheckFailHeader(problemCount) {
  return `Board check FAIL — mismatch${problemCount === 1 ? "" : "es"}:`;
}

function main() {
  const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
  let result;
  try {
    result = checkBoard(readBoardFiles(rootDir));
  } catch (err) {
    console.error(`Board check FAIL: board file padh nahi paya — ${err.message}`);
    process.exit(1);
  }
  const s = result.summary;
  if (result.ok) {
    console.log(boardCheckPassLine(s));
    process.exit(0);
  }
  console.error(boardCheckFailHeader(result.problems.length));
  for (const p of result.problems) console.error(`  - ${p}`);
  process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
