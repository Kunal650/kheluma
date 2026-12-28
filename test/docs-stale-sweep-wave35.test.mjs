// Wave 35, Task 240: docs stale sweep guard (ledger/test-count ke
// alawa wale current daave). Sweep record: docs/DOCS-STALE-SWEEP-WAVE35.md
//
// Is sweep mein mila tha: CREATOR-GUIDE Wave 7-8 se pehle ki haalat
// bata raha tha (teen template, naya-game/rename/entity-erase/
// rule-delete "nahi hai", touch button sabse neeche, aadhi UI
// Hindi), ITCH draft + video script mein teen template, LOAD-TIME
// boot size disk se peeche, PERF-GATE per-module size + aadhi lazy
// list, RELEASE headroom ~66 (asal ~65). Sab fix.
//
// Ye guard un daavon ko code/disk se baandhta hai taaki feature
// judne par guide chupke se purana na rahe. Ismein koi ledger/
// test-count pin NAHI hai — board bump coordinator ka kaam hai,
// ye test usse bina wajah nahi tootna chahiye. Historical docs
// (retrospectives, NOVICE-AUDIT snapshots, wave audits) sweep se
// bahar hain; sirf current-facing docs jaanche jaate hain.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");

// Current-facing docs jahan feature/template daava aaj ka sach hona
// chahiye. Wave-dated audit/plan/retrospective yahan nahi hain.
const CURRENT_DOCS = [
  "README.md",
  "docs/CREATOR-GUIDE.md",
  "docs/ITCH-PAGE-DRAFT.md",
  "docs/CREATOR-GUIDE-VIDEO-SCRIPT.md",
  "docs/TEMPLATE-GALLERY.md",
];

test("current docs mein purana teen-template daava nahi hai", async () => {
  const { TEMPLATES } = await import("../src/templates.js");
  assert.equal(TEMPLATES.length, 6, "template count badla — docs dobara jaancho");
  const stale = [
    /teen template/i, /teen taiyaar/i, /तीन तैयार/, /three ready templates/i,
    /there are three/i, /teenon templates/i,
  ];
  for (const rel of CURRENT_DOCS) {
    const text = read(rel);
    for (const re of stale) {
      assert.ok(!re.test(text), `${rel} mein stale teen-template daava: ${text.match(re)?.[0]}`);
    }
  }
  // Guide + itch draft chhah ke chhah naam lete hain (aadhi list bhi stale hai).
  for (const rel of ["docs/CREATOR-GUIDE.md", "docs/ITCH-PAGE-DRAFT.md"]) {
    const text = read(rel);
    for (const tpl of TEMPLATES) {
      assert.ok(
        text.includes(tpl.name.hi),
        `${rel} mein template "${tpl.name.hi}" ka naam nahi hai`,
      );
    }
  }
});

test("CREATOR-GUIDE feature status code se mel khata hai", () => {
  const guide = read("docs/CREATOR-GUIDE.md");
  const index = read("index.html");
  // Naya game + rename: button index mein hai to guide "nahi hai" na kahe.
  assert.ok(index.includes('id="new-game"') && index.includes('id="rename-game"'));
  assert.ok(guide.includes("नया गेम") && guide.includes("नाम बदलो"));
  assert.ok(!/naam badalne ka\s+button abhi nahi/i.test(guide));
  assert.ok(!/no blank-new-game or rename/i.test(guide));
  // Entity erase touch se: erase-entity module hai to guide wahi kahe.
  assert.ok(read("src/erase-entity.js").includes("PROTECTED_ENTITY_TYPES"));
  assert.ok(!/चीज़ hatane ka touch button abhi nahi/i.test(guide));
  assert.ok(!/no touch button to remove/i.test(guide));
  // Rule delete hai, edit-in-place nahi — dono sach ek saath.
  assert.ok(read("src/app.js").includes("data-rule-remove"));
  assert.ok(!/rule abhi hataya nahi ja sakta/i.test(guide));
  assert.ok(!/rule cannot be deleted/i.test(guide));
  assert.ok(/edit-in-place/.test(guide), "rule edit seema sach mein likhi rahe");
  // Touch layout: sabse neeche/scroll wala purana daava na rahe,
  // aur real-phone UNTESTED caveat bhi na hate.
  assert.ok(!/touch button page ke sabse neeche/i.test(guide));
  assert.ok(!/buttons are at the very bottom/i.test(guide));
  assert.ok(guide.includes("UNTESTED"));
  // Bhasha: aadhi-UI-Hindi seema purani hai.
  assert.ok(!/Hindi\s+mein hi rehte hain/i.test(guide));
  assert.ok(!/stay in Hindi for now/i.test(guide));
  // Flyer/guardian palette mein hain to guide ki entity list mein bhi hon.
  const editor = read("src/editor.js");
  assert.ok(editor.includes('"flyer"') && editor.includes('"guardian"'));
  assert.ok(guide.includes("उड़ने वाला") && guide.includes("बड़ा रक्षक"));
});

