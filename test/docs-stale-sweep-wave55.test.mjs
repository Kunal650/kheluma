// Wave 55, Task 340: docs stale sweep guard (pandrahvi sweep).
// Sweep record: docs/DOCS-STALE-SWEEP-WAVE55.md
//
// Is sweep mein mila tha: Wave 53 docs ki woh seemaein jo
// Wave 54 mein band huin (degraded cache ke zehreelay roop +
// kata source, share encoded ke markdown/Bharatiya-ank/QP/
// keycap roop, input holder ke pagehide/modifier/inherited
// kinare) supersede note ke bina present-tense mein thi,
// print p-band doc aur Wave 53 sweep doc mein integration-
// pending daave khade the, aur paanch Wave 54 docs (export
// shrink, degraded cache, share encoded, input blur,
// retrospective) mein integration se pehle ke pending daave
// (headroom pin fail, "poora suite nahi chalaya",
// "coordinator badlega/integrate karega", touch listener
// pin 4 se 5 wala note, retro ka headroom/export flag)
// current jaise khade the jabki Wave 54 integration ho
// chuka tha. Das par Wave 55 sweep note juda.
//
// Ye guard un hisaabon ko bandhta hai jo pehle guard se
// bahar the: PERF export byte/KiB/pin hisaab aur largest
// duplicate pankti, LOAD byte/KiB rounding + requests
// hisaab (boot files + modules) + lazy naam list +
// import-chain edges duplicate, aur shell cap constants
// (700/230/920) PERF table/prose aur LOAD prose mein
// tools/perf.js ke constants se.
//
// Ismein koi ledger/test-count value pin NAHI hai — board
// bump coordinator ka kaam hai, ye test usse bina wajah nahi
// tootna chahiye. Historical docs bahar hain.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");
const num = (s) => Number(s.replaceAll(",", ""));

test("Wave 53 docs Wave 54 fixon ke supersede note ke saath hain (Task 340)", () => {
  const pairs = [
    ["docs/EXPORT-DEGRADED-NOTICE-WAVE53.md", "docs/EXPORT-DEGRADED-CACHE-WAVE54.md"],
    ["docs/EXPORT-DEGRADED-NOTICE-WAVE53.md", "docs/EXPORT-SHRINK-WAVE54.md"],
    ["docs/SHARE-ENCODED-WAVE53.md", "docs/SHARE-ENCODED-WAVE54.md"],
    ["docs/INPUT-HOLDER-WAVE53.md", "docs/INPUT-BLUR-WAVE54.md"],
  ];
  for (const [oldDoc, newDoc] of pairs) {
    const text = read(oldDoc);
    assert.ok(
      text.includes("Wave 55 sweep note") && text.includes(newDoc),
      `${oldDoc} mein supersede note (${newDoc}) nahi hai — purani seema current lagegi`,
    );
    assert.ok(text.includes("UNTESTED"), `${oldDoc} mein UNTESTED sach hata hai`);
  }
  // Print p-band: Wave 54 mein print kinara nahi badla, sirf
  // integration-pending daava stale tha.
  const print = read("docs/PRINT-P-BAND-WAVE53.md");
  assert.ok(
    print.includes("Wave 55 sweep note") &&
      print.includes("Wave 53 integration") &&
      print.includes("UNTESTED"),
    "PRINT-P-BAND-WAVE53 mein integration supersede note nahi hai",
  );
  // Wave 53 sweep doc: coordinator flags integration par
  // poore hue, bina note ke pending current lagte the.
  const sweep53 = read("docs/DOCS-STALE-SWEEP-WAVE53.md");
  assert.ok(
    sweep53.includes("Wave 55 sweep note") &&
      sweep53.includes("historical record") &&
      sweep53.includes("UNTESTED"),
    "DOCS-STALE-SWEEP-WAVE53 mein integration supersede note nahi hai",
  );
});

