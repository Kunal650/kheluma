// Wave 43, Task 280: docs stale sweep guard (navi sweep).
// Sweep record: docs/DOCS-STALE-SWEEP-WAVE43.md
//
// Is sweep mein mila tha: Wave 41 docs (lang-aria/print-escape/
// rule-entity-ref/count-form-cli) ki woh seemaein jo Wave 42 mein
// fix ho gayin, supersede note ke bina present-tense mein thi —
// chaaron par Wave 43 sweep note juda. Size/template/feature ke
// baaki current daave disk/code se mel khate mile.
//
// Ye guard un daavon ko bandhta hai jo pehle guard se bahar the:
// PERF-GATE prose mein dohraaye size number (table se alag ho
// sakte the — largest-template duplicate wala bug Task 250 mein
// yahi tha), headroom ka hisaab (920-total, 160-largest, OFFLINE
// lagbhag demo), PERF contrast ratio, Devanagari/numeric template
// ginati wale bache doc, ITCH screenshot byte/dimension, WIN-SHARE
// module byte size, guide ke tour-kadam/signboard-cap, aur
// LOAD-TIME ke module-ginati/depth/chain daave.
//
// Ismein koi ledger/test-count pin NAHI hai — board bump
// (272 se 277) coordinator ka kaam hai, ye test usse bina wajah
// nahi tootna chahiye. Historical docs sweep se bahar hain.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");

test("Wave 41 docs Wave 42 fixon ke supersede note ke saath hain (Task 280)", () => {
  const pairs = [
    ["docs/LANG-ARIA-WAVE41.md", "docs/LANG-ARIA-WAVE42.md"],
    ["docs/PRINT-ESCAPE-WAVE41.md", "docs/PRINT-ENCODING-WAVE42.md"],
    ["docs/RULE-ENTITY-REF-WAVE41.md", "docs/RULE-DANGLING-WAVE42.md"],
    ["docs/COUNT-FORM-CLI-WAVE41.md", "docs/COUNT-FORM-WAVE42.md"],
  ];
  for (const [oldDoc, newDoc] of pairs) {
    const text = read(oldDoc);
    assert.ok(
      text.includes("Wave 43 sweep note") && text.includes(newDoc),
      `${oldDoc} mein supersede note (${newDoc}) nahi hai — purani seema current lagegi`,
    );
    assert.ok(text.includes("UNTESTED"), `${oldDoc} mein UNTESTED sach hata hai`);
  }
});

