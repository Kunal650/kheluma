// Kheluma — touch controls (Wave 1, Tasks 4+6; Wave 8 Task 99 hinglish).
// Vanilla JS ES module, no dependencies, offline, Hindi-first labels.
// Buttons write into the shared input state shape { left, right, jump }.
// Visual styling (including the >= MIN_TARGET_PX hit area) lives in
// styles.css under .touch-controls / .touch-btn — this module emits
// class names and data-touch attributes only, no inline styles.

// labelHinglish spellings match strings.js STRINGS.hinglish left/right/jump
// and exporter.js localizeChrome, so app and exported player agree.
export const TOUCH_BUTTONS = [
  { action: "left", labelHi: "बायाँ", labelEn: "Left", labelHinglish: "Baayaan", symbol: "◀" },
  { action: "right", labelHi: "दायाँ", labelEn: "Right", labelHinglish: "Daayaan", symbol: "▶" },
  { action: "jump", labelHi: "कूदो", labelEn: "Jump", labelHinglish: "Koodo", symbol: "▲" },
];

/** Minimum touch target size in CSS pixels (accessibility floor). */
export const MIN_TARGET_PX = 48;

const ACTIONS = new Set(TOUCH_BUTTONS.map((b) => b.action));

/**
 * HTML for the on-screen controls. lang 'hi' (default, and fallback for
 * unknown values) shows Devanagari Hindi labels, 'en' shows English,
 * 'hinglish' shows Roman Hinglish. hi/en aria-labels carry Hindi +
 * English so screen readers work in either language (unchanged);
 * hinglish aria-labels are Roman-only, matching what exporter.js
 * localizeChrome produces for the exported player.
 */
export function touchControlsHTML(lang = "hi") {
  const groupLabel =
    lang === "en"
      ? "Game controls / खेल के बटन"
      : lang === "hinglish"
        ? "Khel ke button"
        : "खेल के बटन / Game controls";
  const buttons = TOUCH_BUTTONS.map((b) => {
    const visible =
      lang === "en" ? b.labelEn : lang === "hinglish" ? b.labelHinglish : b.labelHi;
    const aria = lang === "hinglish" ? b.labelHinglish : `${b.labelHi} / ${b.labelEn}`;
    return (
      `<button type="button" class="touch-btn" data-touch="${b.action}" ` +
      `aria-label="${aria}">` +
      `<span class="touch-symbol" aria-hidden="true">${b.symbol}</span>` +
      `<span class="touch-label">${visible}</span></button>`
    );
  }).join("");
  return `<div class="touch-controls" role="group" aria-label="${groupLabel}">${buttons}</div>`;
}

function actionOf(el) {
  const action = el?.dataset?.touch || el?.getAttribute?.("data-touch");
  return ACTIONS.has(action) ? action : null;
}

function findTouchElements(root) {
  if (!root) return [];
  if (typeof root.querySelectorAll === "function") {
    return Array.from(root.querySelectorAll("[data-touch]"));
  }
  // Fallback for plain-object trees (tests, non-DOM hosts): walk children.
  const found = [];
  const walk = (node) => {
    if (!node) return;
    if (actionOf(node)) found.push(node);
    const kids = node.children || node.childNodes || [];
    for (const kid of kids) walk(kid);
  };
  walk(root);
  return found;
}

/**
 * Bind every [data-touch] element under root to inputState.
 * pointerdown presses, pointerup / pointercancel / pointerleave release.
 * preventDefault on every event stops scroll-jacking and double-tap zoom
 * while playing. Multiple fingers/buttons on one action are tracked as a
 * set, so lifting one finger does not clear another still holding.
 * Returns an unbind() that removes all listeners and releases any
 * buttons still held. Safe to call unbind more than once.
 */
export function bindTouchButtons(root, inputState) {
  const state = inputState || {};
  for (const action of ACTIONS) {
    if (typeof state[action] !== "boolean") state[action] = false;
  }

  const holders = { left: new Set(), right: new Set(), jump: new Set() };
  const bindings = [];

  const press = (action, el, event) => {
    event?.preventDefault?.();
    // Keep receiving pointerup even if the finger slides off the button.
    try {
      el.setPointerCapture?.(event?.pointerId);
    } catch {
      /* fake elements / unsupported hosts: capture is best-effort */
    }
    holders[action].add(el);
    state[action] = true;
  };

  const release = (action, el, event) => {
    event?.preventDefault?.();
    holders[action].delete(el);
    if (holders[action].size === 0) state[action] = false;
  };

  for (const el of findTouchElements(root)) {
    const action = actionOf(el);
    if (!action || typeof el.addEventListener !== "function") continue;
    const handlers = {
      pointerdown: (event) => press(action, el, event),
      pointerup: (event) => release(action, el, event),
      pointercancel: (event) => release(action, el, event),
      pointerleave: (event) => release(action, el, event),
    };
    for (const [type, handler] of Object.entries(handlers)) {
      el.addEventListener(type, handler);
    }
    bindings.push({ el, action, handlers });
  }

  let bound = true;
  return function unbind() {
    if (!bound) return;
    bound = false;
    for (const { el, action, handlers } of bindings) {
      for (const [type, handler] of Object.entries(handlers)) {
        el.removeEventListener?.(type, handler);
      }
      holders[action].delete(el);
      if (holders[action].size === 0) state[action] = false;
    }
    bindings.length = 0;
  };
}
