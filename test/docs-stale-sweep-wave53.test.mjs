// Wave 53, Task 330: docs stale sweep guard (chaudahvi sweep).
// Sweep record: docs/DOCS-STALE-SWEEP-WAVE53.md
//
// Is sweep mein mila tha: Wave 51 docs ki woh seemaein jo
// Wave 52 mein band huin (degraded export ka chup notice +
// toota sfx + zehreela css cache, share budget ginati se
// bahar percent-g1/space-g-1 roop, keyboard+touch holder
// ka ek-doosre ko kaatna, print basefont parivaar ke aur
// chhed) supersede note ke bina present-tense mein thi, aur
// paanch Wave 52 docs (export-degraded, share-budget,
// sim-snapshot, print-basefont, retrospective) mein
// integration se pehle ke pending daave (headroom pin fail,
// "poora suite nahi chalaya", "coordinator badlega/
// integrate karega", retro ka headroom/export flag) current
// jaise khade the jabki Wave 52 integration ho chuka tha.
// Nau par Wave 53 sweep note juda.
//
// Ye guard un daavon ko bandhta hai jo pehle guard se bahar
// the: supersede/integration note pin, PERF ke duplicate
// hisaab (total duplicate panktiyan ek jaisi,
// initial/gzip/total prose duplicate table se, lazy naam
// list = LAZY_SHELL_MODULES naam-ba-naam, frame slice
// jod = likha sum), aur
// README/RELEASE/OFFLINE ke duplicate size daave PERF ke
// naap se (README initial/gzip/total/demo, RELEASE
// headroom ~N = 160 - largest rounding, OFFLINE lagbhag
// N = demo rounding).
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

test("Wave 51 docs Wave 52 fixon ke supersede note ke saath hain (Task 330)", () => {
  const pairs = [
    ["docs/EXPORT-RUNTIME-FAIL-WAVE51.md", "docs/EXPORT-DEGRADED-WAVE52.md"],
    ["docs/SHARE-DO-LINK-WAVE51.md", "docs/SHARE-BUDGET-WAVE52.md"],
    ["docs/SIM-INPUT-BOOLEAN-WAVE51.md", "docs/SIM-SNAPSHOT-WAVE52.md"],
    ["docs/PRINT-ANNOTATION-WAVE51.md", "docs/PRINT-BASEFONT-WAVE52.md"],
  ];
  for (const [oldDoc, newDoc] of pairs) {
    const text = read(oldDoc);
    assert.ok(
      text.includes("Wave 53 sweep note") && text.includes(newDoc),
      `${oldDoc} mein supersede note (${newDoc}) nahi hai — purani seema current lagegi`,
    );
    assert.ok(text.includes("UNTESTED"), `${oldDoc} mein UNTESTED sach hata hai`);
  }
});

test("Wave 52 docs ke integration-pending daave supersede note ke saath hain (Task 330)", () => {
  // Paanchon docs mein integration se pehle ka pending daava
  // hai jo Wave 52 integration par poora ho chuka tha — note
  // hate to woh pending current lagega.
  for (const rel of [
    "docs/EXPORT-DEGRADED-WAVE52.md",
    "docs/SHARE-BUDGET-WAVE52.md",
    "docs/SIM-SNAPSHOT-WAVE52.md",
    "docs/PRINT-BASEFONT-WAVE52.md",
    "docs/RETROSPECTIVE-WAVE50-51.md",
  ]) {
    const text = read(rel);
    assert.ok(
      text.includes("Wave 53 sweep note") &&
        text.includes("integration se pehle ki haalat") ||
        (text.includes("Wave 53 sweep note") &&
          text.includes("Wave 52 integration ho")),
      `${rel} mein integration supersede note nahi hai — purana pending daava current lagega`,
    );
    assert.ok(text.includes("UNTESTED"), `${rel} mein UNTESTED sach hata hai`);
  }
  // Export-degraded ka headroom-fail daava current naap se
  // bandha hai: note PERF ki taraf ishara kare.
  assert.ok(
    read("docs/EXPORT-DEGRADED-WAVE52.md").includes("docs/PERF-GATE.md"),
    "EXPORT-DEGRADED note mein current naap (PERF-GATE) ka ishara nahi hai",
  );
});

