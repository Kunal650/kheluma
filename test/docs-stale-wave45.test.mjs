// Wave 45, Task 290: docs stale sweep guard (dasvi sweep).
// Sweep record: docs/DOCS-STALE-SWEEP-WAVE45.md
//
// Is sweep mein mila tha: Wave 42/43 docs (print-encoding/
// print-charset, count-form, lang-aria/aria-select,
// rule-dangling/rule-preview) ki woh seemaein jo Wave 43/44
// mein fix/model badli, supersede note ke bina present-tense
// mein thi — aathon par Wave 45 sweep note juda. LOAD-TIME/
// PERF-GATE ki "sabse bade module" soochi mein share sim se
// upar tha jabki sim bada hai — kram sahi hua. Size daave
// (shell initial/total/gzip, boot, demo export) disk-naap se
// current mile.
//
// Ye guard un daavon ko bandhta hai jo pehle guard se bahar
// the: sabse-bade module ka kram (number sahi, ranking galat
// ho sakti thi), LOAD table ke duplicate (requests/modules/
// edges/lazy + byte→KiB hisaab), PERF budget cap constants
// se, frame split ka yog, OFFLINE "1 MB se kam" daava total
// shell se, README gross math ka hisaab + daam ki ekroopata,
// demo video samay/size cross-doc, aur sabse bada template
// kaun hai (pahadi-rasta) asal export naap se.
//
// Ismein koi ledger/test-count pin NAHI hai — board bump
// (282 se 287) coordinator ka kaam hai, ye test usse bina
// wajah nahi tootna chahiye. Historical docs sweep se bahar
// hain.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");

test("Wave 42/43 docs Wave 43/44 fixon ke supersede note ke saath hain (Task 290)", () => {
  const pairs = [
    ["docs/PRINT-CHARSET-WAVE43.md", "docs/PRINT-META-WAVE44.md"],
    ["docs/COUNT-FORM-WAVE43.md", "docs/COUNT-RANGE-WAVE44.md"],
    ["docs/ARIA-SELECT-WAVE43.md", "test/select-sync-task282.test.mjs"],
    ["docs/RULE-PREVIEW-WAVE43.md", "test/rule-text-grapheme.test.mjs"],
    ["docs/PRINT-ENCODING-WAVE42.md", "docs/PRINT-META-WAVE44.md"],
    ["docs/COUNT-FORM-WAVE42.md", "docs/COUNT-RANGE-WAVE44.md"],
    ["docs/LANG-ARIA-WAVE42.md", "docs/ARIA-SELECT-WAVE43.md"],
    ["docs/RULE-DANGLING-WAVE42.md", "docs/RULE-PREVIEW-WAVE43.md"],
  ];
  for (const [oldDoc, newDoc] of pairs) {
    const text = read(oldDoc);
    assert.ok(
      text.includes("Wave 45 sweep note") && text.includes(newDoc),
      `${oldDoc} mein supersede note (${newDoc}) nahi hai — purani seema current lagegi`,
    );
    assert.ok(text.includes("UNTESTED"), `${oldDoc} mein UNTESTED sach hata hai`);
  }
});

