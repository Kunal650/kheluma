// Wave 49, Task 310: docs stale sweep guard (baarahvi sweep).
// Sweep record: docs/DOCS-STALE-SWEEP-WAVE49.md
//
// Is sweep mein mila tha: Wave 47 docs ki woh seemaein jo
// Wave 48 mein band huin (signboard export warning, share
// paste `;`/`?` invalid pin + cleanPayload model, sim baaki
// coord/velocity field, print namespace model) supersede note
// ke bina present-tense mein thi, aur do Wave 48 docs
// (export-signboard, sim-coord) mein integration se pehle ke
// fail daave (export-shrink 1 fail, shell headroom pin fail)
// current jaise khade the jabki coordinator integration par
// dono theek kar chuka tha. Chhah par Wave 49 sweep note juda.
//
// Ye guard un daavon ko bandhta hai jo pehle guard se bahar
// the: supersede note pin, src/strings.js board line aur
// board-history CSV last row docs-numbers constants se,
// PERF "kul N" lazy ginati LAZY_SHELL_MODULES se, headroom
// hisaab (PERF total cap minus total, RELEASE gate minus
// sabse bada, OFFLINE lagbhag demo rounding), aur deferred
// task set README/BOARD/CHANGELOG mein ek jaisa.
//
// Ismein koi ledger/test-count value pin NAHI hai — board
// bump coordinator ka kaam hai, ye test usse bina wajah nahi
// tootna chahiye (constants docs-numbers guard se padhe
// jaate hain; CSV/strings board bump ke saath badalna
// coordinator ki list mein sweep doc mein likha hai).
// Historical docs bahar hain.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");

// Current board constants docs-numbers guard se (value pin
// yahan nahi — coordinator bump par wahi ek jagah badlegi).
const numbersGuard = read("test/docs-numbers-sweep.test.mjs");
const CURRENT_LEDGER = Number(
  numbersGuard.match(/const CURRENT_LEDGER = (\d+);/)[1],
);

test("Wave 47 docs Wave 48 fixon ke supersede note ke saath hain (Task 310)", () => {
  const pairs = [
    ["docs/SIGNBOARD-WARNING-WAVE47.md", "docs/EXPORT-SIGNBOARD-WARNING-WAVE48.md"],
    ["docs/SHARE-LANDING-WAVE47.md", "docs/SHARE-PASTE-SAAF-WAVE48.md"],
    ["docs/SIM-DT-SEEMA-WAVE47.md", "docs/SIM-COORD-SEEMA-WAVE48.md"],
    ["docs/PRINT-CDATA-WAVE47.md", "docs/PRINT-NAMESPACE-WAVE48.md"],
  ];
  for (const [oldDoc, newDoc] of pairs) {
    const text = read(oldDoc);
    assert.ok(
      text.includes("Wave 49 sweep note") && text.includes(newDoc),
      `${oldDoc} mein supersede note (${newDoc}) nahi hai — purani seema current lagegi`,
    );
    assert.ok(text.includes("UNTESTED"), `${oldDoc} mein UNTESTED sach hata hai`);
  }
});

test("Wave 48 docs ke integration-pending fail daave supersede note ke saath hain (Task 310)", () => {
  // Dono docs mein integration se pehle ka fail daava hai
  // (export-shrink 1 fail / shell headroom pin fail) jo
  // coordinator integration par theek kar chuka tha — note
  // hate to woh fail current lagega.
  for (const rel of [
    "docs/EXPORT-SIGNBOARD-WARNING-WAVE48.md",
    "docs/SIM-COORD-SEEMA-WAVE48.md",
  ]) {
    const text = read(rel);
    assert.ok(
      text.includes("Wave 49 sweep note") &&
        text.includes("docs/PERF-GATE.md") &&
        text.includes("integration se pehle ki haalat"),
      `${rel} mein integration supersede note nahi hai — purana fail daava current lagega`,
    );
    assert.ok(text.includes("UNTESTED"), `${rel} mein UNTESTED sach hata hai`);
  }
});

test("src/strings.js board line current ledger constant se bandhi hai (Task 310)", () => {
  // Board line index.html/docs mein guard se bandhi thi, par
  // app ke andar dikhne wali strings.js wali copy nahi — board
  // bump par woh chupke se purana ledger bol sakti thi.
  const strings = read("src/strings.js");
  const boards = [...strings.matchAll(/"Users (\d+) · Revenue ₹(\d+) · Cost ₹(\d+) · Ledger (\d+)\/100,000"/g)];
  assert.equal(boards.length, 3, `strings.js board line teeno bhasha mein nahi mili (${boards.length})`);
  for (const [, users, revenue, cost, ledger] of boards) {
    assert.equal(Number(ledger), CURRENT_LEDGER, "strings.js board ledger stale hai");
    assert.equal(Number(users), 0, "strings.js board users nonzero daava hai");
    assert.equal(Number(revenue), 0, "strings.js board revenue nonzero daava hai");
    assert.equal(Number(cost), 0, "strings.js board cost nonzero daava hai");
  }
});