test("PERF duplicate hisaab bandha hai: headroom, duplicate, lazy, frame (Task 330)", async () => {
  // Measured KiB disk-naap se bandhe the, unse nikle
  // duplicate hisaab nahi — ek number badle to baaki
  // chupke se purane reh sakte the.
  const perf = read("docs/PERF-GATE.md");
  const totalRow = perf.match(
    /\| Editor app shell total [^|]*\| ≤ [\d.]+ MiB \| ([\d.]+) KiB \(Wave \d+ re-naap\) \|/,
  );
  const headroomRow = perf.match(
    /\| Total shell incl\. lazy [^|]*\| ≤ (\d+) KiB [^|]*\| ([\d.]+) KiB \(headroom ([\d.]+) KiB, Wave \d+ re-naap/,
  );
  assert.ok(totalRow && headroomRow, "PERF total/headroom pankti nahi mili");
  assert.equal(
    headroomRow[2],
    totalRow[1],
    "PERF total KiB duplicate alag hai (do pankti)",
  );
  assert.equal(
    Number(headroomRow[3]),
    Number((Number(headroomRow[1]) - Number(headroomRow[2])).toFixed(1)),
    `PERF headroom hisaab stale hai (${headroomRow[1]} cap - ${headroomRow[2]} total != ${headroomRow[3]} headroom)`,
  );
  const initialRow = perf.match(
    /\| Initial shell regression cap[^|]*\| ≤ \d+ KiB \| ([\d.]+) KiB \(Wave \d+ re-naap/,
  );
  const gzipRow = perf.match(
    /\| Initial shell, gzip sum \| ≤ \d+ KiB regression cap \| ([\d.]+) KiB \(Wave \d+ re-naap/,
  );
  assert.ok(initialRow && gzipRow, "PERF initial/gzip pankti nahi mili");
  // Prose duplicate: shell detail + honest limits wahi number.
  assert.ok(
    perf.includes(`${initialRow[1]} KiB raw /\n${gzipRow[1]} KiB gzip-sum`),
    "PERF prose initial/gzip duplicate table se alag hai",
  );
  assert.ok(
    perf.includes(`Total (initial + lazy) ${totalRow[1]} KiB`),
    "PERF prose total duplicate table se alag hai",
  );
  assert.ok(
    perf.includes(`initial shell ${initialRow[1]} KiB`),
    "PERF honest-limits initial duplicate table se alag hai",
  );
  // Lazy list ke naam ginati = likhi kul ginati =
  // LAZY_SHELL_MODULES asal lambai.
  const lazyList = perf.match(
    /kam-use modules ((?:`[a-z-]+`,?\s*)+)— kul (\d+)\n\(`LAZY_SHELL_MODULES`/,
  );
  assert.ok(lazyList, "PERF lazy list pankti nahi mili");
  const names = [...lazyList[1].matchAll(/`([a-z-]+)`/g)].map((m) => m[1]);
  const { LAZY_SHELL_MODULES } = await import("../tools/perf.js");
  assert.equal(
    names.length,
    Number(lazyList[2]),
    `PERF lazy ginati hisaab stale hai (${names.length} naam, likha kul ${lazyList[2]})`,
  );
  assert.deepEqual(
    [...names].sort(),
    [...LAZY_SHELL_MODULES].sort(),
    "PERF lazy naam LAZY_SHELL_MODULES se alag hain",
  );
  // Frame slice jod = likha sum, sum ≤ frame budget.
  const sumClaim = perf.match(/slices sum to ([\d.]+) ms ≤ ([\d.]+) ms/);
  assert.ok(sumClaim, "PERF frame sum daava nahi mila");
  const slices = [...perf.matchAll(/\| (?:Sim|Render|Input \+ layout|Headroom) \([^|]*\) \| ([\d.]+) ms \|/g)]
    .map((m) => Number(m[1]));
  assert.equal(slices.length, 4, "PERF frame slice panktiyan nahi milin");
  const sliceSum = Number(slices.reduce((s, n) => s + n, 0).toFixed(1));
  assert.equal(
    sliceSum,
    Number(sumClaim[1]),
    `PERF frame hisaab stale hai (slice jod ${sliceSum} != likha ${sumClaim[1]})`,
  );
  assert.ok(
    sliceSum <= Number(sumClaim[2]),
    `PERF frame jod budget se upar hai (${sliceSum} > ${sumClaim[2]})`,
  );
});

test("README/RELEASE/OFFLINE duplicate size PERF naap se bandhe hain (Task 330)", () => {
  // Ye teen jagah PERF ka naap duplicate karti hain; disk-
  // naap guard PERF/README ke measured KiB bandhta tha, par
  // RELEASE ka ~headroom aur OFFLINE ka lagbhag-demo
  // rounding, aur README ka PERF se mel, bandha nahi tha.
  const perf = read("docs/PERF-GATE.md");
  const demo = perf.match(
    /\| ([\d.]+) KiB, sabse bada template ([\d.]+) KiB \(Wave \d+ re-naap;/,
  );
  const initial = perf.match(
    /\| Initial shell regression cap[^|]*\| ≤ \d+ KiB \| ([\d.]+) KiB \(Wave \d+ re-naap/,
  );
  const gzip = perf.match(
    /\| Initial shell, gzip sum \| ≤ \d+ KiB regression cap \| ([\d.]+) KiB \(Wave \d+ re-naap/,
  );
  const total = perf.match(
    /\| Editor app shell total [^|]*\| ≤ [\d.]+ MiB \| ([\d.]+) KiB \(Wave \d+ re-naap\) \|/,
  );
  assert.ok(demo && initial && gzip && total, "PERF naap panktiyan nahi milin");
  const readme = read("README.md");
  assert.ok(
    readme.includes(`single-file HTML export (${demo[1]} KiB for the`),
    `README demo duplicate PERF se alag hai (PERF ${demo[1]} KiB)`,
  );
  assert.ok(
    readme.includes(
      `initial editor shell ${initial[1]} KiB raw /\n  ${gzip[1]} KiB gzip-sum, total incl. lazy ${total[1]} KiB`,
    ),
    "README initial/gzip/total duplicate PERF se alag hai",
  );
  const release = read("docs/RELEASE-CHECKLIST.md").match(
    /headroom ~(\d+) KiB hai \(Wave \d+ naap: sabse bada ([\d.]+) KiB;/,
  );
  assert.ok(release, "RELEASE headroom pankti nahi mili");
  assert.equal(
    release[2],
    demo[2],
    "RELEASE largest duplicate PERF se alag hai",
  );
  assert.equal(
    Number(release[1]),
    Math.round(160 - Number(demo[2])),
    `RELEASE headroom hisaab stale hai (160 - ${demo[2]} ka rounding ~${release[1]} nahi)`,
  );
  const offline = read("docs/OFFLINE-INSTALL-HINDI.md").match(/लगभग (\d+) KiB/);
  assert.ok(offline, "OFFLINE lagbhag pankti nahi mili");
  assert.equal(
    Number(offline[1]),
    Math.round(Number(demo[1])),
    `OFFLINE hisaab stale hai (demo ${demo[1]} KiB ka rounding lagbhag ${offline[1]} nahi)`,
  );
});

test("Wave 53 sweep doc hai aur board sach (0/₹0/UNTESTED) barkaraar hai (Task 330)", () => {
  const doc = read("docs/DOCS-STALE-SWEEP-WAVE53.md");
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
