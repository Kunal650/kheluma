// Wave 24, Task 185: docs purane numbers sweep guard.
// Wave 27, Task 200: dobara sweep — RELEASE-CHECKLIST mein ledger 192 ke
// saath "(Waves 1–25)" stale mila (guard wave-range pakadta hi nahi tha),
// 1–26 fix + neeche wave-range aur 4-digit full-suite-count guard joda.
// Task 220: teesri sweep — md docs ke ledger/tests/wave daave current
// mile (coordinator 212 tak le aaya tha), par pilot-pack.html mein
// 117/100,000 (guard sirf .md dekhta tha) aur shell/export size daave
// stale mile (README 288.9/~103 KiB, PERF-GATE ~854/638.1/899.9 KiB,
// LOAD-TIME 594.3 KiB/37 requests, OFFLINE ~104 KiB, RELEASE "headroom
// patla"). Sab fix + neeche html sweep aur size-pin guard joda.
//
// Current sach (coordinator board update par yahan bhi badlo — ledger,
// tests aur CURRENT_WAVE teeno; saath mein docs ke 212/Waves 1–31 daave
// aur neeche size pins):
//   ledger 222/100,000 PASS (Waves 1–32), tests 1734/1734,
//   users 0, revenue ₹0, cost ₹0.
// BOARD.md/README.md mein ledger+users+revenue chhapa hai; tests count
// wahan chhapa NAHI hai (sweep mein verify hua), isliye 1734 ka pin
// yahan CURRENT_TESTS constant mein hai aur neeche guard hai ki koi
// current doc usse alag test-count daava na kare.
//
// Historical docs mein us samay ke numbers SAHI hain — woh allowlist
// mein hain, unhe "fix" mat karo: retrospectives, NOVICE-AUDIT
// (Wave 5 audit + re-check snapshots 90/100), WAVE-B-MOD-ASKS
// (bheje gaye drafts ka record, 90), WAVE1/WAVE2-PLAN (shuruaat ke
// numbers), LEDGER.md (wave-dar-wave progression), PROJECT.md
// (lock-time board), CHANGELOG wave entries. BOARD-WEEKLY-SNAPSHOT /
// WEEKLY-SNAPSHOT-CRON mein 152 seed-row ka historical note hai
// ("/100,000" form mein nahi, isliye sweep pattern se bahar).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");

const CURRENT_LEDGER = 222;
const CURRENT_TESTS = 1734;
const CURRENT_WAVE = 32;

// Task 185 mein fix ki gayi files: purana stale number -> 192 (coordinator
// baad mein 212 tak le aaya; neeche check current pin se hota hai).
const FIXED_FILES = [
  "docs/CREATOR-GUIDE.md", // 117 -> 192
  "docs/FOLLOW-UP-TIMING-PLAN.md", // 117 -> 192
  "docs/GAMEDEV-PROMO-REPLY-PLAYBOOK.md", // 117 -> 192
  "docs/GODOT-SHOWCASE-DRAFT.md", // 117 -> 192
  "docs/PILOT-SCORECARD.md", // 117 -> 192
  "docs/TUTOR-CHECKLIST.md", // 117 -> 192
  "docs/PERF-GATE.md", // 132 -> 192
  "docs/PILOT-REPLY-PLAYBOOK.md", // 132 -> 192
  "docs/RESERVE-OUTREACH-PACK.md", // 132 -> 192
  "docs/RELEASE-CHECKLIST.md", // 100 -> 192; Wave 27 Task 200: Waves 1–25 -> 1–26
];
const STALE_LEDGER = [90, 100, 117, 132, 182, 192, 197, 202, 207, 212, 217];

// Historical allowlist: file -> us samay ke sahi ledger numbers.
const HISTORICAL_LEDGER = {
  "docs/LEDGER.md": null, // wave progression, coordinator-owned; koi bhi purana number chalega
  "docs/PROJECT.md": new Set([10, 40]), // repo lock-time 10, staging scrubbed charter 40
  "docs/NOVICE-AUDIT.md": new Set([90, 100]),
  "docs/WAVE-B-MOD-ASKS.md": new Set([90]),
  "docs/WAVE1-PLAN.md": new Set([0]),
  "docs/WAVE2-PLAN.md": new Set([30]),
  "docs/RETROSPECTIVE-WAVE1-8.md": new Set([90, 100]),
  "docs/RETROSPECTIVE-WAVE9-14.md": new Set([100, 132]),
  "docs/RETROSPECTIVE-WAVE16-18.md": new Set([132, 152]),
  "docs/RETROSPECTIVE-WAVE19-21.md": new Set([152, 167]),
  "docs/RETROSPECTIVE-WAVE22-24.md": new Set([167, 182]),
  "docs/RETROSPECTIVE-WAVE25-27.md": new Set([182, 197]), // shuruaat 182, ant 197 (Wave 27 ant, ab historical)
  "docs/RETROSPECTIVE-WAVE28-29.md": new Set([197, 202, 207]), // shuruaat 197, Wave 28 ant 202, ant 207 (Wave 29 ant, ab historical)
  "docs/RETROSPECTIVE-WAVE30-31.md": new Set([207, 212, 217]), // shuruaat 207, Wave 30 ant 212, ant 217 (Wave 31 ant, ab historical)
};
// Historical test-count daave wali files (wave entries / shuruaat).
const HISTORICAL_TEST_COUNTS = new Set([
  "CHANGELOG.md",
  "docs/LEDGER.md",
  "docs/WAVE2-PLAN.md",
  "docs/RETROSPECTIVE-WAVE1-8.md",
  "docs/RETROSPECTIVE-WAVE9-14.md",
  "docs/RETROSPECTIVE-WAVE16-18.md",
  "docs/RETROSPECTIVE-WAVE19-21.md",
  "docs/RETROSPECTIVE-WAVE22-24.md",
  "docs/RETROSPECTIVE-WAVE25-27.md", // 1342/1419 merge-time counts, ant 1454 = current
  "docs/RETROSPECTIVE-WAVE28-29.md", // 1454/1507/1600 merge-time counts (Wave 29 ant, ab historical)
  "docs/RETROSPECTIVE-WAVE30-31.md", // 1600/1680 merge-time counts (Wave 31 ant, ab historical)
]);

