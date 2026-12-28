// Wave 3 Task 43: first-run Hindi tour — steps target real index.html
// ids, trilingual copy, state machine, seen-flag persistence via
// injected storage, reduced-motion flag, escaped HTML + aria labels.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ONBOARDING_STEPS,
  ONBOARDING_SEEN_KEY,
  createOnboarding,
  renderOnboardingHTML,
  escapeHtml,
  prefersReducedMotion,
} from "../src/onboarding.js";

const DEVANAGARI = /[\u0900-\u097F]/;
const memoryStorage = () => {
  const map = new Map();
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
};

test("steps: trilingual title/body, unique ids, targets exist in index.html", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const idsInPage = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  assert.ok(ONBOARDING_STEPS.length >= 5, "a real tour, not a stub");
  assert.equal(new Set(ONBOARDING_STEPS.map((s) => s.id)).size, ONBOARDING_STEPS.length);
  for (const step of ONBOARDING_STEPS) {
    assert.match(step.target, /^#[a-z][a-z0-9-]*$/, `${step.id} target is an id selector`);
    assert.ok(idsInPage.has(step.target.slice(1)),
      `${step.id} target ${step.target} exists in index.html`);
    for (const lang of ["hi", "en", "hinglish"]) {
      assert.ok(step.title[lang]?.trim(), `${step.id} title.${lang}`);
      assert.ok(step.body[lang]?.trim(), `${step.id} body.${lang}`);
    }
    assert.match(step.title.hi, DEVANAGARI, `${step.id} Hindi title`);
    assert.match(step.body.hi, DEVANAGARI, `${step.id} Hindi body`);
  }
  // Pilot flow coverage: templates, play/edit, canvas, check, share.
  const targets = ONBOARDING_STEPS.map((s) => s.target);
  for (const needed of ["#template-list", "#mode", "#game", "#validate", "#share"]) {
    assert.ok(targets.includes(needed), `tour covers ${needed}`);
  }
});

test("state machine: start/next/back clamp, last next finishes + persists seen", () => {
  const storage = memoryStorage();
  const tour = createOnboarding({ storage });
  assert.equal(tour.status, "idle");
  assert.equal(tour.current(), null);
  assert.equal(tour.shouldShow(), true);
  assert.equal(tour.hasSeen(), false);

  assert.equal(tour.start(), true);
  assert.equal(tour.status, "active");
  let view = tour.current();
  assert.equal(view.index, 0);
  assert.equal(view.isFirst, true);
  assert.equal(view.isLast, false);
  assert.match(view.title, DEVANAGARI, "Hindi-first default");
  assert.equal(view.progressText, `कदम 1 / ${tour.total}`);

  // back() clamps at the first step.
  view = tour.back();
  assert.equal(view.index, 0);

  view = tour.next();
  assert.equal(view.index, 1);
  view = tour.back();
  assert.equal(view.index, 0);

  // Walk to the end; next() on the last step finishes.
  for (let i = 0; i < tour.total - 1; i++) view = tour.next();
  assert.equal(view.isLast, true);
  assert.equal(tour.next(), null);
  assert.equal(tour.status, "done");
  assert.equal(tour.current(), null);
  assert.equal(storage.map.get(ONBOARDING_SEEN_KEY), "finished");

  // A fresh tour over the same storage does not auto-show, but can replay.
  const again = createOnboarding({ storage });
  assert.equal(again.hasSeen(), true);
  assert.equal(again.seenOutcome(), "finished");
  assert.equal(again.shouldShow(), false);
  assert.equal(again.start(), false, "seen tour does not restart unforced");
  assert.equal(again.status, "idle");
  assert.equal(again.start({ force: true }), true, "forced replay works");
  assert.equal(again.current().index, 0);
});

test("skip persists seen; reset clears it; Map-shaped adapter works", () => {
  const map = new Map();
  const tour = createOnboarding({ storage: map }); // get/set/delete shape
  tour.start();
  tour.next();
  assert.equal(tour.skip(), "skipped");
  assert.equal(map.get(ONBOARDING_SEEN_KEY), "skipped");
  assert.equal(createOnboarding({ storage: map }).shouldShow(), false);

  tour.reset();
  assert.equal(tour.status, "idle");
  assert.equal(map.has(ONBOARDING_SEEN_KEY), false);
  assert.equal(tour.shouldShow(), true);
});

