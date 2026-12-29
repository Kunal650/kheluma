// Wave 57, Task 350: docs stale sweep guard (solahvi sweep).
// Sweep record: docs/DOCS-STALE-SWEEP-WAVE57.md
//
// Is sweep mein mila tha: Wave 55 docs ki woh seemaein jo
// Wave 56 mein band huin (degraded sfx ke baad asal sfx
// crash, CSS prune kinare, input focus/ARIA dabba, share
// ank ke mile-jule/keycap/purane roop) supersede note ke
// bina present-tense mein thi, Wave 55 sweep doc ke
// coordinator flags aur Wave 54–55 retrospective ka
// headroom/export flag pending jaise khade the, aur chaar
// Wave 56 docs mein integration se pehle ke pending daave
// (shrink headroom lock fail, help-card pin note, shell
// headroom pin fail, "poora suite nahi chalaya",
// "coordinator badlega") current jaise khade the jabki
// Wave 56 integration ho chuka tha. Das par Wave 57 sweep
// note juda.
//
// Ye guard un hisaabon ko bandhta hai jo pehle guard se
// bahar the: PERF total headroom hisaab (total cap − total)
// aur prose size duplicate (initial/gzip/total table se),
// RELEASE headroom hisaab (160 − largest) aur largest
// duplicate PERF se, OFFLINE "lagbhag N KiB" demo rounding,
// aur PERF/LOAD per-module list ke bache naam (sim,
// error-messages) disk-naap se.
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

test("Wave 55 docs Wave 56 fixon ke supersede note ke saath hain (Task 350)", () => {
  const pairs = [
    ["docs/EXPORT-DEGRADED-SFX-WAVE55.md", "docs/SFX-CRASH-WAVE56.md"],
    ["docs/EXPORT-SHRINK-WAVE55.md", "docs/EXPORT-CSS-WAVE56.md"],
    ["docs/INPUT-SHORTCUT-WAVE55.md", "docs/INPUT-FOCUS-WAVE56.md"],
    ["docs/SHARE-LIPI-WAVE55.md", "docs/SHARE-ANK-WAVE56.md"],
  ];
  for (const [oldDoc, newDoc] of pairs) {
    const text = flat(oldDoc);
    assert.ok(
      text.includes("Wave 57 sweep note") && text.includes(newDoc),
      `${oldDoc} mein supersede note (${newDoc}) nahi hai — purani seema current lagegi`,
    );
    assert.ok(text.includes("UNTESTED"), `${oldDoc} mein UNTESTED sach hata hai`);
  }
  // Sweep55 flags + retro flag: integration ho gaya, bina
  // note ke pending current lagte the.
  for (const rel of [
    "docs/DOCS-STALE-SWEEP-WAVE55.md",
    "docs/RETROSPECTIVE-WAVE54-55.md",
  ]) {
    const text = flat(rel);
    assert.ok(
      text.includes("Wave 57 sweep note") &&
        text.includes("historical record") &&
        text.includes("UNTESTED"),
      `${rel} mein integration supersede note nahi hai`,
    );
  }
  // Input-shortcut ka pin note sach ho chuka hai: touch pin
  // asal mein 8 hai, note wahi disha bole.
  assert.ok(
    read("test/touch.test.js").includes("listenerCount(), 8"),
    "touch listener pin 8 nahi hai — INPUT-SHORTCUT note jhootha ho gaya",
  );
});

test("Wave 56 docs ke integration-pending daave supersede note ke saath hain (Task 350)", () => {
  for (const rel of [
    "docs/EXPORT-CSS-WAVE56.md",
    "docs/INPUT-FOCUS-WAVE56.md",
    "docs/SFX-CRASH-WAVE56.md",
    "docs/SHARE-ANK-WAVE56.md",
  ]) {
    const text = flat(rel);
    assert.ok(
      text.includes("Wave 57 sweep note") &&
        text.includes("integration se pehle"),
      `${rel} mein integration supersede note nahi hai — purana pending daava current lagega`,
    );
    assert.ok(text.includes("UNTESTED"), `${rel} mein UNTESTED sach hata hai`);
  }
  // Headroom-fail wale note current naap ki taraf ishara
  // karein, taaki purana fail current na lage.
  for (const rel of [
    "docs/EXPORT-CSS-WAVE56.md",
    "docs/INPUT-FOCUS-WAVE56.md",
    "docs/SFX-CRASH-WAVE56.md",
  ]) {
    assert.ok(
      read(rel).includes("docs/PERF-GATE.md"),
      `${rel} note mein current naap (PERF-GATE) ka ishara nahi hai`,
    );
  }
});