test("README error-code daava asal count se bandha hai", async () => {
  const { ERROR_MESSAGES } = await import("../src/error-messages.js");
  const n = Object.keys(ERROR_MESSAGES).length;
  assert.ok(
    read("README.md").includes(`${n} codes in three languages now`),
    `README mein current error-code count ${n} nahi hai — dobara jaancho`,
  );
});

test("LOAD-TIME boot size disk-naap se milta hai (Task 240)", () => {
  // Boot set docs/LOAD-TIME-BUDGET.md jaisa: index + styles +
  // manifest + icon.svg + icon-192 + src/app.js ka static import
  // graph. Dynamic import() lazy hai, graph mein nahi aata.
  const boot = new Set([
    "index.html", "styles.css", "manifest.webmanifest",
    "icon.svg", "icon-192.png",
  ]);
  const queue = ["src/app.js"];
  while (queue.length) {
    const rel = queue.pop();
    if (boot.has(rel)) continue;
    boot.add(rel);
    for (const m of read(rel).matchAll(
      /^\s*(?:import|export)[^'"]*from\s*['"](\.\/[^'"]+)['"]/gm,
    )) {
      queue.push(`src/${m[1].slice(2)}`);
    }
    for (const m of read(rel).matchAll(/^\s*import\s*['"](\.\/[^'"]+)['"]/gm)) {
      queue.push(`src/${m[1].slice(2)}`);
    }
  }
  const fmt = (b) => b.toLocaleString("en-US");
  const kib = (b) => (b / 1024).toFixed(1);
  let raw = 0, gz = 0;
  for (const rel of boot) {
    const buf = readFileSync(join(root, rel));
    raw += buf.length;
    gz += gzipSync(buf, { level: 9 }).length;
  }
  const doc = read("docs/LOAD-TIME-BUDGET.md");
  assert.ok(
    doc.includes(`${fmt(raw)} B (${kib(raw)} KiB)`),
    `LOAD-TIME mein boot raw disk-naap ${fmt(raw)} B (${kib(raw)} KiB) nahi hai — dobara naap kar likho`,
  );
  assert.ok(
    doc.includes(`${fmt(gz)} B (${kib(gz)} KiB)`),
    `LOAD-TIME mein boot gzip disk-naap ${fmt(gz)} B (${kib(gz)} KiB) nahi hai — dobara naap kar likho`,
  );
  assert.ok(
    doc.includes(`${boot.size} requests`),
    `LOAD-TIME mein boot requests ${boot.size} nahi hai`,
  );
  // Sabse bada module bhi naap se bandha rahe.
  const appBytes = readFileSync(join(root, "src/app.js")).length;
  assert.ok(doc.includes(`src/app.js\` ${fmt(appBytes)} B`));
  const perf = read("docs/PERF-GATE.md");
  assert.ok(
    perf.includes(`src/app.js\` ${kib(appBytes)} KiB`),
    `PERF-GATE mein app.js disk-naap ${kib(appBytes)} KiB nahi hai`,
  );
  const simBytes = readFileSync(join(root, "src/sim.js")).length;
  assert.ok(
    perf.includes(`src/sim.js\`\n${kib(simBytes)} KiB`) ||
      perf.includes(`src/sim.js\` ${kib(simBytes)} KiB`),
    `PERF-GATE mein sim.js disk-naap ${kib(simBytes)} KiB nahi hai`,
  );
});

test("PERF-GATE lazy list poori hai (LAZY_SHELL_MODULES se bandhi)", async () => {
  const { LAZY_SHELL_MODULES } = await import("../tools/perf.js");
  const perf = read("docs/PERF-GATE.md");
  for (const name of LAZY_SHELL_MODULES) {
    assert.ok(perf.includes(`\`${name}\``), `PERF-GATE lazy list mein ${name} nahi hai`);
  }
  assert.ok(perf.includes(`kul ${LAZY_SHELL_MODULES.length}`));
});

test("sweep doc hai aur board sach (0/₹0/UNTESTED) barkaraar hai", () => {
  const doc = read("docs/DOCS-STALE-SWEEP-WAVE35.md");
  assert.ok(doc.includes("users 0") && doc.includes("revenue ₹0"));
  assert.ok(doc.includes("UNTESTED"));
  // Coordinator list: board-number jagah ginayi gayi hon.
  for (const rel of ["README.md", "docs/BOARD.md", "index.html", "pilot-pack.html"]) {
    assert.ok(doc.includes(rel), `sweep doc ki coordinator list mein ${rel} nahi hai`);
  }
});
