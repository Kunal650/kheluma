// Wave 59, Task 360: docs stale sweep guard (satrahvi sweep).
// Sweep record: docs/DOCS-STALE-SWEEP-WAVE59.md
//
// Is sweep mein mila tha: Wave 57 docs ki woh seemaein jo
// Wave 58 mein band huin (uppercase @IMPORT scan, music
// tick-timer zombie, chipka ank/do-bare, Escape focus-bahar)
// supersede note ke bina present-tense mein thi, Wave 57
// sweep doc ke coordinator flags aur Wave 56–57
// retrospective ka board pending/current jaise khade the,
// aur chaar Wave 58 docs mein integration se pehle ke
// pending daave ("coordinator integrate karega", "poora
// suite coordinator ke paas") current jaise khade the jabki
// Wave 58 integration ho chuka tha. Das par Wave 59 sweep
// note juda.
//
// Ye guard un hisaabon ko bandhta hai jo pehle guard se
// bahar the: PERF export byte→KiB conversion aur pin-se-
// neeche hisaab (pin − largest), PERF editor-total row ka
// total-row duplicate, aur LOAD raw/gzip byte→KiB
// conversion.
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
const flat = (rel) =>
  read(rel).replace(/^> ?/gm, "").replace(/\s+/g, " ");

test("Wave 57 docs Wave 58 fixon ke supersede note ke saath hain (Task 360)", () => {
  const pairs = [
    ["docs/EXPORT-CSS-LAYER-WAVE57.md", "docs/EXPORT-CSS-UPPERCASE-WAVE58.md"],
    ["docs/SFX-VOICE-WAVE57.md", "docs/SFX-MUSIC-VOICE-WAVE58.md"],
    ["docs/SHARE-NUMBERING-WAVE57.md", "docs/SHARE-CHIPKA-WAVE58.md"],
    ["docs/FOCUS-TRAP-WAVE57.md", "docs/DIALOG-ESCAPE-WAVE58.md"],
  ];
  for (const [oldDoc, newDoc] of pairs) {
    const text = flat(oldDoc);
    assert.ok(
      text.includes("Wave 59 sweep note") && text.includes(newDoc),
      `${oldDoc} mein supersede note (${newDoc}) nahi hai — purani seema current lagegi`,
    );
    assert.ok(text.includes("UNTESTED"), `${oldDoc} mein UNTESTED sach hata hai`);
  }
  for (const rel of [
    "docs/DOCS-STALE-SWEEP-WAVE57.md",
    "docs/RETROSPECTIVE-WAVE56-57.md",
  ]) {
    const text = flat(rel);
    assert.ok(
      text.includes("Wave 59 sweep note") &&
        text.includes("historical record") &&
        text.includes("UNTESTED"),
      `${rel} mein integration supersede note nahi hai`,
    );
  }
});

test("Wave 58 docs ke integration-pending daave supersede note ke saath hain (Task 360)", () => {
  for (const rel of [
    "docs/EXPORT-CSS-UPPERCASE-WAVE58.md",
    "docs/SFX-MUSIC-VOICE-WAVE58.md",
    "docs/SHARE-CHIPKA-WAVE58.md",
    "docs/DIALOG-ESCAPE-WAVE58.md",
  ]) {
    const text = flat(rel);
    assert.ok(
      text.includes("Wave 59 sweep note") &&
        text.includes("integration se pehle") &&
        text.includes("docs/BOARD.md"),
      `${rel} mein integration supersede note nahi hai — purana pending daava current lagega`,
    );
    assert.ok(text.includes("UNTESTED"), `${rel} mein UNTESTED sach hata hai`);
  }
});

test("PERF export byte-KiB aur pin-se-neeche hisaab bandha hai (Task 360)", () => {
  // KiB string disk-naap se bandhi thi, par usi pankti ke
  // byte count aur "pin se N B neeche" hisaab bandha nahi
  // tha — ek badle to baaki chupke se purane reh sakte the.
  const perf = read("docs/PERF-GATE.md");
  const row = perf.match(
    /\| ([\d.]+) KiB, sabse bada template ([\d.]+) KiB \(Wave \d+ re-naap; demo ([\d,]+) B, largest ([\d,]+) B — pin (\d+) KiB nahi badhaya, pin se ([\d,]+) B neeche;/,
  );
  assert.ok(row, "PERF export pankti nahi mili");
  const num = (s) => Number(s.replace(/,/g, ""));
  const [, demoKiB, largestKiB, demoB, largestB, pinKiB, pinBelow] = row;
  assert.equal(demoKiB, (num(demoB) / 1024).toFixed(1),
    `PERF demo KiB stale hai (${demoB} B ka KiB ${demoKiB} nahi)`);
  assert.equal(largestKiB, (num(largestB) / 1024).toFixed(1),
    `PERF largest KiB stale hai (${largestB} B ka KiB ${largestKiB} nahi)`);
  assert.equal(num(pinBelow), Number(pinKiB) * 1024 - num(largestB),
    `PERF pin-se-neeche hisaab stale hai (${pinKiB} KiB pin - ${largestB} B != ${pinBelow} B)`);
});

test("PERF editor-total duplicate aur LOAD byte-KiB conversion bandhe hain (Task 360)", () => {
  const perf = read("docs/PERF-GATE.md");
  const editorTotal = perf.match(
    /\| Editor app shell total[^|]*\| ≤ [\d.]+ MiB \| ([\d.]+) KiB \(Wave \d+ re-naap\)/,
  );
  const total = perf.match(
    /\| Total shell incl\. lazy[^|]*\| ≤ \d+ KiB [^|]*\| ([\d.]+) KiB \(headroom/,
  );
  assert.ok(editorTotal && total, "PERF total panktiyan nahi milin");
  assert.equal(editorTotal[1], total[1],
    "PERF editor-total duplicate total-row se alag hai");
  // LOAD ke byte pin string-pin the, par saath chhapa KiB
  // conversion bandha nahi tha.
  const load = read("docs/LOAD-TIME-BUDGET.md");
  for (const label of ["Initial load, raw", "Initial load, gzip-sum"]) {
    const m = load.match(
      new RegExp(`\\| ${label.replace(",", "\\,")} \\| ≤ \\d+ KiB \\| ([\\d,]+) B \\(([\\d.]+) KiB\\)`),
    );
    assert.ok(m, `LOAD ${label} pankti nahi mili`);
    assert.equal(m[2], (Number(m[1].replace(/,/g, "")) / 1024).toFixed(1),
      `LOAD ${label} KiB conversion stale hai (${m[1]} B ka KiB ${m[2]} nahi)`);
  }
});

test("Wave 59 sweep doc hai aur board sach (0/₹0/UNTESTED) barkaraar hai (Task 360)", () => {
  const doc = read("docs/DOCS-STALE-SWEEP-WAVE59.md");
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
