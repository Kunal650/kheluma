// Wave 6 Tasks 73+74: tour target highlight (audit F2) + first-visit
// 3-tap path (audit F7). Fake DOM only — no browser, no markup parsing.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ONBOARDING_STEPS,
  TOUR_HIGHLIGHT_CLASS,
  highlightTourTarget,
  clearTourHighlight,
  createOnboarding,
} from "../src/onboarding.js";
import {
  FIRST_VISIT_ACTIONS,
  firstVisitSteps,
  renderFirstVisit,
} from "../src/landing.js";

// --- minimal fake DOM -------------------------------------------------------

class FakeClassList {
  constructor(el) {
    this.el = el;
    this.set = new Set();
  }
  add(name) { this.set.add(name); this.sync(); }
  remove(name) { this.set.delete(name); this.sync(); }
  contains(name) { return this.set.has(name); }
  sync() { this.el._className = [...this.set].join(" "); }
}

class FakeElement {
  constructor(tag, ownerDocument = null) {
    this.tagName = tag.toUpperCase();
    this.ownerDocument = ownerDocument;
    this.children = [];
    this.attributes = new Map();
    this.dataset = {};
    this.classList = new FakeClassList(this);
    this._className = "";
    this._text = "";
    this.id = "";
    this.type = "";
    this.scrollCalls = [];
  }
  get className() { return this._className; }
  set className(value) {
    this._className = String(value ?? "");
    this.classList.set = new Set(this._className.split(/\s+/).filter(Boolean));
  }
  get firstChild() { return this.children[0] ?? null; }
  get textContent() {
    return this._text + this.children.map((c) => c.textContent).join("");
  }
  set textContent(value) {
    this._text = String(value ?? "");
    this.children = [];
  }
  setAttribute(name, value) {
    this.attributes.set(name, String(value));
    if (name === "id") this.id = String(value);
  }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  appendChild(child) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  removeChild(child) {
    const i = this.children.indexOf(child);
    if (i >= 0) this.children.splice(i, 1);
    return child;
  }
  replaceChildren(...nodes) {
    this.children = [];
    this._text = "";
    for (const node of nodes) this.appendChild(node);
  }
  scrollIntoView(options) { this.scrollCalls.push(options); }
}

class FakeDocument {
  constructor({ reducedMotion = false } = {}) {
    this.elements = [];
    this.defaultView = {
      matchMedia: (query) => ({
        media: query,
        matches: reducedMotion && query.includes("prefers-reduced-motion"),
      }),
    };
  }
  createElement(tag) {
    const el = new FakeElement(tag, this);
    return el;
  }
  add(id, tag = "div") {
    const el = this.createElement(tag);
    el.id = id;
    el.setAttribute("id", id);
    this.elements.push(el);
    return el;
  }
  getElementById(id) {
    return this.elements.find((el) => el.id === id) ?? null;
  }
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] ?? null;
  }
  querySelectorAll(selector) {
    if (selector.startsWith("#")) {
      const el = this.getElementById(selector.slice(1));
      return el ? [el] : [];
    }
    if (selector.startsWith(".")) {
      const name = selector.slice(1);
      const walk = (el, out) => {
        if (el.classList.contains(name)) out.push(el);
        for (const child of el.children) walk(child, out);
        return out;
      };
      return this.elements.flatMap((el) => walk(el, []));
    }
    return this.elements.filter((el) => el.tagName === selector.toUpperCase());
  }
}

const tourDoc = (opts) => {
  const doc = new FakeDocument(opts);
  const els = {};
  for (const step of ONBOARDING_STEPS) {
    els[step.id] = doc.add(step.target.slice(1));
  }
  return { doc, els };
};

// --- Task 73: highlight -----------------------------------------------------

test("73 highlight: adds class to step target, scrolls to centre, returns true", () => {
  const { doc, els } = tourDoc();
  const step = ONBOARDING_STEPS.find((s) => s.id === "templates");
  assert.equal(step.target, "#template-list");
  assert.equal(highlightTourTarget(doc, step), true);
  assert.equal(els.templates.classList.contains(TOUR_HIGHLIGHT_CLASS), true);
  assert.deepEqual(els.templates.scrollCalls, [{ block: "center", behavior: "smooth" }]);
  // Only the target is highlighted.
  for (const [id, el] of Object.entries(els)) {
    if (id !== "templates") assert.equal(el.classList.contains(TOUR_HIGHLIGHT_CLASS), false, id);
  }
});

test("73 highlight: moving to next step removes the old highlight", () => {
  const { doc, els } = tourDoc();
  highlightTourTarget(doc, ONBOARDING_STEPS[1]);
  assert.equal(highlightTourTarget(doc, ONBOARDING_STEPS[2]), true);
  assert.equal(els.templates.classList.contains(TOUR_HIGHLIGHT_CLASS), false);
  assert.equal(els["play-edit"].classList.contains(TOUR_HIGHLIGHT_CLASS), true);
  assert.equal(doc.querySelectorAll(`.${TOUR_HIGHLIGHT_CLASS}`).length, 1);
});

