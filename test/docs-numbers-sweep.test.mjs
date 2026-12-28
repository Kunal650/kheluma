// Wave 24, Task 185: docs purane numbers sweep guard.
//
// Current sach (coordinator board update par yahan bhi badlo):
//   ledger 187/100,000 PASS, tests 1342/1342, users 0, revenue ₹0, cost ₹0.
// BOARD.md/README.md mein ledger+users+revenue chhapa hai; tests count
// wahan chhapa NAHI hai (sweep mein verify hua), isliye 1342 ka pin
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

const CURRENT_LEDGER = 187;
const CURRENT_TESTS = 1342;

// Task 185 mein fix ki gayi files: purana stale number -> ab 187.
const FIXED_FILES = [
  "docs/CREATOR-GUIDE.md", // 117 -> 187
  "docs/FOLLOW-UP-TIMING-PLAN.md", // 117 -> 187
  "docs/GAMEDEV-PROMO-REPLY-PLAYBOOK.md", // 117 -> 187
  "docs/GODOT-SHOWCASE-DRAFT.md", // 117 -> 187
  "docs/PILOT-SCORECARD.md", // 117 -> 187
  "docs/TUTOR-CHECKLIST.md", // 117 -> 187
  "docs/PERF-GATE.md", // 132 -> 187
  "docs/PILOT-REPLY-PLAYBOOK.md", // 132 -> 187
  "docs/RESERVE-OUTREACH-PACK.md", // 132 -> 187
  "docs/RELEASE-CHECKLIST.md", // 100 (Waves 1-3) -> 187 (Waves 1-24)
];
const STALE_LEDGER = [90, 100, 117, 132];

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
]);

const docFiles = [
  ...readdirSync(join(root, "docs"))
    .filter((f) => f.endsWith(".md"))
    .map((f) => `docs/${f}`),
  "README.md",
  "CHANGELOG.md",
];

test("BOARD/README current numbers pin: 187/100,000, users 0, ₹0", () => {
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

test("current tests pin 1342 hai (docs mein chhapa nahi, daava bhi alag nahi)", () => {
  assert.equal(CURRENT_TESTS, 1342);
  // "N/N tests|pass" ya "tests N/N" form ka current daava sirf 1342 ho sakta hai.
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
});

test("fix ki gayi files mein 187 hai, purana stale number nahi", () => {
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

test("saare docs sweep: N/100,000 ya current 187 hai ya historical allowlist", () => {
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
  }
});
