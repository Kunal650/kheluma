// Kheluma Wave 8 Task 99 — touch controls hinglish labels.
// Wave 7 gap (F9 re-check): lang=hinglish still showed Devanagari Hindi
// touch labels because touch.js had no hinglish labels and app.js
// collapsed hinglish to 'hi' when re-rendering on language switch.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  TOUCH_BUTTONS,
  MIN_TARGET_PX,
  bindTouchButtons,
  touchControlsHTML,
} from "../src/touch.js";
import { STRINGS } from "../src/strings.js";

const DEVANAGARI = /[\u0900-\u097F]/;

test("every touch button has a Roman Hinglish label matching strings.js", () => {
  assert.deepEqual(
    TOUCH_BUTTONS.map((b) => [b.action, b.labelHinglish]),
    [
      ["left", "Baayaan"],
      ["right", "Daayaan"],
      ["jump", "Koodo"],
    ],
  );
  for (const b of TOUCH_BUTTONS) {
    assert.ok(b.labelHinglish.length > 0, `${b.action} labelHinglish present`);
    assert.ok(!DEVANAGARI.test(b.labelHinglish), `${b.action} labelHinglish is Roman`);
    // Same spelling as the canonical strings table — app/exporter agree.
    assert.equal(b.labelHinglish, STRINGS.hinglish[b.action], `${b.action} matches STRINGS.hinglish`);
    assert.equal(b.labelHi, STRINGS.hi[b.action], `${b.action} labelHi matches STRINGS.hi`);
  }
});

test("touchControlsHTML('hinglish') shows Roman labels + Roman aria, no Devanagari", () => {
  const html = touchControlsHTML("hinglish");
  assert.equal((html.match(/data-touch=/g) || []).length, 3);
  for (const label of ["Baayaan", "Daayaan", "Koodo"]) {
    assert.ok(html.includes(`>${label}</span>`), `visible label ${label}`);
    assert.ok(html.includes(`aria-label="${label}"`), `aria-label ${label}`);
  }
  assert.ok(html.includes('aria-label="Khel ke button"'), "group aria-label Roman");
  assert.ok(!DEVANAGARI.test(html), "no Devanagari anywhere in hinglish touch HTML");
  assert.ok(!html.includes("style="), "no inline styles — 48px+ sizing stays in CSS");
});

test("hi stays Devanagari with bilingual aria (unchanged)", () => {
  for (const html of [touchControlsHTML(), touchControlsHTML("hi")]) {
    for (const label of ["बायाँ", "दायाँ", "कूदो"]) {
      assert.ok(html.includes(`>${label}</span>`), `visible label ${label}`);
    }
    assert.ok(html.includes('aria-label="बायाँ / Left"'));
    assert.ok(html.includes('aria-label="दायाँ / Right"'));
    assert.ok(html.includes('aria-label="कूदो / Jump"'));
    assert.ok(html.includes('aria-label="खेल के बटन / Game controls"'));
    assert.ok(!html.includes("Baayaan"), "no Hinglish leaking into hi");
  }
});

test("en stays English with bilingual aria (unchanged)", () => {
  const html = touchControlsHTML("en");
  for (const label of ["Left", "Right", "Jump"]) {
    assert.ok(html.includes(`>${label}</span>`), `visible label ${label}`);
  }
  assert.ok(html.includes('aria-label="बायाँ / Left"'));
  assert.ok(html.includes('aria-label="Game controls / खेल के बटन"'));
  assert.ok(!html.includes("Koodo"), "no Hinglish leaking into en");
});

test("unknown lang falls back to Hindi, as before", () => {
  assert.equal(touchControlsHTML("xx"), touchControlsHTML("hi"));
  assert.equal(touchControlsHTML(undefined), touchControlsHTML("hi"));
});

test("48px target floor and button structure unchanged in every language", () => {
  assert.ok(MIN_TARGET_PX >= 48);
  for (const lang of ["hi", "en", "hinglish"]) {
    const html = touchControlsHTML(lang);
    assert.equal((html.match(/class="touch-btn"/g) || []).length, 3, lang);
    for (const action of ["left", "right", "jump"]) {
      assert.ok(html.includes(`data-touch="${action}"`), `${lang} ${action}`);
    }
    for (const symbol of ["◀", "▶", "▲"]) {
      assert.ok(html.includes(symbol), `${lang} symbol ${symbol}`);
    }
  }
});

test("binding behaviour unchanged: press/release still drives input state", () => {
  const listeners = new Map();
  const el = {
    dataset: { touch: "jump" },
    addEventListener: (type, fn) => listeners.set(type, fn),
    removeEventListener: (type) => listeners.delete(type),
  };
  const root = { querySelectorAll: () => [el] };
  const input = { left: false, right: false, jump: false };
  const unbind = bindTouchButtons(root, input);
  listeners.get("pointerdown")({ pointerId: 1, preventDefault() {} });
  assert.equal(input.jump, true);
  listeners.get("pointerup")({ pointerId: 1, preventDefault() {} });
  assert.equal(input.jump, false);
  unbind();
});

test("app.js language switch passes lang through (no hinglish→hi collapse)", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  assert.ok(
    !app.includes("touchControlsHTML(lang === 'en' ? 'en' : 'hi')"),
    "app.js must not collapse hinglish to Hindi for touch controls",
  );
  assert.ok(app.includes("touchControlsHTML(lang)"), "app.js renders touch in current lang");
});