test("73 highlight: accepts tour.current() view, selector string and bare id", () => {
  const { doc, els } = tourDoc();
  const tour = createOnboarding();
  tour.start();
  tour.next(); // templates step
  assert.equal(highlightTourTarget(doc, tour.current()), true);
  assert.equal(els.templates.classList.contains(TOUR_HIGHLIGHT_CLASS), true);

  assert.equal(highlightTourTarget(doc, "#mode"), true);
  assert.equal(els["play-edit"].classList.contains(TOUR_HIGHLIGHT_CLASS), true);
  assert.equal(els.templates.classList.contains(TOUR_HIGHLIGHT_CLASS), false);

  assert.equal(highlightTourTarget(doc, "game"), true);
  assert.equal(els.canvas.classList.contains(TOUR_HIGHLIGHT_CLASS), true);
});

test("73 highlight: reduced motion scrolls instantly, explicit option wins", () => {
  const calm = tourDoc({ reducedMotion: true });
  highlightTourTarget(calm.doc, ONBOARDING_STEPS[0]);
  assert.deepEqual(calm.els.welcome.scrollCalls, [{ block: "center", behavior: "auto" }]);

  const normal = tourDoc();
  highlightTourTarget(normal.doc, ONBOARDING_STEPS[0], { reducedMotion: true });
  assert.deepEqual(normal.els.welcome.scrollCalls, [{ block: "center", behavior: "auto" }]);

  const forced = tourDoc({ reducedMotion: true });
  highlightTourTarget(forced.doc, ONBOARDING_STEPS[0], { reducedMotion: false });
  assert.deepEqual(forced.els.welcome.scrollCalls, [{ block: "center", behavior: "smooth" }]);

  // scroll:false highlights without scrolling.
  const still = tourDoc();
  assert.equal(highlightTourTarget(still.doc, ONBOARDING_STEPS[0], { scroll: false }), true);
  assert.deepEqual(still.els.welcome.scrollCalls, []);
  assert.equal(still.els.welcome.classList.contains(TOUR_HIGHLIGHT_CLASS), true);
});

test("73 clear: removes every highlight and reports the count", () => {
  const { doc, els } = tourDoc();
  els.welcome.classList.add(TOUR_HIGHLIGHT_CLASS);
  els.share.classList.add(TOUR_HIGHLIGHT_CLASS);
  assert.equal(clearTourHighlight(doc), 2);
  assert.equal(doc.querySelectorAll(`.${TOUR_HIGHLIGHT_CLASS}`).length, 0);
  assert.equal(clearTourHighlight(doc), 0, "second clear is a no-op");
});

test("73 missing target/doc/step: false, old highlight cleared, never throws", () => {
  const { doc, els } = tourDoc();
  highlightTourTarget(doc, ONBOARDING_STEPS[0]);
  assert.equal(els.welcome.classList.contains(TOUR_HIGHLIGHT_CLASS), true);

  assert.equal(highlightTourTarget(doc, { target: "#no-such-id" }), false);
  assert.equal(els.welcome.classList.contains(TOUR_HIGHLIGHT_CLASS), false,
    "stale highlight cleared even when the new target is missing");

  for (const bad of [null, undefined, {}, { target: "" }, { id: "templates" }, 42]) {
    assert.equal(highlightTourTarget(doc, bad), false, JSON.stringify(bad));
  }
  for (const badDoc of [null, undefined, 42, "doc"]) {
    assert.equal(highlightTourTarget(badDoc, ONBOARDING_STEPS[0]), false);
    assert.equal(clearTourHighlight(badDoc), 0);
  }
  // A document with no query methods at all.
  assert.equal(highlightTourTarget({}, ONBOARDING_STEPS[0]), false);
  assert.equal(clearTourHighlight({}), 0);
  // Throwing query methods are swallowed.
  const hostile = {
    querySelectorAll() { throw new Error("boom"); },
    querySelector() { throw new Error("boom"); },
    getElementById() { throw new Error("boom"); },
  };
  assert.equal(highlightTourTarget(hostile, ONBOARDING_STEPS[0]), false);
  assert.equal(clearTourHighlight(hostile), 0);
});

test("73 highlight: element without / with throwing scrollIntoView still highlights", () => {
  const doc = new FakeDocument();
  const noScroll = doc.add("mode", "button");
  delete noScroll.scrollIntoView;
  noScroll.scrollIntoView = undefined;
  assert.equal(highlightTourTarget(doc, "#mode"), true);
  assert.equal(noScroll.classList.contains(TOUR_HIGHLIGHT_CLASS), true);

  const throwing = doc.add("share", "button");
  throwing.scrollIntoView = () => { throw new Error("old engine"); };
  assert.equal(highlightTourTarget(doc, "#share"), true);
  assert.equal(throwing.classList.contains(TOUR_HIGHLIGHT_CLASS), true);
  assert.equal(noScroll.classList.contains(TOUR_HIGHLIGHT_CLASS), false);
});