test("sabse-bade module soochi ka kram disk-naap se utarta hai (Task 290)", () => {
  // Number disk se bandhe the (Task 260), par kram nahi — sim
  // share se bada ho gaya tha, soochi share ko upar bolti rahi.
  const perf = read("docs/PERF-GATE.md").replace(/\s+/g, " ");
  const perfList = perf.match(
    /Largest initial-shell files \(Wave \d+ naap\): (.+?) \(validator/,
  );
  assert.ok(perfList, "PERF-GATE largest-files soochi nahi mili");
  const perfEntries = [...perfList[1].matchAll(/src\/([\w-]+)\.js` ([\d.]+) KiB/g)];
  assert.ok(perfEntries.length >= 5, `PERF soochi chhoti hai (${perfEntries.length})`);
  let prev = Infinity;
  for (const [, name, kib] of perfEntries) {
    const disk = statSync(join(root, `src/${name}.js`)).size;
    assert.equal(
      Number(kib),
      Number((disk / 1024).toFixed(1)),
      `PERF-GATE src/${name}.js size stale hai (disk ${disk} B)`,
    );
    assert.ok(disk <= prev, `PERF-GATE soochi kram stale hai: ${name} upar wale se bada hai`);
    prev = disk;
  }
  const load = read("docs/LOAD-TIME-BUDGET.md").replace(/\s+/g, " ");
  const loadList = load.match(/Sabse bade: (.+? B)\. Sabse lambi/);
  assert.ok(loadList, "LOAD-TIME sabse-bade soochi nahi mili");
  const loadEntries = [...loadList[1].matchAll(/src\/([\w-]+)\.js` ([\d,]+) B/g)];
  assert.ok(loadEntries.length >= 4, `LOAD soochi chhoti hai (${loadEntries.length})`);
  prev = Infinity;
  for (const [, name, bytes] of loadEntries) {
    const disk = statSync(join(root, `src/${name}.js`)).size;
    assert.equal(
      Number(bytes.replaceAll(",", "")),
      disk,
      `LOAD-TIME src/${name}.js size stale hai (disk ${disk} B)`,
    );
    assert.ok(disk <= prev, `LOAD-TIME soochi kram stale hai: ${name} upar wale se bada hai`);
    prev = disk;
  }
});

test("LOAD table duplicate aur byte-KiB hisaab graph se bandhe hain (Task 290)", async () => {
  const { LAZY_SHELL_MODULES } = await import("../tools/perf.js");
  const seen = new Map();
  let maxDepth = 0;
  const walk = (rel, depth) => {
    if (seen.has(rel) && seen.get(rel) >= depth) return;
    seen.set(rel, depth);
    maxDepth = Math.max(maxDepth, depth);
    for (const m of read(rel).matchAll(
      /^\s*(?:import|export)[^'"]*from\s*['"](\.\/[^'"]+)['"]/gm,
    )) walk(`src/${m[1].slice(2)}`, depth + 1);
    for (const m of read(rel).matchAll(/^\s*import\s*['"](\.\/[^'"]+)['"]/gm)) {
      walk(`src/${m[1].slice(2)}`, depth + 1);
    }
  };
  walk("src/app.js", 0);
  const doc = read("docs/LOAD-TIME-BUDGET.md");
  // Table ki panktiyaan prose se alag stale ho sakti thi.
  const req = doc.match(/\| Initial requests \(files\) \| ≤ \d+ requests \| (\d+) requests \|/);
  assert.ok(req, "LOAD table requests pankti nahi mili");
  assert.equal(
    Number(req[1]),
    seen.size + 5, // index + styles + manifest + icon.svg + icon-192
    `LOAD requests stale hai (graph ${seen.size} modules + 5 boot file)`,
  );
  const depth = doc.match(/\| Import-graph depth \| ≤ \d+ edges \| (\d+) edges \|/);
  assert.ok(depth, "LOAD table depth pankti nahi mili");
  assert.equal(Number(depth[1]), maxDepth, `LOAD depth stale hai (graph ${maxDepth})`);
  const lazy = doc.match(/\| Lazy modules in boot graph \| 0 \| 0 of (\d+) \|/);
  assert.ok(lazy, "LOAD table lazy pankti nahi mili");
  assert.equal(
    Number(lazy[1]),
    LAZY_SHELL_MODULES.length,
    `LOAD lazy ginati stale hai (asal ${LAZY_SHELL_MODULES.length})`,
  );
  for (const label of ["Initial load, raw", "Initial load, gzip-sum"]) {
    const m = doc.match(
      new RegExp(`\\| ${label.replace(",", "\\,")} \\|[^|]*\\| ([\\d,]+) B \\(([\\d.]+) KiB\\) \\|`),
    );
    assert.ok(m, `LOAD table ${label} pankti nahi mili`);
    const bytes = Number(m[1].replaceAll(",", ""));
    assert.equal(
      Number(m[2]),
      Number((bytes / 1024).toFixed(1)),
      `LOAD ${label} KiB hisaab stale hai (${bytes} B)`,
    );
  }
});

test("PERF budget cap aur frame split constants se bandhe hain (Task 290)", async () => {
  const {
    BUDGETS, SHELL_REGRESSION_BUDGETS, SHELL_TOTAL_RAW_BUDGET,
    FRAME_BUDGET_MS, FRAME_BUDGET_SPLIT_MS,
  } = await import("../tools/perf.js");
  const perf = read("docs/PERF-GATE.md");
  const caps = [
    [`≤ ${(BUDGETS.editor / 1024 / 1024).toFixed(2)} MiB`, "editor ceiling"],
    [`≤ ${SHELL_REGRESSION_BUDGETS.raw / 1024} KiB`, "initial raw cap"],
    [`≤ ${SHELL_REGRESSION_BUDGETS.gzip / 1024} KiB regression cap`, "gzip cap"],
    [`≤ ${SHELL_TOTAL_RAW_BUDGET / 1024} KiB`, "total cap"],
  ];
  for (const [needle, label] of caps) {
    assert.ok(perf.includes(needle), `PERF-GATE mein ${label} "${needle}" nahi hai — cap badla to doc badlo`);
  }
  const splitSum = Object.values(FRAME_BUDGET_SPLIT_MS).reduce((a, b) => a + b, 0);
  assert.ok(
    perf.includes(`slices sum to ${splitSum.toFixed(1)} ms ≤ ${FRAME_BUDGET_MS.toFixed(1)} ms`),
    `PERF-GATE frame split yog stale hai (asal ${splitSum.toFixed(1)} ms)`,
  );
  for (const [key, label] of [
    ["sim", "Sim"], ["render", "Render"],
    ["inputLayout", "Input + layout"], ["headroom", "Headroom"],
  ]) {
    assert.ok(
      perf.includes(`| ${label} `) &&
        perf.includes(`| ${FRAME_BUDGET_SPLIT_MS[key].toFixed(1)} ms |`),
      `PERF-GATE frame slice ${label} stale hai (asal ${FRAME_BUDGET_SPLIT_MS[key]} ms)`,
    );
  }
});

test("OFFLINE 1 MB se kam daava total shell disk-naap se bandha hai (Task 290)", async () => {
  const { LAZY_SHELL_MODULES } = await import("../tools/perf.js");
  assert.ok(LAZY_SHELL_MODULES.length > 0);
  const pilotModules = new Set([
    "pilot-time-tracker.js", "scorecard-tally.js", "pilot-backup.js",
  ]);
  const shell = [
    "index.html", "styles.css", "manifest.webmanifest", "icon.svg",
    "icon-192.png", "icon-512.png", "sw.js",
    ...readdirSync(join(root, "src")).sort()
      .filter((f) => f.endsWith(".js") && !pilotModules.has(f))
      .map((f) => `src/${f}`),
  ];
  const totalKiB = shell.reduce(
    (s, f) => s + statSync(join(root, f)).size, 0,
  ) / 1024;
  const offline = read("docs/OFFLINE-INSTALL-HINDI.md");
  const claims = [...offline.matchAll(/लगभग 1 MB से\s+कम/g)];
  assert.ok(claims.length >= 2, `OFFLINE 1 MB daave mile nahi (${claims.length})`);
  assert.ok(
    totalKiB < 1024,
    `OFFLINE "1 MB se kam" stale hai — total shell ${totalKiB.toFixed(1)} KiB hai`,
  );
});

test("README gross math hisaab aur daam ekroopata bandhe hain (Task 290)", () => {
  const readme = read("README.md");
  const bundle = readme.match(/(\d+) bundles × ₹([\d,]+) = ₹([\d,]+)/);
  assert.ok(bundle, "README bundle gross math nahi mila");
  assert.equal(
    Number(bundle[1]) * Number(bundle[2].replaceAll(",", "")),
    Number(bundle[3].replaceAll(",", "")),
    "README bundle gross hisaab stale hai",
  );
  const packs = readme.match(/(\d+) packs × ₹([\d,]+) ≈ ₹([\d,]+) gross/);
  assert.ok(packs, "README pack gross math nahi mila");
  assert.equal(
    Number(packs[1]) * Number(packs[2].replaceAll(",", "")),
    Number(packs[3].replaceAll(",", "")),
    "README pack gross hisaab stale hai",
  );
  // Daam har current doc mein ek jaise hon (₹199–499 / ₹999).
  for (const rel of ["README.md", "docs/BOARD.md", "docs/ITCH-PAGE-DRAFT.md", "docs/PAID-PACK-SPEC.md"]) {
    const text = read(rel);
    assert.ok(
      /₹199[–-]₹?499/.test(text) && text.includes("₹999"),
      `${rel} mein daam (₹199–499 / bundle ₹999) mel nahi khata`,
    );
  }
});

test("demo video samay/size cross-doc ek hai (Task 290)", () => {
  const note = read("docs/DEMO-VIDEO.md");
  const dur = note.match(/\*\*Duration:\*\* ([\d.]+) second/);
  const size = note.match(/\*\*Size:\*\* ([\d,]+) bytes \(~([\d.]+) MiB\)/);
  assert.ok(dur && size, "DEMO-VIDEO duration/size daava nahi mila");
  const bytes = Number(size[1].replaceAll(",", ""));
  assert.equal(
    Number(size[2]),
    Number((bytes / 1024 / 1024).toFixed(1)),
    "DEMO-VIDEO MiB hisaab stale hai",
  );
  const readme = read("README.md");
  assert.ok(
    readme.includes(`about ${Math.round(Number(dur[1]))} seconds`) &&
      readme.includes(`about ${size[2]} MiB`),
    "README demo video samay/size DEMO-VIDEO note se alag hai",
  );
  assert.ok(
    read("docs/DEMO-VIDEO-UPLOAD-PACK.md").includes(`${dur[1]} second`),
    "DEMO-VIDEO-UPLOAD-PACK duration note se alag hai",
  );
});

test("sabse bada template pahadi-rasta hi hai, asal export naap se (Task 290)", async () => {
  const { buildExportHtml, EXPORT_REQUIRED_MODULES } =
    await import("../src/exporter.js");
  const { TEMPLATES } = await import("../src/templates.js");
  const jsModules = {};
  for (const n of [...EXPORT_REQUIRED_MODULES, "sfx"]) {
    jsModules[n] = read(`src/${n}.js`);
  }
  const sources = { css: read("styles.css"), jsModules };
  const sizes = TEMPLATES.map((tpl) => [
    tpl.id,
    buildExportHtml(JSON.parse(JSON.stringify(tpl.game)), sources).bytes,
  ]);
  const [largestId, largestBytes] = sizes.reduce((a, b) => (b[1] > a[1] ? b : a));
  const perf = read("docs/PERF-GATE.md");
  assert.ok(
    perf.includes(`largest template (${largestId})`),
    `PERF-GATE sabse-bada template stale hai (asal ${largestId})`,
  );
  assert.ok(
    perf.includes(`${(largestBytes / 1024).toFixed(1)} KiB`),
    `PERF-GATE sabse-bada size stale hai (disk ${(largestBytes / 1024).toFixed(1)} KiB)`,
  );
});

test("Wave 45 sweep doc hai aur board sach (0/₹0/UNTESTED) barkaraar hai (Task 290)", () => {
  const doc = read("docs/DOCS-STALE-SWEEP-WAVE45.md");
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