test("board-history CSV last row current ledger constant se bandhi hai (Task 310)", () => {
  // Snapshot CSV guard se bahar the — board bump par purani
  // row current snapshot jaise khadi reh sakti thi.
  for (const rel of ["docs/board-history.csv", "docs/board-weekly-history.csv"]) {
    const lines = read(rel).trim().split("\n");
    assert.ok(lines.length >= 2, `${rel} mein data row nahi hai`);
    const header = lines[0].split(",");
    const last = lines.at(-1).split(",");
    const cell = (name) => last[header.indexOf(name)];
    assert.equal(
      Number(cell("ledger")),
      CURRENT_LEDGER,
      `${rel} last row ledger stale hai (current ${CURRENT_LEDGER}; board bump par snapshot row bhi badlo)`,
    );
    assert.equal(Number(cell("users")), 0, `${rel} last row users nonzero hai`);
    assert.equal(Number(cell("revenue_inr")), 0, `${rel} last row revenue nonzero hai`);
    if (header.includes("cost_inr")) {
      assert.equal(Number(cell("cost_inr")), 0, `${rel} last row cost nonzero hai`);
    }
  }
});

test("PERF kul lazy ginati LAZY_SHELL_MODULES se bandhi hai (Task 310)", async () => {
  // Lazy list PERF/LOAD mein bandhi thi, PERF prose ki
  // "kul 11" ginati nahi — baarahva lazy module judta to
  // list badalti, ginati chupke se purani rehti.
  const { LAZY_SHELL_MODULES } = await import("../tools/perf.js");
  const m = read("docs/PERF-GATE.md").match(/— kul (\d+)\n/);
  assert.ok(m, "PERF-GATE mein kul lazy ginati nahi mili");
  assert.equal(
    Number(m[1]),
    LAZY_SHELL_MODULES.length,
    `PERF kul lazy ginati stale hai (asal ${LAZY_SHELL_MODULES.length})`,
  );
});

test("headroom hisaab cap minus measured se bandha hai (Task 310)", () => {
  // Measured size disk-naap se bandhe the, unse nikla
  // headroom hisaab nahi — ek number badle to headroom
  // chupke se purana reh sakta tha.
  const perf = read("docs/PERF-GATE.md");
  const total = perf.match(
    /Total shell incl\. lazy[^\n]*≤ (\d+) KiB[^\n]*\| ([\d.]+) KiB \(headroom ([\d.]+) KiB/,
  );
  assert.ok(total, "PERF total/headroom pankti nahi mili");
  const [, cap, measured, headroom] = total.map(Number);
  assert.ok(
    Math.abs(cap - measured - headroom) <= 0.05,
    `PERF headroom hisaab stale hai (${cap} - ${measured} != ${headroom})`,
  );
  const release = read("docs/RELEASE-CHECKLIST.md");
  const rel = release.match(
    /headroom ~(\d+) KiB hai \(Wave \d+ naap: sabse bada ([\d.]+) KiB/,
  );
  assert.ok(rel, "RELEASE headroom pankti nahi mili");
  const gate = Number(release.match(/export ≤(\d+) KiB/)[1]);
  assert.equal(
    Number(rel[1]),
    Math.round(gate - Number(rel[2])),
    `RELEASE headroom hisaab stale hai (${gate} - ${rel[2]} ka round ~${rel[1]} nahi)`,
  );
  // OFFLINE "lagbhag N KiB" demo export ka rounding hai.
  const demo = perf.match(/Single-file HTML export, demo game[^\n]*\| ([\d.]+) KiB,/);
  assert.ok(demo, "PERF demo export pankti nahi mili");
  const offline = read("docs/OFFLINE-INSTALL-HINDI.md").match(/लगभग (\d+) KiB/);
  assert.ok(offline, "OFFLINE lagbhag size daava nahi mila");
  assert.equal(
    Number(offline[1]),
    Math.round(Number(demo[1])),
    `OFFLINE lagbhag size stale hai (demo ${demo[1]} KiB ka round ${offline[1]} nahi)`,
  );
});

test("deferred task set README/BOARD/CHANGELOG mein ek jaisa hai (Task 310)", () => {
  // Deferred ginati teen jagah dohraayi hai, kahin bandhi
  // nahi thi — ek jagah badle to baaki stale rehte.
  const sets = {};
  for (const rel of ["README.md", "docs/BOARD.md", "CHANGELOG.md"]) {
    const m = read(rel).match(/(\d+(?:\/\d+)+) deferred/i);
    assert.ok(m, `${rel} mein deferred task daava nahi mila`);
    sets[rel] = m[1];
  }
  assert.equal(sets["docs/BOARD.md"], sets["README.md"], "BOARD deferred set README se alag hai");
  assert.equal(sets["CHANGELOG.md"], sets["README.md"], "CHANGELOG deferred set README se alag hai");
});

test("Wave 49 sweep doc hai aur board sach (0/₹0/UNTESTED) barkaraar hai (Task 310)", () => {
  const doc = read("docs/DOCS-STALE-SWEEP-WAVE49.md");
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