test("Wave 54 docs ke integration-pending daave supersede note ke saath hain (Task 340)", () => {
  for (const rel of [
    "docs/EXPORT-SHRINK-WAVE54.md",
    "docs/EXPORT-DEGRADED-CACHE-WAVE54.md",
    "docs/SHARE-ENCODED-WAVE54.md",
    "docs/INPUT-BLUR-WAVE54.md",
    "docs/RETROSPECTIVE-WAVE52-53.md",
  ]) {
    const text = read(rel).replace(/^> ?/gm, "").replace(/\s+/g, " ");
    assert.ok(
      text.includes("Wave 55 sweep note") &&
        (text.includes("integration se pehle ki haalat") ||
          text.includes("Wave 54 integration ho gaya")),
      `${rel} mein integration supersede note nahi hai — purana pending daava current lagega`,
    );
    assert.ok(text.includes("UNTESTED"), `${rel} mein UNTESTED sach hata hai`);
  }
  // Degraded-cache ka headroom-fail daava current naap se
  // bandha hai: note PERF ki taraf ishara kare.
  assert.ok(
    read("docs/EXPORT-DEGRADED-CACHE-WAVE54.md").includes("docs/PERF-GATE.md"),
    "EXPORT-DEGRADED-CACHE note mein current naap (PERF-GATE) ka ishara nahi hai",
  );
  // Input-blur ka pin note sach ho chuka hai: touch pin
  // asal mein 8 hai (Wave 55 focus hold), note wahi bole.
  assert.ok(
    read("test/touch.test.js").includes("listenerCount(), 8"),
    "touch listener pin 8 nahi hai — INPUT-BLUR note jhootha ho gaya",
  );
});