// Historical "Waves 1–N" range daave: file -> us samay ke sahi N.
// Current daava sirf Waves 1–32 ho sakta hai (Task 200 mein yahi fisla tha).
const HISTORICAL_WAVE_RANGES = {
  "docs/LEDGER.md": null, // wave progression, coordinator-owned
  "CHANGELOG.md": new Set([3, 8]), // 0.1.0 draft Waves 1–3, Wave 1–8 retrospective entry
  "README.md": new Set([4]), // "What works today (Wave 1-4 tasks 1-60)" section scope
  "docs/RETROSPECTIVE-WAVE1-8.md": new Set([8]),
  "docs/RETROSPECTIVE-WAVE9-14.md": new Set([14]),
  "docs/RETROSPECTIVE-WAVE16-18.md": new Set([18]),
  "docs/RETROSPECTIVE-WAVE19-21.md": new Set([21]),
  "docs/RETROSPECTIVE-WAVE22-24.md": new Set([24]),
  "docs/RETROSPECTIVE-WAVE25-27.md": new Set([24, 27]), // pichla retrospective 1–24, ye 1–27 (Wave 27 ant)
  "docs/RETROSPECTIVE-WAVE28-29.md": new Set([27, 29]), // pichla retrospective 1–27, ye 1–29 (Wave 29 ant)
  "docs/RETROSPECTIVE-WAVE30-31.md": new Set([29, 31]), // pichla retrospective 1–29, ye 1–31 (Wave 31 ant)
};
// 4-digit "N tests/pass" = full-suite scale daava; 3-digit subset counts
// (107/227 tests pass) isse bahar hain. Historical snapshot allowlist:
const HISTORICAL_FULL_SUITE_COUNTS = {
  // Wave 26 audit ke beech ka snapshot: "usi samay chalaya jab doosre
  // kaam aadhe the: 1281 pass / 16 fail" — current daava nahi.
  "docs/SECURITY-AUDIT-WAVE26.md": new Set([1281]),
  "docs/TOUCH-AUDIT-WAVE28.md": new Set([1507]), // Wave 28 ant ka suite snapshot
  "docs/EDITOR-MEMORY-LEAK-AUDIT.md": new Set([1721]), // Wave 32 audit ke samay ka suite snapshot (parallel kaam chal raha tha)
};

const docFiles = [
  ...readdirSync(join(root, "docs"))
    .filter((f) => f.endsWith(".md"))
    .map((f) => `docs/${f}`),
  "README.md",
  "CHANGELOG.md",
];

test("BOARD/README current numbers pin: 222/100,000, users 0, ₹0", () => {
  for (const rel of ["docs/BOARD.md", "README.md"]) {
    const text = read(rel);
    assert.ok(
      text.includes(`${CURRENT_LEDGER}/100,000`),
      `${rel} mein current ledger ${CURRENT_LEDGER}/100,000 nahi hai`,
    );
    assert.match(text, /\| Users \| 0 \|/, `${rel} users 0 pin toota`);
    assert.match(text, /\| Revenue \| ₹0 \|/, `${rel} revenue ₹0 pin toota`);
    assert.match(text, /\| Cost \| ₹0 \|/, `${rel} cost ₹0 pin toota`);
  }
});

