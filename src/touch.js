// Touch controls (Tasks 4+6, 99). Wave52: holder registry saajha.
import { setInputHeld, watchBlurHidden } from './input.js';
// labelHinglish spellings strings.js + exporter loc
export const TOUCH_BUTTONS = [
  { action: "left", labelHi: "बायाँ", labelEn: "Left", labelHinglish: "Baayaan", symbol: "◀" },
  { action: "right", labelHi: "दायाँ", labelEn: "Right", labelHinglish: "Daayaan", symbol: "▶" },
  { action: "jump", labelHi: "कूदो", labelEn: "Jump", labelHinglish: "Koodo", symbol: "▲" },
];
// Minimum touch target size in CSS pixels (accessi
export const MIN_TARGET_PX = 48;
const ACTIONS = new Set(TOUCH_BUTTONS.map((b) => b.action));
// On-screen controls HTML; lang hi default/fallbac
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
  // Fallback for plain-object trees (tests, non-DOM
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
// [data-touch] elements inputState se bandho.
export function bindTouchButtons(root, inputState) {
  // Wave51: frozen/kharab state bind/press throw na kare.
  const state = inputState &&
    (typeof inputState === "object" || typeof inputState === "function")
    ? inputState : {};
  const set = (a, value) => {
    try { state[a] = value; } catch { /* frozen state: chup */ }
  };
  for (const a of ACTIONS) {
    let current;
    try { current = state[a]; } catch { current = undefined; }
    if (typeof current !== "boolean") set(a, false);
  }
  const bindings = [];
  for (const el of findTouchElements(root)) {
    const a = actionOf(el);
    if (!a || typeof el.addEventListener !== "function") continue;
    // Wave52/53: har binding+ungli ka holder; ek uthi, doosri band nahi.
    const active = new Map();
    const press = (ev) => {
      ev?.preventDefault?.();
      try { el.setPointerCapture?.(ev?.pointerId); } catch { /* best-effort */ }
      const id = ev?.pointerId ?? null;
      if (!active.has(id)) active.set(id, {});
      setInputHeld(state, a, active.get(id), true);
    };
    const release = (ev) => {
      ev?.preventDefault?.();
      const id = ev?.pointerId ?? null;
      let token = active.get(id);
      // Bina-id release: ek ungli ho to wahi; anjaan be-asar.
      if (!token && id === null && active.size === 1) {
        token = [...active.values()][0];
        active.clear();
      } else active.delete(id);
      if (token) setInputHeld(state, a, token, false);
    };
    const h = {
      pointerdown: press,
      pointerup: release,
      pointercancel: release,
      pointerleave: release,
    };
    for (const [t, fn] of Object.entries(h)) el.addEventListener(t, fn);
    bindings.push([el, a, h, active]);
  }
  // Wave53: hidden/blur par apne touch holder chhodo.
  const releaseAll = () => {
    for (const [, a, , active] of bindings) {
      for (const token of active.values()) setInputHeld(state, a, token, false);
      active.clear();
    }
  };
  let doc = null, win = null;
  try {
    doc = root?.ownerDocument || root?.document || (root?.defaultView ? root : null);
    win = doc?.defaultView;
  } catch { /* doc na mile to sirf button event */ }
  const unwatch = watchBlurHidden([win], doc, releaseAll);
  let bound = true;
  return function unbind() {
    if (!bound) return;
    bound = false;
    unwatch();
    for (const [el, a, h, active] of bindings) {
      for (const [t, fn] of Object.entries(h)) el.removeEventListener?.(t, fn);
      // Apne holder chhodo; keyboard daba rahe to rahe.
      for (const token of active.values()) setInputHeld(state, a, token, false);
      active.clear();
    }
    bindings.length = 0;
  };
}