// --- Task 74: first-visit 3-tap path ----------------------------------------

test("74 steps: exactly 3 taps, Hindi-first exact copy, actions in order", () => {
  const hi = firstVisitSteps("hi");
  assert.equal(hi.length, 3);
  assert.deepEqual(hi.map((s) => s.action), ["template", "play", "remix"]);
  assert.deepEqual(hi.map((s) => s.step), [1, 2, 3]);
  assert.deepEqual(hi.map((s) => s.label), [
    "तैयार गेम चुनो",
    "▶ खेलो",
    "♻️ रीमिक्स करके अपना बनाओ",
  ]);
  assert.deepEqual([...FIRST_VISIT_ACTIONS], ["template", "play", "remix"]);
  // Default + unknown language fall back to Hindi.
  assert.deepEqual(firstVisitSteps(), hi);
  assert.deepEqual(firstVisitSteps("fr"), hi);
});

test("74 steps: en + hinglish carry the same 3 taps", () => {
  const en = firstVisitSteps("en");
  assert.deepEqual(en.map((s) => s.label), [
    "Pick a ready-made game",
    "▶ Play",
    "♻️ Remix it and make it yours",
  ]);
  const hinglish = firstVisitSteps("hinglish");
  assert.deepEqual(hinglish.map((s) => s.label), [
    "Taiyaar game chuno",
    "▶ Khelo",
    "♻️ Remix karke apna banao",
  ]);
  for (const steps of [en, hinglish]) {
    assert.deepEqual(steps.map((s) => s.action), ["template", "play", "remix"]);
    for (const step of steps) assert.equal(step.text, step.label);
  }
  // Fresh objects each call: mutating a result cannot poison the next.
  en[0].label = "mutated";
  assert.equal(firstVisitSteps("en")[0].label, "Pick a ready-made game");
});

test("74 render: ol > li > button[data-action], Hindi labels, returns the ol", () => {
  const doc = new FakeDocument();
  const host = doc.createElement("div");
  const ol = renderFirstVisit(host, "hi", doc);
  assert.ok(ol);
  assert.equal(ol.tagName, "OL");
  assert.equal(ol.className, "first-visit-steps");
  assert.equal(ol.getAttribute("lang"), "hi");
  assert.deepEqual(host.children, [ol]);
  assert.equal(ol.children.length, 3);
  const expected = [
    ["1", "template", "तैयार गेम चुनो"],
    ["2", "play", "▶ खेलो"],
    ["3", "remix", "♻️ रीमिक्स करके अपना बनाओ"],
  ];
  ol.children.forEach((li, i) => {
    assert.equal(li.tagName, "LI");
    assert.equal(li.getAttribute("data-step"), expected[i][0]);
    assert.equal(li.children.length, 1);
    const button = li.children[0];
    assert.equal(button.tagName, "BUTTON");
    assert.equal(button.type, "button");
    assert.equal(button.getAttribute("data-action"), expected[i][1]);
    assert.equal(button.dataset.action, expected[i][1]);
    assert.equal(button.textContent, expected[i][2]);
  });
});

test("74 render: re-render replaces (language change), ownerDocument fallback", () => {
  const doc = new FakeDocument();
  const host = doc.createElement("div");
  renderFirstVisit(host, "hi", doc);
  // No doc argument: el.ownerDocument is used.
  const ol = renderFirstVisit(host, "hinglish");
  assert.equal(host.children.length, 1, "replaced, not appended twice");
  assert.deepEqual(host.children, [ol]);
  assert.equal(ol.getAttribute("lang"), "hi-Latn");
  assert.equal(ol.getAttribute("data-lang"), "hinglish");
  assert.deepEqual(
    ol.children.map((li) => li.children[0].textContent),
    ["Taiyaar game chuno", "▶ Khelo", "♻️ Remix karke apna banao"],
  );
  const enOl = renderFirstVisit(host, "en", doc);
  assert.equal(host.children.length, 1);
  assert.equal(enOl.children[1].children[0].textContent, "▶ Play");
  assert.equal(enOl.children[1].children[0].getAttribute("data-action"), "play");
});

test("74 render: missing element/document is safe, never throws", () => {
  const doc = new FakeDocument();
  assert.equal(renderFirstVisit(null, "hi", doc), false);
  assert.equal(renderFirstVisit(undefined, "hi", doc), false);
  assert.equal(renderFirstVisit({}, "hi", doc), false);
  const orphan = new FakeElement("div", null); // no ownerDocument, no doc passed
  assert.equal(renderFirstVisit(orphan, "hi"), false);
  assert.equal(renderFirstVisit(orphan, "hi", {}), false);
  assert.equal(orphan.children.length, 0);
});
