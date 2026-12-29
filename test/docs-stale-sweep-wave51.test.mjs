// Wave 51, Task 320: docs stale sweep guard (terahvi sweep).
// Sweep record: docs/DOCS-STALE-SWEEP-WAVE51.md
//
// Is sweep mein mila tha: Wave 49 docs ki woh seemaein jo
// Wave 50 mein band huin (export-shrink fail daava + async
// stale kinare, sim active band-flag roop, share duplicate
// pin + jod budget, print cross-nested kinare) supersede
// note ke bina present-tense mein thi, aur do Wave 50 docs
// (export-stale, share-paste) mein integration se pehle ke
// pending daave ("suite green daava nahi, coordinator
// chalaye", "size pin merge par dobara naapna") current
// jaise khade the jabki Wave 50 integration ho chuka tha.
// Chhah par Wave 51 sweep note juda.
//
// Ye guard un daavon ko bandhta hai jo pehle guard se bahar
// the: supersede note pin, LOAD-TIME ke duplicate hisaab
// (requests = 5 boot file + modules, chain naam-1 = edges,
// "0 of N" lazy ginati, boot byte se KiB rounding, sim.js
// byte disk-naap), aur PERF export byte hisaab (demo/
// largest byte se KiB, pin KiB minus largest byte =
// pin-se-neeche).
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
const num = (s) => Number(s.replace(/,/g, ""));

test("Wave 49 docs Wave 50 fixon ke supersede note ke saath hain (Task 320)", () => {
  const pairs = [
    ["docs/EXPORT-NOTICE-WAVE49.md", "docs/EXPORT-STALE-WAVE50.md"],
    ["docs/SIM-SEEMA-WAVE49.md", "docs/SIM-BOOLEAN-WAVE50.md"],
    ["docs/SHARE-PASTE-WAVE49.md", "docs/SHARE-PASTE-WAVE50.md"],
    ["docs/PRINT-NAMESPACE-WAVE49.md", "docs/PRINT-CROSS-NESTED-WAVE50.md"],
  ];
  for (const [oldDoc, newDoc] of pairs) {
    const text = read(oldDoc);
    assert.ok(
      text.includes("Wave 51 sweep note") && text.includes(newDoc),
      `${oldDoc} mein supersede note (${newDoc}) nahi hai — purani seema current lagegi`,
    );
    assert.ok(text.includes("UNTESTED"), `${oldDoc} mein UNTESTED sach hata hai`);
  }
});

test("Wave 50 docs ke integration-pending daave supersede note ke saath hain (Task 320)", () => {
  // Dono docs mein integration se pehle ka pending daava hai
  // (suite green daava nahi / size pin merge par naapna) jo
  // Wave 50 integration par poora ho chuka tha — note hate
  // to woh pending current lagega.
  for (const rel of [
    "docs/EXPORT-STALE-WAVE50.md",
    "docs/SHARE-PASTE-WAVE50.md",
  ]) {
    const text = read(rel);
    assert.ok(
      text.includes("Wave 51 sweep note") &&
        text.includes("docs/PERF-GATE.md") &&
        text.includes("integration se pehle ki haalat"),
      `${rel} mein integration supersede note nahi hai — purana pending daava current lagega`,
    );
    assert.ok(text.includes("UNTESTED"), `${rel} mein UNTESTED sach hata hai`);
  }
});