test("current tests pin 1734 hai (docs mein chhapa nahi, daava bhi alag nahi)", () => {
  assert.equal(CURRENT_TESTS, 1734);
  // "N/N tests|pass" ya "tests N/N" form ka current daava sirf 1734 ho sakta hai.
  const claim = /\b(\d{3,4})\/(\d{3,4})\s+(?:tests?\s+)?pass\b|\btests?\s+(\d{3,4})\/(\d{3,4})\b/gi;
  for (const rel of docFiles) {
    if (HISTORICAL_TEST_COUNTS.has(rel)) continue;
    for (const m of read(rel).matchAll(claim)) {
      const n = Number(m[1] ?? m[3]);
      assert.equal(
        n,
        CURRENT_TESTS,
        `${rel} mein stale test-count daava: ${m[0]} (current ${CURRENT_TESTS})`,
      );
    }
  }
  // 4-digit "N tests" / "N pass" form bhi full-suite daava hai (Task 200).
  const fullSuite = /\b(\d{4})\s+(?:tests?\s+)?(?:pass|tests?)\b/gi;
  for (const rel of docFiles) {
    if (HISTORICAL_TEST_COUNTS.has(rel)) continue;
    for (const m of read(rel).matchAll(fullSuite)) {
      const n = Number(m[1]);
      if (n === CURRENT_TESTS) continue;
      assert.ok(
        HISTORICAL_FULL_SUITE_COUNTS[rel]?.has(n),
        `${rel} mein stale full-suite daava: ${m[0]} (current ${CURRENT_TESTS}; ` +
          `historical snapshot hai to allowlist mein wajah ke saath daalo)`,
      );
    }
  }
});

test("fix ki gayi files mein current ledger hai, purana stale number nahi", () => {
  for (const rel of FIXED_FILES) {
    const text = read(rel);
    assert.ok(
      text.includes(`${CURRENT_LEDGER}/100,000`),
      `${rel} mein ${CURRENT_LEDGER}/100,000 nahi mila`,
    );
    for (const stale of STALE_LEDGER) {
      assert.ok(
        !text.includes(`${stale}/100,000`),
        `${rel} mein purana stale ${stale}/100,000 ab bhi hai`,
      );
    }
  }
});

test("saare docs sweep: N/100,000 aur Waves 1–N ya current hai ya historical allowlist", () => {
  for (const rel of docFiles) {
    const allowed = HISTORICAL_LEDGER[rel];
    for (const m of read(rel).matchAll(/\b(\d+)\s*\/\s*100,000\b/g)) {
      const n = Number(m[1]);
      if (n === CURRENT_LEDGER) continue;
      assert.ok(
        allowed === null || allowed?.has(n),
        `${rel} mein stale current number ${n}/100,000 ` +
          `(current ${CURRENT_LEDGER}; historical hai to allowlist mein wajah ke saath daalo)`,
      );
    }
    // "Waves 1–N" current range daava (Task 200: RELEASE-CHECKLIST 1–25 fisla tha).
    const allowedWaves = HISTORICAL_WAVE_RANGES[rel];
    for (const m of read(rel).matchAll(/\bWaves?\s+1\s*[-–—]\s*(\d+)\b/g)) {
      const n = Number(m[1]);
      if (n === CURRENT_WAVE) continue;
      assert.ok(
        allowedWaves === null || allowedWaves?.has(n),
        `${rel} mein stale wave-range daava: ${m[0]} ` +
          `(current Waves 1–${CURRENT_WAVE}; historical hai to allowlist mein wajah ke saath daalo)`,
      );
    }
  }
});

test("root html board lines bhi current hain (Task 220: pilot-pack 117 fisla tha)", () => {
  const htmlFiles = readdirSync(root).filter((f) => f.endsWith(".html"));
  assert.ok(htmlFiles.length >= 10, `html files mile: ${htmlFiles.length}`);
  for (const rel of htmlFiles) {
    for (const m of read(rel).matchAll(/\b(\d+)\s*\/\s*100,000\b/g)) {
      assert.equal(
        Number(m[1]),
        CURRENT_LEDGER,
        `${rel} mein stale ledger daava: ${m[0]} (current ${CURRENT_LEDGER})`,
      );
    }
  }
});

// Task 220 size pins: shell/export ke current measured daave. Size
// badle to coordinator yahan aur docs dono mein naya naap likhe —
// purana number current bolkar chhapa na rahe.
const SIZE_PINS = {
  "docs/PERF-GATE.md": {
    must: ["608.8 KiB", "858.8 KiB", "89.2 KiB", "91.3 KiB"],
    stale: ["638.1 KiB", "899.9 KiB", "~854 KiB"],
  },
  "README.md": {
    must: ["608.8 KiB", "858.8 KiB", "89.2 KiB"],
    stale: ["288.9 KiB", "~103 KiB"],
  },
  "docs/LOAD-TIME-BUDGET.md": {
    must: ["585,275 B (571.6 KiB)", "38 requests"],
    stale: ["608,567 B", "594.3 KiB", "37 requests"],
  },
  "docs/OFFLINE-INSTALL-HINDI.md": {
    must: ["लगभग 89 KiB"],
    stale: ["लगभग 104 KiB"],
  },
  "docs/RELEASE-CHECKLIST.md": {
    must: ["headroom ~69 KiB"],
    stale: ["headroom patla"],
  },
};
test("shell/export size daave current pins par hain (Task 220)", () => {
  for (const [rel, pin] of Object.entries(SIZE_PINS)) {
    const text = read(rel);
    for (const s of pin.must) {
      assert.ok(text.includes(s), `${rel} mein current size pin "${s}" nahi hai`);
    }
    for (const s of pin.stale) {
      assert.ok(!text.includes(s), `${rel} mein stale size daava "${s}" ab bhi hai`);
    }
  }
});
