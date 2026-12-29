// Wave 47, Task 300: docs stale sweep guard (gyarahvi sweep).
// Sweep record: docs/DOCS-STALE-SWEEP-WAVE47.md
//
// Is sweep mein mila tha: docs-numbers guard ke apne header mein
// 287/2488 stale (constants 292/2597 the, guard sirf beech wali
// ledger line bandhta tha), Wave 44/45 docs (signboard-clamp,
// select-sync, print-tokenizer/print-meta, range-seema/
// count-range) ki woh seemaein jo Wave 45/46 mein fix/model
// badli, supersede note ke bina present-tense mein thi —
// chhah par Wave 47 sweep note juda, aur SHARE-COMPRESSION
// table ka Total label "all six templates" bolta tha jabki
// yog demo samet hai. Size daave disk-naap se current mile.
//
// Ye guard un daavon ko bandhta hai jo pehle guard se bahar
// the: guard header ke saare number constants se, LOAD budget
// column ke cap asal budget constants se + LOAD lazy list,
// PERF export/share cap (160 KiB gate, 2.00 MiB product cap,
// 8,000 warn, 2,331 QR) constants se, share-link lambai asal
// encode naap se (PERF range + SHARE table row/percent/total
// hisaab), README $19 gross math, aur PERF sim-tick duplicate.
//
// Ismein koi ledger/test-count pin NAHI hai — board bump
// coordinator ka kaam hai, ye test usse bina wajah nahi
// tootna chahiye (header test constants padh kar bandhta
// hai, value pin nahi karta). Historical docs bahar hain.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");

test("Wave 44/45 docs Wave 45/46 fixon ke supersede note ke saath hain (Task 300)", () => {
  const pairs = [
    ["docs/SIGNBOARD-CLAMP-WAVE45.md", "docs/SIGNBOARD-STORED-WAVE46.md"],
    ["docs/SELECT-SYNC-WAVE45.md", "docs/PLAY-MODE-LOAD-WAVE46.md"],
    ["docs/PRINT-TOKENIZER-WAVE45.md", "docs/PRINT-SCRIPT-ESCAPE-WAVE46.md"],
    ["docs/RANGE-SEEMA-WAVE45.md", "docs/NAN-SEEMA-WAVE46.md"],
    ["docs/PRINT-META-WAVE44.md", "docs/PRINT-SCRIPT-ESCAPE-WAVE46.md"],
    ["docs/COUNT-RANGE-WAVE44.md", "docs/NAN-SEEMA-WAVE46.md"],
  ];
  for (const [oldDoc, newDoc] of pairs) {
    const text = read(oldDoc);
    assert.ok(
      text.includes("Wave 47 sweep note") && text.includes(newDoc),
      `${oldDoc} mein supersede note (${newDoc}) nahi hai — purani seema current lagegi`,
    );
    assert.ok(text.includes("UNTESTED"), `${oldDoc} mein UNTESTED sach hata hai`);
  }
});

test("docs-numbers guard header ke saare number constants se bandhe hain (Task 300)", () => {
  // Task 270 ka guard sirf beech wali "ledger N/100,000 PASS
  // (Waves 1–W), tests T/T" line bandhta tha — header ki pehli
  // aur aakhri line mein 287/2488 stale reh gaye the.
  const self = read("test/docs-numbers-sweep.test.mjs");
  const ledger = Number(self.match(/const CURRENT_LEDGER = (\d+);/)[1]);
  const tests = Number(self.match(/const CURRENT_TESTS = (\d+);/)[1]);
  const wave = Number(self.match(/const CURRENT_WAVE = (\d+);/)[1]);
  assert.ok(
    self.includes(`docs ke ${ledger}/Waves 1–${wave} daave`),
    `header pehli line stale hai (constants ledger ${ledger}, wave ${wave})`,
  );
  assert.ok(
    self.includes(`isliye ${tests} ka pin`),
    `header tests-pin line stale hai (constant ${tests})`,
  );
  // Test-naam pins bhi constants se mel khaayein.
  assert.ok(
    self.includes(`current numbers pin: ${ledger}/100,000`),
    `test-naam ledger pin stale hai (constant ${ledger})`,
  );
  assert.ok(
    self.includes(`current tests pin ${tests} hai`) &&
      self.includes(`assert.equal(CURRENT_TESTS, ${tests})`),
    `test-naam tests pin stale hai (constant ${tests})`,
  );
});