test("PERF prose duplicate size aur headroom hisaab table se bandhe hain (Task 280)", () => {
  const perf = read("docs/PERF-GATE.md");
  const grab = (re, label) => {
    const m = perf.match(re);
    assert.ok(m, `PERF-GATE mein ${label} daava nahi mila — pattern toota hai`);
    return Number(m[1]);
  };
  const total = grab(/shell total[^|]*\|[^|]*\| ([\d.]+) KiB/, "total table");
  const initial = grab(/Initial shell regression cap[^|]*\|[^|]*\| ([\d.]+) KiB/, "initial table");
  const gzip = grab(/Initial shell, gzip sum[^|]*\|[^|]*\| ([\d.]+) KiB/, "gzip table");
  const demo = grab(/demo game[^|]*\|[^|]*\| ([\d.]+) KiB, sabse bada template ([\d.]+) KiB/, "demo table");
  const largest = Number(perf.match(/sabse bada template ([\d.]+) KiB/)[1]);
  // Prose mein dohraaye number table se alag hue to ek stale hai.
  const prose = [
    [/initial shell \(page khulte hi load\/parse\) ([\d.]+) KiB raw/, initial, "prose initial"],
    [/([\d.]+) KiB gzip-sum hai/, gzip, "prose gzip"],
    [/Total \(initial \+ lazy\) ([\d.]+) KiB/, total, "prose total"],
    [/initial shell ([\d.]+) KiB\s+\(700 KiB cap/, initial, "honest-limits initial"],
    [/total ([\d.]+) KiB ab bhi bada/, total, "honest-limits total"],
  ];
  for (const [re, expected, label] of prose) {
    assert.equal(grab(re, label), expected, `PERF-GATE ${label} duplicate stale hai`);
  }
  // Headroom hisaab: number sahi jagah chhapa hona kaafi nahi,
  // ghataav bhi sahi ho (cap badle ya size badle to pakda jaaye).
  const headroom = grab(/headroom ([\d.]+) KiB, Wave \d+ re-naap/, "total headroom");
  assert.equal(
    headroom.toFixed(1),
    (920 - total).toFixed(1),
    `PERF-GATE headroom hisaab stale: ${headroom} (920 - ${total} = ${(920 - total).toFixed(1)})`,
  );
  const release = read("docs/RELEASE-CHECKLIST.md");
  const relHead = release.match(/headroom ~(\d+) KiB hai \(Wave \d+ naap: sabse bada ([\d.]+) KiB/);
  assert.ok(relHead, "RELEASE-CHECKLIST headroom daava nahi mila");
  assert.equal(Number(relHead[2]), largest, "RELEASE sabse-bada PERF se alag hai");
  assert.equal(
    Number(relHead[1]),
    Math.round(160 - largest),
    `RELEASE headroom hisaab stale: ~${relHead[1]} (160 - ${largest})`,
  );
  const offline = read("docs/OFFLINE-INSTALL-HINDI.md").match(/लगभग (\d+) KiB/);
  assert.ok(offline, "OFFLINE lagbhag-size daava nahi mila");
  assert.equal(
    Number(offline[1]),
    Math.round(demo),
    `OFFLINE lagbhag-size stale: ${offline[1]} KiB (demo ${demo} KiB)`,
  );
});

test("PERF contrast ratio asal palette naap se bandhe hain (Task 280)", async () => {
  const { UI_PALETTE_PAIRS, checkContrast } = await import("../tools/perf.js");
  const perf = read("docs/PERF-GATE.md");
  const labels = [
    ["body", "body text on page background"],
    ["button", "button text on button background"],
    ["selected button", "button text on selected button"],
    ["primary button", "primary button text (bold)"],
    ["touch button", "touch button text"],
    ["card", "card text on card background"],
  ];
  const { rows } = checkContrast(UI_PALETTE_PAIRS);
  for (const [docLabel, rowName] of labels) {
    const row = rows.find((r) => r.name === rowName);
    assert.ok(row, `palette pair "${rowName}" nahi mila`);
    assert.ok(
      perf.includes(`${docLabel} ${row.ratio.toFixed(2)}`),
      `PERF-GATE mein ${docLabel} contrast ${row.ratio.toFixed(2)} nahi hai — rang badla to doc dobara naapo`,
    );
  }
});

test("bache template-ginati roop (छह / 6 templates) TEMPLATES se bandhe hain (Task 280)", async () => {
  const { TEMPLATES } = await import("../src/templates.js");
  const n = TEMPLATES.length;
  // Task 260 ka guard chhah/six/validator-passed roop 8 doc mein
  // dekhta tha; Devanagari छह aur numeric "6 templates" bahar the.
  let claims = 0;
  for (const rel of ["docs/TEMPLATE-GALLERY.md", "docs/TEMPLATE-BALANCE-AUDIT.md"]) {
    if (read(rel).includes("छह")) {
      claims++;
      assert.equal(6, n, `${rel} mein छह template daava stale hai (asal ${n})`);
    }
  }
  for (const m of read("docs/SHARE-QR-SCAN-SIM.md").matchAll(/(\d+) templates/g)) {
    claims++;
    assert.equal(Number(m[1]), n, `SHARE-QR-SCAN-SIM template ginati stale: ${m[0]} (asal ${n})`);
  }
  // Gallery ke level-size daave bhi asal template se bandhe hon.
  const gallery = read("docs/TEMPLATE-GALLERY.md");
  for (const tpl of TEMPLATES.slice(0, 3)) {
    assert.ok(
      gallery.includes(`${tpl.game.width}×${tpl.game.height} tiles`),
      `TEMPLATE-GALLERY mein ${tpl.id} ka ${tpl.game.width}×${tpl.game.height} size nahi hai`,
    );
  }
  assert.ok(claims >= 3, `template ginati daave mile hi nahi (${claims}) — pattern toota hai`);
});

test("ITCH screenshot aur thumbnail byte/dimension disk se bandhe hain (Task 280)", () => {
  const pngSize = (rel) => {
    const buf = readFileSync(join(root, rel));
    return { bytes: buf.length, w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  };
  const itch = read("docs/ITCH-PAGE-DRAFT.md");
  let claims = 0;
  for (const m of itch.matchAll(/`([\w-]+\.png)` \((\d+)x(\d+), ([\d,]+) bytes\)/g)) {
    claims++;
    const disk = pngSize(`docs/assets/${m[1]}`);
    assert.equal(disk.w, Number(m[2]), `${m[1]} chaudaai stale hai`);
    assert.equal(disk.h, Number(m[3]), `${m[1]} unchaai stale hai`);
    assert.equal(
      disk.bytes,
      Number(m[4].replaceAll(",", "")),
      `${m[1]} byte size stale hai (disk ${disk.bytes})`,
    );
  }
  assert.ok(claims >= 5, `ITCH screenshot daave mile hi nahi (${claims}) — pattern toota hai`);
  const thumb = pngSize("docs/assets/demo-thumbnail.png");
  assert.ok(
    read("docs/DEMO-VIDEO-UPLOAD-PACK.md").includes(
      `demo-thumbnail.png\` — ${thumb.w}×${thumb.h} PNG`,
    ),
    `DEMO-VIDEO-UPLOAD-PACK thumbnail dimension stale hai (disk ${thumb.w}×${thumb.h})`,
  );
});

test("WIN-SHARE module byte size disk se bandha hai (Task 280)", () => {
  const bytes = statSync(join(root, "src/win-share-prompt.js")).size;
  assert.ok(
    read("docs/WIN-SHARE-PROMPT.md").includes(
      `src/win-share-prompt.js\` (${bytes.toLocaleString("en-US")} B`,
    ),
    `WIN-SHARE-PROMPT module size stale hai (disk ${bytes} B)`,
  );
});

test("CREATOR-GUIDE tour kadam aur signboard cap code se bandhe hain (Task 280)", async () => {
  const { ONBOARDING_STEPS } = await import("../src/onboarding.js");
  const { MAX_SIGNBOARD_TEXT_CHARS } = await import("../src/signboard.js");
  const guide = read("docs/CREATOR-GUIDE.md");
  assert.ok(
    guide.includes(`tour** (${ONBOARDING_STEPS.length} kadam)`) &&
      guide.includes(`${ONBOARDING_STEPS.length}-step tour`),
    `CREATOR-GUIDE tour kadam stale hai (asal ${ONBOARDING_STEPS.length})`,
  );
  assert.ok(
    guide.includes(`${MAX_SIGNBOARD_TEXT_CHARS} akshar tak`) &&
      guide.includes(`up to ${MAX_SIGNBOARD_TEXT_CHARS} characters`),
    `CREATOR-GUIDE signboard cap stale hai (asal ${MAX_SIGNBOARD_TEXT_CHARS})`,
  );
});

test("LOAD-TIME module ginati, depth aur chain import graph se bandhe hain (Task 280)", () => {
  const seen = new Map();
  let maxChain = [];
  const walk = (rel, chain) => {
    if (chain.includes(rel)) return;
    const next = [...chain, rel];
    if (next.length > maxChain.length) maxChain = next;
    if (seen.has(rel) && seen.get(rel) >= next.length) return;
    seen.set(rel, next.length);
    for (const m of read(rel).matchAll(
      /^\s*(?:import|export)[^'"]*from\s*['"](\.\/[^'"]+)['"]/gm,
    )) {
      walk(`src/${m[1].slice(2)}`, next);
    }
    for (const m of read(rel).matchAll(/^\s*import\s*['"](\.\/[^'"]+)['"]/gm)) {
      walk(`src/${m[1].slice(2)}`, next);
    }
  };
  walk("src/app.js", []);
  const doc = read("docs/LOAD-TIME-BUDGET.md");
  assert.ok(
    doc.includes(`${seen.size} modules`),
    `LOAD-TIME module ginati stale hai (graph ${seen.size})`,
  );
  assert.ok(
    doc.includes(`${maxChain.length - 1} edges`),
    `LOAD-TIME depth stale hai (graph ${maxChain.length - 1} edges)`,
  );
  const chainNames = maxChain.map((f) => f.replace("src/", "").replace(".js", ""));
  assert.ok(
    doc.replace(/\s+/g, " ").includes(chainNames.join(" → ")),
    `LOAD-TIME chain stale hai (graph ${chainNames.join(" → ")})`,
  );
});

test("Wave 43 sweep doc hai aur board sach (0/₹0/UNTESTED) barkaraar hai (Task 280)", () => {
  const doc = read("docs/DOCS-STALE-SWEEP-WAVE43.md");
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