test("PERF headroom hisaab aur prose size duplicate bandhe hain (Task 350)", async () => {
  // Table ke size disk-naap se bandhe the, par headroom
  // (cap − total) aur prose mein dohraaye initial/gzip/
  // total bandhe nahi the — ek badle to baaki chupke se
  // purane reh sakte the.
  const { SHELL_TOTAL_RAW_BUDGET } = await import("../tools/perf.js");
  const totalCap = SHELL_TOTAL_RAW_BUDGET / 1024;
  const perf = read("docs/PERF-GATE.md");
  const total = perf.match(
    /\| Total shell incl\. lazy[^|]*\| ≤ \d+ KiB [^|]*\| ([\d.]+) KiB \(headroom ([\d.]+) KiB,/,
  );
  const initial = perf.match(
    /\| Initial shell regression cap[^|]*\| ≤ \d+ KiB \| ([\d.]+) KiB /,
  );
  const gzip = perf.match(
    /\| Initial shell, gzip sum \| ≤ \d+ KiB regression cap \| ([\d.]+) KiB /,
  );
  assert.ok(total && initial && gzip, "PERF shell panktiyan nahi milin");
  assert.equal(
    total[2],
    (totalCap - Number(total[1])).toFixed(1),
    `PERF headroom hisaab stale hai (${totalCap} cap - ${total[1]} total != ${total[2]} headroom)`,
  );
  assert.ok(
    perf.includes(
      `initial shell (page khulte hi load/parse) ${initial[1]} KiB raw /\n${gzip[1]} KiB gzip-sum`,
    ) &&
      perf.includes(`Total (initial + lazy) ${total[1]} KiB`) &&
      perf.includes(
        `initial shell ${initial[1]} KiB\n  (700 KiB cap ke neeche) hai, lekin total ${total[1]} KiB`,
      ),
    "PERF prose size duplicate table se alag hai",
  );
});

test("RELEASE/OFFLINE headroom aur largest/demo duplicate bandhe hain (Task 350)", () => {
  // RELEASE ka "~66 KiB headroom" aur largest duplicate,
  // OFFLINE ka "lagbhag 92 KiB" — teeno sirf string-pin
  // the, PERF naap se hisaab bandha nahi tha.
  const perf = read("docs/PERF-GATE.md");
  const row = perf.match(
    /\| ([\d.]+) KiB, sabse bada template ([\d.]+) KiB \(Wave \d+ re-naap;/,
  );
  assert.ok(row, "PERF export pankti nahi mili");
  const [, demoKiB, largestKiB] = row;
  const release = read("docs/RELEASE-CHECKLIST.md");
  const rel = release.match(
    /headroom ~(\d+) KiB hai \(Wave \d+ naap: sabse bada ([\d.]+) KiB;/,
  );
  assert.ok(rel, "RELEASE headroom pankti nahi mili");
  assert.equal(
    rel[2],
    largestKiB,
    "RELEASE largest duplicate PERF se alag hai",
  );
  assert.equal(
    Number(rel[1]),
    Math.round(160 - Number(largestKiB)),
    `RELEASE headroom hisaab stale hai (160 - ${largestKiB} ka rounding ~${rel[1]} nahi)`,
  );
  const offline = read("docs/OFFLINE-INSTALL-HINDI.md").match(
    /लगभग (\d+) KiB, `docs\/PERF-GATE\.md`/,
  );
  assert.ok(offline, "OFFLINE demo size pankti nahi mili");
  assert.equal(
    Number(offline[1]),
    Math.round(Number(demoKiB)),
    `OFFLINE lagbhag-size stale hai (demo ${demoKiB} KiB ka rounding ${offline[1]} nahi)`,
  );
});

test("per-module list ke bache naam disk-naap se bandhe hain (Task 350)", () => {
  // Per-module guard app/rules/share/strings bandhta tha;
  // PERF list ke sim/error-messages aur LOAD list ka sim
  // byte chupke se stale reh sakte the.
  const perf = read("docs/PERF-GATE.md");
  const load = read("docs/LOAD-TIME-BUDGET.md");
  const kib = (b) => (b / 1024).toFixed(1);
  for (const name of ["sim", "error-messages"]) {
    const bytes = readFileSync(join(root, `src/${name}.js`)).length;
    assert.ok(
      perf.includes(`src/${name}.js\` ${kib(bytes)} KiB`),
      `PERF-GATE mein src/${name}.js ka disk-naap ${kib(bytes)} KiB nahi hai — dobara naap kar likho`,
    );
  }
  const simBytes = readFileSync(join(root, "src/sim.js")).length;
  assert.ok(
    load.includes(`src/sim.js\` ${simBytes.toLocaleString("en-US")} B`),
    `LOAD-TIME mein src/sim.js ka disk-naap ${simBytes} B nahi hai — dobara naap kar likho`,
  );
});

test("Wave 57 sweep doc hai aur board sach (0/₹0/UNTESTED) barkaraar hai (Task 350)", () => {
  const doc = read("docs/DOCS-STALE-SWEEP-WAVE57.md");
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