test("no storage / throwing storage: in-memory seen, never crashes", () => {
  const bare = createOnboarding();
  bare.start();
  bare.finish();
  assert.equal(bare.hasSeen(), true, "memory fallback remembers within instance");

  const hostile = {
    getItem() { throw new Error("privacy mode"); },
    setItem() { throw new Error("quota"); },
    removeItem() { throw new Error("nope"); },
  };
  const tour = createOnboarding({ storage: hostile });
  assert.equal(tour.shouldShow(), true);
  tour.start();
  assert.equal(tour.skip(), "skipped");
  assert.equal(tour.hasSeen(), true);
  tour.reset(); // must not throw
  assert.equal(tour.shouldShow(), true);
});

test("languages: en/hinglish copy + labels, unknown lang falls back to Hindi", () => {
  const en = createOnboarding({ lang: "en" });
  en.start();
  assert.match(en.current().title, /Welcome/);
  assert.equal(en.current().aria.next, "Next");
  assert.equal(en.current().progressText, `Step 1 of ${en.total}`);

  const hinglish = createOnboarding({ lang: "hinglish" });
  hinglish.start();
  assert.match(hinglish.current().title, /swagat/i);
  assert.equal(hinglish.current().aria.skip, "Chhodo, seedha banao");

  const fallback = createOnboarding({ lang: "fr" });
  assert.equal(fallback.lang, "hi");
  fallback.start();
  assert.match(fallback.current().title, DEVANAGARI);
});

test("renderHTML: dialog aria, data-target/actions, progress, last-step finish", () => {
  const tour = createOnboarding({ storage: memoryStorage() });
  assert.equal(tour.renderHTML(), "", "inactive tour renders nothing");
  tour.start();
  const first = tour.renderHTML();
  assert.match(first, /role="dialog"/);
  assert.match(first, /aria-label="[^"]*गाइड[^"]*"/, "Hindi dialog aria-label");
  assert.match(first, new RegExp(`data-target="${ONBOARDING_STEPS[0].target}"`));
  assert.match(first, /data-action="next"/);
  assert.match(first, /data-action="skip"/);
  assert.match(first, /data-action="back"[^>]*disabled/, "back disabled on first step");
  assert.match(first, /aria-live="polite"/, "progress announced");

  for (let i = 0; i < tour.total - 1; i++) tour.next();
  const last = tour.renderHTML();
  assert.match(last, /data-action="finish"/, "last step offers finish, not next");
  assert.doesNotMatch(last, /data-action="next"/);
  assert.match(last, /हो गया, अब बनाओ!/, "Hindi finish label");
});

test("reduced motion: flag flows to view + HTML; detector is injectable", () => {
  const calm = createOnboarding({ reducedMotion: true });
  calm.start();
  assert.equal(calm.current().reducedMotion, true);
  assert.match(calm.renderHTML(), /data-reduced-motion="true"/);
  assert.match(calm.renderHTML(), /onboarding--reduced-motion/);

  const normal = createOnboarding();
  normal.start();
  assert.equal(normal.current().reducedMotion, false);
  assert.match(normal.renderHTML(), /data-reduced-motion="false"/);

  assert.equal(prefersReducedMotion(() => ({ matches: true })), true);
  assert.equal(prefersReducedMotion(() => ({ matches: false })), false);
  assert.equal(prefersReducedMotion(undefined), false);
  assert.equal(prefersReducedMotion(() => { throw new Error("x"); }), false);
  let query = null;
  prefersReducedMotion((q) => { query = q; return { matches: true }; });
  assert.equal(query, "(prefers-reduced-motion: reduce)");
});

test("escaping: hostile step copy cannot inject markup", () => {
  assert.equal(escapeHtml(`<a href="x">&'</a>`),
    "&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;");
  const tour = createOnboarding({
    steps: [{
      id: "evil",
      target: "#game",
      title: { hi: `<script>alert(1)</script>`, en: "x", hinglish: "x" },
      body: { hi: `"><img src=x onerror=alert(1)>`, en: "x", hinglish: "x" },
    }],
  });
  tour.start();
  const html = tour.renderHTML();
  assert.doesNotMatch(html, /<script>/);
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;script&gt;/);
  assert.equal(renderOnboardingHTML(null), "");
  assert.throws(() => createOnboarding({ steps: [] }), TypeError);
});
