// Wave 37, Task 250: docs stale sweep guard (chhathi sweep).
// Sweep record: docs/DOCS-STALE-SWEEP-WAVE37.md
//
// Is sweep mein mila tha: PERF-GATE mein largest-template ka
// duplicate daava 99.8 KiB (usi doc mein sabse bada 101.1 KiB,
// disk-naap bhi 101.1 — disk test sirf sahi number ki maujoodgi
// dekhta tha, galat duplicate nahi), PERF/LOAD header par Wave 35
// attribution jabki numbers Wave 36 ke the, README "Wave 34
// re-measure", aur Wave 35 docs ki woh seemaein jo Wave 36 mein
// fix ho gayin bina supersede note ke present-tense mein thi.
// Sab fix. Comma-form test-count aur bare-ledger form ke guard
// test/docs-numbers-sweep.test.mjs mein jude hain.
//
// Ismein koi ledger/test-count pin NAHI hai — board bump
// coordinator ka kaam hai. Size attribution pin (Wave 36) jaan-
// bujhkar hai: agli wave mein size dobara naapo to header bhi
// saath badlo, ye test wahi signal dega.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");

test("PERF-GATE largest-template daava ek hi hai, duplicate stale nahi (Task 250)", () => {
  const perf = read("docs/PERF-GATE.md");
  // Demo row mein "sabse bada template N KiB" aur largest row mein
  // wahi N — dono alag hue to ek stale hai (99.8 vs 101.1 wala bug).
  const demoRow = perf.match(/sabse bada template ([\d.]+) KiB/);
  const largestRow = perf.match(
    /largest template \(pahadi-rasta\)[^|]*\|[^|]*\| ([\d.]+) KiB/,
  );
  assert.ok(demoRow && largestRow, "PERF-GATE largest daave mile nahi");
  assert.equal(
    largestRow[1],
    demoRow[1],
    `PERF-GATE largest duplicate stale: row ${largestRow[1]} KiB vs sabse bada ${demoRow[1]} KiB`,
  );
  // RELEASE headroom wali line bhi wahi sabse-bada number bole.
  assert.ok(
    read("docs/RELEASE-CHECKLIST.md").includes(`sabse bada ${demoRow[1]} KiB`),
    "RELEASE-CHECKLIST sabse-bada number PERF-GATE se alag hai",
  );
});

test("size header attribution current naap se mel khata hai (Task 250)", () => {
  assert.ok(
    read("docs/PERF-GATE.md").includes("Wave 37 Task 250"),
    "PERF-GATE header Wave 37 Task 250 nahi bolta — size dobara naapa to header bhi badlo",
  );
  assert.ok(
    read("docs/LOAD-TIME-BUDGET.md").includes("Wave 37 Task 250"),
    "LOAD-TIME header Wave 37 Task 250 nahi bolta — boot dobara naapa to header bhi badlo",
  );
  assert.ok(
    !read("README.md").includes("Wave 34 re-measure"),
    "README mein purana Wave 34 re-measure daava wapas aa gaya",
  );
});

test("Wave 35 seemaein supersede note ke saath hain (Task 250)", () => {
  const pairs = [
    ["docs/HUD-LIVE-TEXT-WAVE35.md", "docs/OPEN-CARD-LANGUAGE-WAVE36.md"],
    ["docs/DOOR-INDEX-WAVE35.md", "docs/DOOR-STACKED-WAVE36.md"],
    ["docs/PRINT-CONTRAST-GUARD-WAVE35.md", "docs/PRINT-GUARD-NEW-PAGE-WAVE36.md"],
  ];
  for (const [oldDoc, newDoc] of pairs) {
    const text = read(oldDoc);
    assert.ok(
      text.includes("Wave 37 sweep note") && text.includes(newDoc),
      `${oldDoc} mein supersede note (${newDoc}) nahi hai — purani seema current lagegi`,
    );
  }
});

test("root html mein purana teen-template daava nahi hai (Task 250)", () => {
  // Wave 35 guard sirf current md docs dekhta tha; html bahar tha.
  const stale = [
    /teen template/i, /teen taiyaar/i, /तीन तैयार/,
    /three ready templates/i, /teenon templates/i,
  ];
  for (const rel of readdirSync(root).filter((f) => f.endsWith(".html"))) {
    const text = read(rel);
    for (const re of stale) {
      assert.ok(!re.test(text), `${rel} mein stale teen-template daava: ${text.match(re)?.[0]}`);
    }
  }
});

test("sweep doc hai aur board sach (0/₹0/UNTESTED) barkaraar hai", () => {
  const doc = read("docs/DOCS-STALE-SWEEP-WAVE37.md");
  assert.ok(doc.includes("users 0") && doc.includes("revenue ₹0"));
  assert.ok(doc.includes("UNTESTED"));
  for (const rel of ["README.md", "docs/BOARD.md", "index.html", "pilot-pack.html"]) {
    assert.ok(doc.includes(rel), `sweep doc ki coordinator list mein ${rel} nahi hai`);
  }
});
