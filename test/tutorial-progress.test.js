// Task 132: tutorial completion tracking — local only.
// Which tutorial levels are finished is saved in an injected storage
// adapter (localStorage in the browser; fakes here, same pattern as
// feedback/onboarding tests), shown as a ✓ Hindi label on the tutorial
// card, and clearable via reset. No server/account/analytics.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  TUTORIAL_PROGRESS_KEY,
  TUTORIAL_PROGRESS_VERSION,
  TUTORIAL_PROGRESS_LABELS,
  tutorialProgressLabels,
  createTutorialProgress,
} from "../src/tutorial-progress.js";
import { tutorialLevels, TUTORIAL_LEVEL_IDS } from "../src/tutorial-levels.js";

const DEVANAGARI = /[\u0900-\u097F]/;
const [L1, L2, L3] = TUTORIAL_LEVEL_IDS;

// Same fake as feedback.test.js fakeWebStorage().
function fakeWebStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    _map: map,
  };
}

test("ids: tracker defaults to the 3 tutorial levels in play order", () => {
  assert.deepEqual([...TUTORIAL_LEVEL_IDS], tutorialLevels().map((l) => l.id));
  const p = createTutorialProgress({ storage: fakeWebStorage() });
  assert.equal(p.total, 3);
  assert.deepEqual(p.completedIds(), []);
  assert.deepEqual(p.summary(), { done: 0, total: 3, allDone: false, completed: [] });
  assert.equal(p.isComplete(L1), false);
  assert.equal(p.persisted, true);
});

test("markComplete saves locally and survives a reload (new tracker)", () => {
  const storage = fakeWebStorage();
  const p = createTutorialProgress({ storage });
  const r = p.markComplete(L2);
  assert.equal(r.ok, true);
  assert.equal(r.newlyCompleted, true);
  assert.deepEqual(r.completed, [L2]);
  assert.equal(r.persisted, true);
  // One small versioned JSON record under one key — nothing else stored.
  assert.deepEqual([...storage._map.keys()], [TUTORIAL_PROGRESS_KEY]);
  assert.deepEqual(JSON.parse(storage._map.get(TUTORIAL_PROGRESS_KEY)), {
    version: TUTORIAL_PROGRESS_VERSION,
    completed: [L2],
  });
  // Reload: a fresh tracker over the same storage sees the ✓.
  const reloaded = createTutorialProgress({ storage });
  assert.equal(reloaded.isComplete(L2), true);
  assert.equal(reloaded.isComplete(L1), false);
  assert.deepEqual(reloaded.summary(), { done: 1, total: 3, allDone: false, completed: [L2] });
});

test("completed ids always come back in play order, not finish order", () => {
  const storage = fakeWebStorage();
  const p = createTutorialProgress({ storage });
  p.markComplete(L3);
  p.markComplete(L1);
  assert.deepEqual(p.completedIds(), [L1, L3]);
  assert.deepEqual(
    JSON.parse(storage._map.get(TUTORIAL_PROGRESS_KEY)).completed, [L1, L3]);
  const r = p.markComplete(L2);
  assert.equal(r.newlyCompleted, true);
  assert.deepEqual(p.summary(), { done: 3, total: 3, allDone: true, completed: [L1, L2, L3] });
});

test("re-marking is a no-op; unknown ids never fake a completion", () => {
  const storage = fakeWebStorage();
  const p = createTutorialProgress({ storage });
  p.markComplete(L1);
  const before = storage._map.get(TUTORIAL_PROGRESS_KEY);
  const again = p.markComplete(L1);
  assert.equal(again.ok, true);
  assert.equal(again.newlyCompleted, false);
  assert.equal(storage._map.get(TUTORIAL_PROGRESS_KEY), before, "no needless rewrite");
  for (const bad of ["template-monsoon-gali", "", null, undefined, 42]) {
    const r = p.markComplete(bad);
    assert.equal(r.ok, false, String(bad));
    assert.equal(r.reason, "unknown-level");
    assert.equal(r.newlyCompleted, false);
  }
  assert.deepEqual(p.completedIds(), [L1], "only the real tutorial counts");
  assert.equal(storage._map.get(TUTORIAL_PROGRESS_KEY), before, "nothing written for bad ids");
});