test("LOAD budget column cap asal budget constants se bandhe hain (Task 300)", async () => {
  // Measured column Task 280/290 se bandha tha, budget column
  // (650/216/40/8) nahi — budget badle to doc chupke se purana
  // cap bolta rehta. Constants load-time test se padhe jaate
  // hain (import karne se uske test register ho jaate).
  const src = read("test/load-time-budget.test.mjs");
  const grab = (re, label) => {
    const m = src.match(re);
    assert.ok(m, `load-time test mein ${label} constant nahi mila`);
    return Number(m[1]);
  };
  const rawKiB = grab(/rawBytes: (\d+) \* 1024/, "rawBytes");
  const gzipKiB = grab(/gzipBytes: (\d+) \* 1024/, "gzipBytes");
  const requests = grab(/requests: (\d+),/, "requests");
  const depth = grab(/importDepthEdges: (\d+),/, "importDepthEdges");
  const doc = read("docs/LOAD-TIME-BUDGET.md");
  for (const [needle, label] of [
    [`| Initial load, raw | ≤ ${rawKiB} KiB |`, "raw budget"],
    [`| Initial load, gzip-sum | ≤ ${gzipKiB} KiB |`, "gzip budget"],
    [`| Initial requests (files) | ≤ ${requests} requests |`, "requests budget"],
    [`| Import-graph depth | ≤ ${depth} edges |`, "depth budget"],
  ]) {
    assert.ok(doc.includes(needle), `LOAD-TIME ${label} stale hai: "${needle}" nahi hai`);
  }
  // Prose mein dohraaye shell cap aur lazy list bhi bandhe hon
  // (PERF lazy list Task 240 se bandhi thi, LOAD wali nahi).
  const { LAZY_SHELL_MODULES, SHELL_REGRESSION_BUDGETS, SHELL_TOTAL_RAW_BUDGET } =
    await import("../tools/perf.js");
  assert.ok(
    doc.includes(
      `shell cap ${SHELL_REGRESSION_BUDGETS.raw / 1024} KiB raw / ` +
        `${SHELL_REGRESSION_BUDGETS.gzip / 1024} KiB gzip, ` +
        `total cap ${SHELL_TOTAL_RAW_BUDGET / 1024} KiB`,
    ),
    "LOAD-TIME prose shell cap stale hai",
  );
  const lazyLine = doc.replace(/\s+/g, " ").match(
    /Lazy modules \(`LAZY_SHELL_MODULES` in `tools\/perf\.js`: ([^)]+)\)/,
  );
  assert.ok(lazyLine, "LOAD-TIME lazy list nahi mili");
  assert.deepEqual(
    lazyLine[1].split(",").map((s) => s.trim()),
    [...LAZY_SHELL_MODULES],
    "LOAD-TIME lazy list LAZY_SHELL_MODULES se alag hai",
  );
});

test("PERF export/share cap constants se bandhe hain (Task 300)", async () => {
  const { BUDGETS } = await import("../tools/perf.js");
  const { SHARE_URL_CAP, SHARE_QR_LIMIT_BYTES } = await import("../src/share.js");
  const perf = read("docs/PERF-GATE.md");
  // 160 KiB regression gate export-regression test ka constant hai.
  const gateKiB = Number(
    read("test/export-regression.test.js").match(
      /const EXPORT_BUDGET_BYTES = (\d+) \* 1024;/,
    )[1],
  );
  assert.ok(
    perf.includes(`≤ ${gateKiB} KiB regression gate`),
    `PERF-GATE export gate stale hai (asal ${gateKiB} KiB)`,
  );
  assert.ok(
    perf.includes(`≤ ${(BUDGETS.export / 1024 / 1024).toFixed(2)} MiB product cap`),
    "PERF-GATE export product cap BUDGETS.export se alag hai",
  );
  assert.ok(
    perf.includes(`warn > ${SHARE_URL_CAP.toLocaleString("en-US")} chars`),
    `PERF-GATE share warn cap stale hai (asal ${SHARE_URL_CAP})`,
  );
  assert.ok(
    read("docs/RELEASE-CHECKLIST.md").includes(`export ≤${gateKiB} KiB`),
    "RELEASE-CHECKLIST export gate stale hai",
  );
  assert.ok(
    read("README.md").includes(`regression gate ≤${gateKiB} KiB`),
    "README export gate stale hai",
  );
  const share = read("docs/SHARE-COMPRESSION.md");
  assert.ok(
    share.includes(`(${SHARE_QR_LIMIT_BYTES.toLocaleString("en-US")} bytes,`) &&
      share.includes(`\`SHARE_URL_CAP\` (${SHARE_URL_CAP.toLocaleString("en-US")})`),
    "SHARE-COMPRESSION QR/URL cap constants se alag hai",
  );
});