test("LOAD-TIME duplicate hisaab bandha hai: requests, chain, lazy, KiB (Task 320)", async () => {
  // Measured byte disk-naap se bandhe the, unse nikle
  // duplicate hisaab nahi — ek number badle to baaki
  // chupke se purane reh sakte the.
  const load = read("docs/LOAD-TIME-BUDGET.md");
  const requests = load.match(/\| Initial requests \(files\) \| ≤ \d+ requests \| (\d+) requests \|/);
  const modules = load.match(/\+ (\d+) modules \(`src\/app\.js`/);
  assert.ok(requests && modules, "LOAD requests/modules pankti nahi mili");
  // Boot set: index.html + styles.css + manifest + icon.svg
  // + icon-192.png = 5 file, baaki modules.
  assert.equal(
    Number(requests[1]),
    5 + Number(modules[1]),
    `LOAD requests hisaab stale hai (5 + ${modules[1]} modules != ${requests[1]} requests)`,
  );
  const edges = load.match(/\| Import-graph depth \| ≤ \d+ edges \| (\d+) edges \|/);
  const chain = load.match(/import chain \((\d+) edges\):\n`([^`]+)`/);
  assert.ok(edges && chain, "LOAD edges/chain pankti nahi mili");
  assert.equal(Number(chain[1]), Number(edges[1]), "LOAD chain edges table se alag hai");
  const names = chain[2].split("→").map((s) => s.trim()).filter(Boolean);
  assert.equal(
    names.length - 1,
    Number(edges[1]),
    `LOAD chain hisaab stale hai (${names.length} naam = ${names.length - 1} edges, likha ${edges[1]})`,
  );
  const { LAZY_SHELL_MODULES } = await import("../tools/perf.js");
  const lazy = load.match(/\| Lazy modules in boot graph \| 0 \| 0 of (\d+) \|/);
  assert.ok(lazy, "LOAD lazy pankti nahi mili");
  assert.equal(
    Number(lazy[1]),
    LAZY_SHELL_MODULES.length,
    `LOAD "0 of N" lazy ginati stale hai (asal ${LAZY_SHELL_MODULES.length})`,
  );
  // Boot byte ke saath likhi KiB unhi byte ka rounding hai.
  for (const m of load.matchAll(/\| ([\d,]+) B \(([\d.]+) KiB\) \|/g)) {
    assert.equal(
      Number(m[2]),
      Number((num(m[1]) / 1024).toFixed(1)),
      `LOAD KiB rounding stale hai (${m[1]} B ka KiB ${m[2]} nahi)`,
    );
  }
  // Per-module byte list mein sim.js docs-numbers guard se
  // bahar tha (wahan app/rules/share hain).
  const simBytes = readFileSync(join(root, "src/sim.js")).length;
  assert.ok(
    load.includes(`src/sim.js\` ${simBytes.toLocaleString("en-US")} B`),
    `LOAD-TIME mein src/sim.js ka disk-naap ${simBytes.toLocaleString("en-US")} B nahi hai — dobara naap kar likho`,
  );
});

test("PERF export byte hisaab bandha hai: KiB aur pin-se-neeche (Task 320)", () => {
  // Demo/largest KiB disk-naap se bandhe the, saath likhe
  // byte aur unse nikla pin-se-neeche hisaab nahi — byte
  // badle to hisaab chupke se purana reh sakta tha.
  const perf = read("docs/PERF-GATE.md");
  const m = perf.match(
    /\| ([\d.]+) KiB, sabse bada template ([\d.]+) KiB \(Wave \d+ re-naap; demo ([\d,]+) B, largest ([\d,]+) B — pin (\d+) KiB nahi badhaya, pin se ([\d,]+) B neeche;/,
  );
  assert.ok(m, "PERF demo/largest byte pankti nahi mili");
  const [, demoKiB, largestKiB, demoB, largestB, pinKiB, belowB] = m;
  assert.equal(
    Number(demoKiB),
    Number((num(demoB) / 1024).toFixed(1)),
    `PERF demo KiB hisaab stale hai (${demoB} B ka KiB ${demoKiB} nahi)`,
  );
  assert.equal(
    Number(largestKiB),
    Number((num(largestB) / 1024).toFixed(1)),
    `PERF largest KiB hisaab stale hai (${largestB} B ka KiB ${largestKiB} nahi)`,
  );
  assert.equal(
    num(belowB),
    Number(pinKiB) * 1024 - num(largestB),
    `PERF pin-se-neeche hisaab stale hai (${pinKiB} KiB pin - ${largestB} B != ${belowB} B)`,
  );
  // Largest KiB duplicate: demo pankti aur largest pankti ek jaisi.
  const dup = perf.match(
    /\| Single-file HTML export, largest template \(pahadi-rasta\) \| ≤ \d+ KiB regression gate \| ([\d.]+) KiB \(Wave \d+ re-naap;/,
  );
  assert.ok(dup, "PERF largest duplicate pankti nahi mili");
  assert.equal(dup[1], largestKiB, "PERF largest KiB duplicate alag hai");
});

test("Wave 51 sweep doc hai aur board sach (0/₹0/UNTESTED) barkaraar hai (Task 320)", () => {
  const doc = read("docs/DOCS-STALE-SWEEP-WAVE51.md");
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