test("PERF export byte/KiB/pin hisaab aur largest duplicate bandha hai (Task 340)", () => {
  // KiB daave disk-naap se bandhe the, par unke peeche ke
  // byte, pin se neeche wala hisaab aur largest ki doosri
  // pankti bandhi nahi thi — ek badle to baaki chupke se
  // purane reh sakte the.
  const perf = read("docs/PERF-GATE.md");
  const row = perf.match(
    /\| ([\d.]+) KiB, sabse bada template ([\d.]+) KiB \(Wave \d+ re-naap; demo ([\d,]+) B, largest ([\d,]+) B — pin (\d+) KiB nahi badhaya, pin se ([\d,]+) B neeche;/,
  );
  assert.ok(row, "PERF export byte pankti nahi mili");
  const [, demoKiB, largestKiB, demoB, largestB, pinKiB, belowB] = row;
  assert.equal(
    demoKiB,
    (num(demoB) / 1024).toFixed(1),
    `PERF demo KiB hisaab stale hai (${demoB} B ka rounding ${demoKiB} KiB nahi)`,
  );
  assert.equal(
    largestKiB,
    (num(largestB) / 1024).toFixed(1),
    `PERF largest KiB hisaab stale hai (${largestB} B ka rounding ${largestKiB} KiB nahi)`,
  );
  assert.equal(
    num(belowB),
    Number(pinKiB) * 1024 - num(largestB),
    `PERF pin hisaab stale hai (${pinKiB} KiB pin - ${largestB} B != ${belowB} B neeche)`,
  );
  assert.ok(
    num(demoB) < num(largestB) && num(largestB) < Number(pinKiB) * 1024,
    "PERF export kram toota hai (demo < largest < pin hona chahiye)",
  );
  const largestRow = perf.match(
    /\| Single-file HTML export, largest template \(pahadi-rasta\) \| ≤ \d+ KiB regression gate \| ([\d.]+) KiB \(Wave \d+ re-naap;/,
  );
  assert.ok(largestRow, "PERF largest duplicate pankti nahi mili");
  assert.equal(
    largestRow[1],
    largestKiB,
    "PERF largest KiB duplicate alag hai (do pankti)",
  );
});

test("LOAD byte/KiB, requests, lazy list aur chain edges hisaab bandha hai (Task 340)", async () => {
  const load = read("docs/LOAD-TIME-BUDGET.md");
  const raw = load.match(/\| Initial load, raw \| ≤ \d+ KiB \| ([\d,]+) B \(([\d.]+) KiB\) \|/);
  const gzip = load.match(
    /\| Initial load, gzip-sum \| ≤ \d+ KiB \| ([\d,]+) B \(([\d.]+) KiB\) \|/,
  );
  assert.ok(raw && gzip, "LOAD raw/gzip pankti nahi mili");
  for (const [label, m] of [["raw", raw], ["gzip", gzip]]) {
    assert.equal(
      m[2],
      (num(m[1]) / 1024).toFixed(1),
      `LOAD ${label} KiB hisaab stale hai (${m[1]} B ka rounding ${m[2]} KiB nahi)`,
    );
  }
  // Requests = boot files (index/styles/manifest/icon.svg/
  // icon-192 = 5) + modules ginati, dono jagah ek jaisa.
  const requests = load.match(/\| Initial requests \(files\) \| ≤ \d+ requests \| (\d+) requests \|/);
  const modules = load.match(/`icon-192\.png` \+ (\d+) modules/);
  assert.ok(requests && modules, "LOAD requests/modules pankti nahi mili");
  assert.equal(
    Number(requests[1]),
    5 + Number(modules[1]),
    `LOAD requests hisaab stale hai (5 boot files + ${modules[1]} modules != ${requests[1]} requests)`,
  );
  // Lazy ginati + naam list LAZY_SHELL_MODULES se (PERF list
  // Task 330 mein bandhi thi, LOAD list bahar thi).
  const { LAZY_SHELL_MODULES } = await import("../tools/perf.js");
  const lazyCount = load.match(/\| Lazy modules in boot graph \| 0 \| 0 of (\d+) \|/);
  assert.ok(lazyCount, "LOAD lazy ginati pankti nahi mili");
  assert.equal(
    Number(lazyCount[1]),
    LAZY_SHELL_MODULES.length,
    `LOAD lazy ginati stale hai (likha 0 of ${lazyCount[1]}, asal ${LAZY_SHELL_MODULES.length})`,
  );
  const lazyList = load.match(
    /Lazy modules \(`LAZY_SHELL_MODULES` in `tools\/perf\.js`: ([a-z-,\s]+)\) boot graph/,
  );
  assert.ok(lazyList, "LOAD lazy naam list nahi mili");
  assert.deepEqual(
    lazyList[1].split(",").map((s) => s.trim()).sort(),
    [...LAZY_SHELL_MODULES].sort(),
    "LOAD lazy naam LAZY_SHELL_MODULES se alag hain",
  );
  // Import chain: naam ginati - 1 = edges, table aur prose
  // dono mein wahi.
  const edges = load.match(/\| Import-graph depth \| ≤ \d+ edges \| (\d+) edges \|/);
  const chain = load.match(/Sabse lambi import chain \((\d+) edges\):\n`([^`]+)`/);
  assert.ok(edges && chain, "LOAD chain/edges pankti nahi mili");
  assert.equal(chain[1], edges[1], "LOAD edges duplicate alag hai (table vs prose)");
  assert.equal(
    chain[2].split("→").length - 1,
    Number(edges[1]),
    `LOAD chain hisaab stale hai (${chain[2]} mein ${edges[1]} edges nahi hain)`,
  );
});

test("shell cap constants PERF/LOAD mein tools/perf.js se bandhe hain (Task 340)", async () => {
  // Cap badle (re-tighten ya boss faisla) to docs ke table/
  // prose duplicate chupke se purane reh sakte the.
  const { SHELL_REGRESSION_BUDGETS, SHELL_TOTAL_RAW_BUDGET } =
    await import("../tools/perf.js");
  const rawCap = SHELL_REGRESSION_BUDGETS.raw / 1024;
  const gzipCap = SHELL_REGRESSION_BUDGETS.gzip / 1024;
  const totalCap = SHELL_TOTAL_RAW_BUDGET / 1024;
  const perf = read("docs/PERF-GATE.md");
  const tableCaps = [
    perf.match(/\| Initial shell regression cap[^|]*\| ≤ (\d+) KiB \|/),
    perf.match(/\| Initial shell, gzip sum \| ≤ (\d+) KiB regression cap \|/),
    perf.match(/\| Total shell incl\. lazy[^|]*\| ≤ (\d+) KiB /),
  ];
  assert.ok(tableCaps.every(Boolean), "PERF cap panktiyan nahi milin");
  assert.deepEqual(
    tableCaps.map((m) => Number(m[1])),
    [rawCap, gzipCap, totalCap],
    "PERF table cap tools/perf.js constants se alag hain",
  );
  assert.ok(
    perf.includes(`${rawCap} KiB cap ke neeche`) &&
      perf.includes(`${totalCap} KiB cap hai`) &&
      perf.includes(`${totalCap} KiB total cap aur ${rawCap} KiB initial cap`),
    "PERF prose cap duplicate constants se alag hai",
  );
  assert.ok(
    read("docs/LOAD-TIME-BUDGET.md").includes(
      `shell cap ${rawCap} KiB raw / ${gzipCap} KiB gzip, total cap ${totalCap} KiB`,
    ),
    "LOAD prose cap duplicate constants se alag hai",
  );
});

test("Wave 55 sweep doc hai aur board sach (0/₹0/UNTESTED) barkaraar hai (Task 340)", () => {
  const doc = read("docs/DOCS-STALE-SWEEP-WAVE55.md");
  assert.ok(doc.includes("users 0") && doc.includes("revenue ₹0"));
  assert.ok(doc.includes("UNTESTED"));
  for (const rel of [
    "README.md",
    "docs/BOARD.md",
    "index.html",
    "pilot-pack.html",
    "docs/CREATOR-GUIDE.md",
    "docs/PERF-GATE.md",
    "docs/RELEASE-CHECKLIST.md",
    "src/strings.js",
    "docs/board-history.csv",
    "test/docs-numbers-sweep.test.mjs",
  ]) {
    assert.ok(doc.includes(rel), `sweep doc ki coordinator list mein ${rel} nahi hai`);
  }
});