test("share-link lambai asal encode naap se bandhi hai (Task 300)", async () => {
  const { encodeShareLink } = await import("../src/share.js");
  const { TEMPLATES } = await import("../src/templates.js");
  const { createDemoGame } = await import("../src/app.js");
  const base = "https://kunal650.github.io/kheluma/";
  const demoLen = encodeShareLink(createDemoGame(), base).hash.length;
  const tplLens = TEMPLATES.map(
    (tpl) => [tpl.id, encodeShareLink(tpl.game, base).hash.length],
  );
  const lo = Math.min(...tplLens.map(([, n]) => n));
  const hi = Math.max(...tplLens.map(([, n]) => n));
  const perf = read("docs/PERF-GATE.md");
  assert.ok(
    perf.includes(
      `${demoLen} / ${lo}–${hi.toLocaleString("en-US")} chars`,
    ),
    `PERF-GATE share lambai stale hai (asal demo ${demoLen}, templates ${lo}–${hi})`,
  );
  // SHARE table: har row ki after-lambai, percent aur total
  // hisaab (demo samet) asal naap se mel khaaye.
  const doc = read("docs/SHARE-COMPRESSION.md");
  const rows = [...doc.matchAll(
    /\| ([\w-]+|demo game) \| ([\d,]+) \| ([\d,]+) \| ([\d.]+)% \|/g,
  )];
  assert.equal(rows.length, TEMPLATES.length + 1, "SHARE table row ginati tooti hai");
  const actual = new Map([...tplLens, ["demo game", demoLen]]);
  let beforeSum = 0;
  let afterSum = 0;
  for (const [, id, before, after, pct] of rows) {
    const b = Number(before.replaceAll(",", ""));
    const a = Number(after.replaceAll(",", ""));
    beforeSum += b;
    afterSum += a;
    assert.equal(a, actual.get(id), `SHARE table ${id} after-lambai stale hai`);
    assert.equal(
      Number(pct),
      Number((((b - a) / b) * 100).toFixed(1)),
      `SHARE table ${id} percent hisaab stale hai`,
    );
  }
  const total = doc.match(
    /\| \*\*Total\*\* \| \*\*([\d,]+)\*\* \| \*\*([\d,]+)\*\* \| \*\*([\d.]+)%\*\* \| all six templates \+ demo \|/,
  );
  assert.ok(total, "SHARE table Total pankti (demo samet label) nahi mili");
  assert.equal(Number(total[1].replaceAll(",", "")), beforeSum, "SHARE total before yog stale hai");
  assert.equal(Number(total[2].replaceAll(",", "")), afterSum, "SHARE total after yog stale hai");
  assert.equal(
    Number(total[3]),
    Number((((beforeSum - afterSum) / beforeSum) * 100).toFixed(1)),
    "SHARE total percent hisaab stale hai",
  );
});

test("README $19 gross math hisaab bandha hai (Task 300)", () => {
  // ₹999/₹499 wala hisaab Task 290 se bandha tha, $19 wala nahi.
  const m = read("README.md").match(/At a \$(\d+) list price, ~(\d+) bundles ≈ \$(\d+) gross/);
  assert.ok(m, "README $19 gross math nahi mila");
  const product = Number(m[1]) * Number(m[2]);
  assert.ok(
    Math.abs(product - Number(m[3])) <= 10,
    `README $ gross hisaab stale hai (${m[2]} × $${m[1]} = $${product}, daava ~$${m[3]})`,
  );
});

test("PERF sim-tick duplicate ek hi number bolte hain (Task 300)", () => {
  // Timing machine-par-nirbhar hai, exact value pin nahi ho
  // sakti — par teen jagah dohraaya number ek hi hona chahiye,
  // ek jagah badle to baaki stale na rahein.
  const perf = read("docs/PERF-GATE.md");
  const ticks = [...perf.matchAll(/([\d.]+) ms\/tick/g)].map((m) => m[1]);
  assert.ok(ticks.length >= 3, `PERF sim-tick daave mile nahi (${ticks.length})`);
  assert.ok(
    ticks.every((t) => t === ticks[0]),
    `PERF sim-tick duplicate alag hain: ${ticks.join(", ")}`,
  );
  assert.ok(perf.includes("36,000 ticks"), "PERF sim tick ginati daava gayab hai");
});

test("Wave 47 sweep doc hai aur board sach (0/₹0/UNTESTED) barkaraar hai (Task 300)", () => {
  const doc = read("docs/DOCS-STALE-SWEEP-WAVE47.md");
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
    "test/docs-numbers-sweep.test.mjs",
  ]) {
    assert.ok(doc.includes(rel), `sweep doc ki coordinator list mein ${rel} nahi hai`);
  }
});