test("reset clears only the progress key; reload shows no ✓", () => {
  const storage = fakeWebStorage();
  storage.setItem("kheluma-lang", "hi"); // someone else's key: untouched
  const p = createTutorialProgress({ storage });
  p.markComplete(L1);
  p.markComplete(L3);
  const r = p.reset();
  assert.deepEqual(r, { ok: true, completed: [], persisted: true });
  assert.equal(storage._map.has(TUTORIAL_PROGRESS_KEY), false, "key removed");
  assert.equal(storage._map.get("kheluma-lang"), "hi", "other keys untouched");
  assert.deepEqual(createTutorialProgress({ storage }).completedIds(), []);
  // And it can be earned again after a reset.
  assert.equal(p.markComplete(L1).newlyCompleted, true);
});

test("corrupt/foreign records read as nothing completed, never crash", () => {
  const cases = [
    "not json {",
    JSON.stringify({ version: 999, completed: [L1] }),
    JSON.stringify({ version: TUTORIAL_PROGRESS_VERSION, completed: "yes" }),
    JSON.stringify([L1]),
    JSON.stringify(null),
    "",
  ];
  for (const raw of cases) {
    const storage = fakeWebStorage();
    storage.setItem(TUTORIAL_PROGRESS_KEY, raw);
    const p = createTutorialProgress({ storage });
    assert.deepEqual(p.completedIds(), [], `raw=${raw}`);
    assert.equal(p.markComplete(L1).newlyCompleted, true, "still usable after corrupt record");
  }
  // Unknown/duplicate ids inside a valid record are filtered/deduped.
  const storage = fakeWebStorage();
  storage.setItem(TUTORIAL_PROGRESS_KEY, JSON.stringify({
    version: TUTORIAL_PROGRESS_VERSION,
    completed: [L2, "tutorial-99-future", L2, 42, null],
  }));
  assert.deepEqual(createTutorialProgress({ storage }).completedIds(), [L2]);
});

test("no storage: session memory works, persisted honestly false", () => {
  const p = createTutorialProgress();
  assert.equal(p.persisted, false);
  const r = p.markComplete(L1);
  assert.equal(r.ok, true);
  assert.equal(r.newlyCompleted, true);
  assert.equal(r.persisted, false, "never pretends it will survive reload");
  assert.equal(p.isComplete(L1), true);
  assert.deepEqual(p.reset(), { ok: true, completed: [], persisted: false });
  assert.equal(p.isComplete(L1), false);
});

test("throwing storage (privacy mode/quota): memory fallback, no crash", () => {
  const throwing = {
    getItem: () => { throw new Error("denied"); },
    setItem: () => { throw new Error("quota"); },
    removeItem: () => { throw new Error("denied"); },
  };
  const p = createTutorialProgress({ storage: throwing });
  assert.deepEqual(p.completedIds(), []);
  const r = p.markComplete(L1);
  assert.equal(r.newlyCompleted, true);
  assert.equal(r.persisted, false);
  assert.equal(p.isComplete(L1), true, "✓ still shows this session");
  assert.equal(p.reset().persisted, false);
  assert.deepEqual(p.completedIds(), []);
});

test("reset falls back to an empty record when removeItem throws", () => {
  const storage = fakeWebStorage();
  storage.removeItem = () => { throw new Error("denied"); };
  const p = createTutorialProgress({ storage });
  p.markComplete(L1);
  const r = p.reset();
  assert.equal(r.persisted, true);
  assert.deepEqual(JSON.parse(storage._map.get(TUTORIAL_PROGRESS_KEY)), {
    version: TUTORIAL_PROGRESS_VERSION,
    completed: [],
  });
  assert.deepEqual(createTutorialProgress({ storage }).completedIds(), []);
});

test("a Map works as the adapter too (repo pattern)", () => {
  const map = new Map();
  const p = createTutorialProgress({ storage: map });
  p.markComplete(L3);
  assert.equal(createTutorialProgress({ storage: map }).isComplete(L3), true);
  p.reset();
  assert.equal(map.has(TUTORIAL_PROGRESS_KEY), false);
});

