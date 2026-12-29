// Kheluma touch-control tests — node:test, fake elements, no dependencies.
import { test } from "node:test";
import assert from "node:assert/strict";
import { TOUCH_BUTTONS, MIN_TARGET_PX, bindTouchButtons, touchControlsHTML } from "../src/touch.js";

class FakeElement {
  constructor(action) {
    this.dataset = { touch: action };
    this.listeners = new Map();
  }
  addEventListener(type, handler) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(handler);
  }
  removeEventListener(type, handler) {
    this.listeners.get(type)?.delete(handler);
  }
  dispatch(type) {
    const event = {
      pointerId: 1,
      defaultPrevented: 0,
      preventDefault() { this.defaultPrevented++; },
    };
    for (const handler of this.listeners.get(type) || []) handler(event);
    return event;
  }
  listenerCount() {
    let n = 0;
    for (const set of this.listeners.values()) n += set.size;
    return n;
  }
}

function fakeRoot(actions = ["left", "right", "jump"]) {
  const elements = actions.map((a) => new FakeElement(a));
  return {
    elements,
    querySelectorAll(selector) {
      assert.equal(selector, "[data-touch]");
      return elements;
    },
  };
}

test("TOUCH_BUTTONS are left/right/jump with Hindi-first labels", () => {
  assert.deepEqual(TOUCH_BUTTONS, [
    { action: "left", labelHi: "बायाँ", labelEn: "Left", labelHinglish: "Baayaan", symbol: "◀" },
    { action: "right", labelHi: "दायाँ", labelEn: "Right", labelHinglish: "Daayaan", symbol: "▶" },
    { action: "jump", labelHi: "कूदो", labelEn: "Jump", labelHinglish: "Koodo", symbol: "▲" },
  ]);
});

test("MIN_TARGET_PX meets the 48px touch-target floor", () => {
  assert.equal(MIN_TARGET_PX, 48);
  assert.ok(MIN_TARGET_PX >= 48);
});

test("touchControlsHTML has 3 data-touch buttons with Hindi labels", () => {
  const html = touchControlsHTML();
  assert.equal((html.match(/data-touch=/g) || []).length, 3);
  for (const action of ["left", "right", "jump"]) {
    assert.ok(html.includes(`data-touch="${action}"`), `missing ${action}`);
  }
  for (const label of ["बायाँ", "दायाँ", "कूदो"]) {
    assert.ok(html.includes(label), `missing Hindi label ${label}`);
  }
  assert.ok(html.includes('class="touch-controls"'));
  assert.equal((html.match(/class="touch-btn"/g) || []).length, 3);
  // aria-labels carry Hindi + English.
  assert.ok(html.includes('aria-label="बायाँ / Left"'));
  assert.ok(html.includes('aria-label="कूदो / Jump"'));
  // No inline styles — CSS lives in styles.css.
  assert.ok(!html.includes("style="));
});

test("touchControlsHTML('en') shows English labels, keeps Hindi aria", () => {
  const html = touchControlsHTML("en");
  assert.ok(html.includes(">Left<") || html.includes("Left</span>"));
  assert.ok(html.includes('aria-label="दायाँ / Right"'));
});

test("pointerdown sets input, pointerup clears, preventDefault called", () => {
  const root = fakeRoot();
  const input = { left: false, right: false, jump: false };
  const unbind = bindTouchButtons(root, input);
  const [left, , jump] = root.elements;

  const downEvent = left.dispatch("pointerdown");
  assert.equal(input.left, true);
  assert.equal(input.jump, false);
  assert.ok(downEvent.defaultPrevented > 0, "pointerdown must preventDefault");

  jump.dispatch("pointerdown");
  assert.equal(input.jump, true);
  assert.equal(input.left, true, "multi-touch: left stays held");

  const upEvent = left.dispatch("pointerup");
  assert.equal(input.left, false);
  assert.equal(input.jump, true);
  assert.ok(upEvent.defaultPrevented > 0, "pointerup must preventDefault");

  jump.dispatch("pointercancel");
  assert.equal(input.jump, false);

  unbind();
});

test("pointerleave releases a held button", () => {
  const root = fakeRoot();
  const input = { left: false, right: false, jump: false };
  const unbind = bindTouchButtons(root, input);
  root.elements[1].dispatch("pointerdown");
  assert.equal(input.right, true);
  root.elements[1].dispatch("pointerleave");
  assert.equal(input.right, false);
  unbind();
});

test("unbind removes listeners, releases held buttons, is idempotent", () => {
  const root = fakeRoot();
  const input = { left: false, right: false, jump: false };
  const unbind = bindTouchButtons(root, input);
  for (const el of root.elements) assert.equal(el.listenerCount(), 8) // Wave 55: +keydown/keyup/blur (focus Space/Enter hold);

  root.elements[2].dispatch("pointerdown");
  assert.equal(input.jump, true);

  unbind();
  for (const el of root.elements) assert.equal(el.listenerCount(), 0);
  assert.equal(input.jump, false, "unbind releases a still-held button");

  root.elements[0].dispatch("pointerdown");
  assert.equal(input.left, false, "no binding after unbind");

  unbind(); // second call must not throw
});

test("two buttons on one action: lifting one keeps the other held", () => {
  const root = fakeRoot(["jump", "jump"]);
  const input = { left: false, right: false, jump: false };
  const unbind = bindTouchButtons(root, input);
  root.elements[0].dispatch("pointerdown");
  root.elements[1].dispatch("pointerdown");
  root.elements[0].dispatch("pointerup");
  assert.equal(input.jump, true);
  root.elements[1].dispatch("pointerup");
  assert.equal(input.jump, false);
  unbind();
});
