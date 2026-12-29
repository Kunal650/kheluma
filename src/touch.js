// Kheluma — touch controls (Wave 1, Tasks 4+6; Wave 8 Task 99 hinglish). Vanilla JS ES module, no dependencies, offline, (Wave 47 comment shrink; poori jaankari docs/ mein)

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

/** HTML for the on-screen controls. lang 'hi' (default, and fallback for unknown values) shows Devanagari Hindi… (Wave 47 comment shrink; poori jaankari docs/ mein) */
export function touchControlsHTML(lang = "hi") {
  const g = lang === "en" ? "Game controls / खेल के बटन"
    : lang === "hinglish" ? "Khel ke button" : "खेल के बटन / Game controls";
  const b = TOUCH_BUTTONS.map((x) => {
    const v = lang === "en" ? x.labelEn : lang === "hinglish" ? x.labelHinglish : x.labelHi;
    const a = lang === "hinglish" ? x.labelHinglish : `${x.labelHi} / ${x.labelEn}`;
    return `<button type="button" class="touch-btn" data-touch="${x.action}" aria-label="${a}"><span class="touch-symbol" aria-hidden="true">${x.symbol}</span><span class="touch-label">${v}</span></button>`;
  }).join("");
  return `<div class="touch-controls" role="group" aria-label="${g}">${b}</div>`;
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

/** Bind every [data-touch] element under root to inputState. pointerdown presses, (Wave 47 comment shrink; poori jaankari docs/ mein) */
export function bindTouchButtons(root, inputState) {
  const state = inputState || {};
  for (const a of ACTIONS) if (typeof state[a] !== "boolean") state[a] = false;
  const holders = { left: new Set(), right: new Set(), jump: new Set() };
  const bindings = [];
  const press = (a, el, ev) => {
    ev?.preventDefault?.();
    try { el.setPointerCapture?.(ev?.pointerId); } catch { /* best-effort */ }
    holders[a].add(el); state[a] = true;
  };
  const release = (a, el, ev) => {
    ev?.preventDefault?.();
    holders[a].delete(el);
    if (!holders[a].size) state[a] = false;
  };
  for (const el of findTouchElements(root)) {
    const a = actionOf(el);
    if (!a || typeof el.addEventListener !== "function") continue;
    const h = {
      pointerdown: (ev) => press(a, el, ev),
      pointerup: (ev) => release(a, el, ev),
      pointercancel: (ev) => release(a, el, ev),
      pointerleave: (ev) => release(a, el, ev),
    };
    for (const [t, fn] of Object.entries(h)) el.addEventListener(t, fn);
    bindings.push([el, a, h]);
  }
  let bound = true;
  return function unbind() {
    if (!bound) return;
    bound = false;
    for (const [el, a, h] of bindings) {
      for (const [t, fn] of Object.entries(h)) el.removeEventListener?.(t, fn);
      holders[a].delete(el);
      if (!holders[a].size) state[a] = false;
    }
    bindings.length = 0;
  };
}