test("two tabs do not clobber each other's ✓", () => {
  const storage = fakeWebStorage();
  const tabA = createTutorialProgress({ storage });
  const tabB = createTutorialProgress({ storage }); // loaded before A finishes
  tabA.markComplete(L1);
  const r = tabB.markComplete(L2);
  assert.equal(r.newlyCompleted, true);
  assert.deepEqual(r.completed, [L1, L2], "B merged A's saved completion");
  assert.deepEqual(createTutorialProgress({ storage }).completedIds(), [L1, L2]);
  // Same level finished in the other tab still counts as new here,
  // so this tab's card re-renders its ✓.
  const tabC = createTutorialProgress({ storage: fakeWebStorage() });
  assert.equal(tabC.markComplete(L1).newlyCompleted, true);
});

test("labels: ✓ Hindi first, en/hinglish alongside, fallback to Hindi", () => {
  assert.equal(TUTORIAL_PROGRESS_LABELS.hi.done, "✓ पूरा हुआ");
  assert.match(TUTORIAL_PROGRESS_LABELS.hi.done, DEVANAGARI);
  assert.match(TUTORIAL_PROGRESS_LABELS.hi.progress(2, 3), /2\/3/);
  assert.match(TUTORIAL_PROGRESS_LABELS.hi.progress(2, 3), DEVANAGARI);
  assert.match(TUTORIAL_PROGRESS_LABELS.hi.reset, /✓/);
  assert.match(TUTORIAL_PROGRESS_LABELS.hi.resetConfirm, DEVANAGARI);
  for (const lang of ["en", "hinglish"]) {
    const labels = tutorialProgressLabels(lang);
    assert.match(labels.done, /^✓ /);
    assert.match(labels.progress(1, 3), /1\/3/);
    assert.ok(labels.reset.trim() && labels.resetConfirm.trim());
  }
  assert.equal(tutorialProgressLabels("xx"), TUTORIAL_PROGRESS_LABELS.hi);
  assert.equal(tutorialProgressLabels(undefined), TUTORIAL_PROGRESS_LABELS.hi);
});

test("module is local-only: no network, no global store reach", () => {
  const src = readFileSync(new URL("../src/tutorial-progress.js", import.meta.url), "utf8");
  assert.doesNotMatch(src, /\b(fetch|XMLHttpRequest|sendBeacon|WebSocket)\s*\(/);
  assert.doesNotMatch(src, /https?:\/\//);
  assert.doesNotMatch(src, /\b(localStorage|sessionStorage|indexedDB|document|window|navigator)\s*[.(]/);
});

test("app wiring: win marks ✓, card shows it, reset asks first", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  assert.match(app, /createTutorialProgress\(\{ storage: tutorialStorage \}\)/);
  assert.match(app, /doc\.defaultView\?\.localStorage/, "browser localStorage is the store");
  // Tutorial card is the only thing that arms completion tracking.
  assert.match(app, /activeTutorialId = lvl\.id;/);
  assert.ok((app.match(/adoptGame\(/g) ?? []).length >= 5, // Wave 25: adoptGame activeTutorialId=null karta hai
    "loading another game clears the armed tutorial");
  // The ✓ is recorded on an actual win, once per play session.
  assert.match(app, /session\.sim\.won && activeTutorialId && !tutorialWinRecorded/);
  assert.match(app, /tutorialProgress\.markComplete\(activeTutorialId\)/);
  // Card UI: done class/data + ✓ label, progress line, reset button.
  assert.match(app, /tutorial-card--done/);
  assert.match(app, /card\.dataset\.completed = String\(done\)/);
  assert.match(app, /class="tutorial-done">\$\{escapeHTML\(tutLabels\.done\)\}/);
  assert.match(app, /tutLabels\.progress\(tutSummary\.done, tutSummary\.total\)/);
  assert.match(app, /resetBtn\.dataset\.action = 'tutorial-reset'/);
  assert.match(app, /confirm\(tutLabels\.resetConfirm\)/);
  assert.match(app, /tutorialProgress\.reset\(\)/);
  // Offline shell precaches the new module.
  const sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
  assert.ok(sw.includes("'./src/tutorial-progress.js'"), "sw precache covers tutorial-progress");
});
