import { setInputHeld, watchBlurHidden, pdSafe } from './input.js';
export const TOUCH_BUTTONS = [
  { action: "left", labelHi: "बायाँ", labelEn: "Left", labelHinglish: "Baayaan", symbol: "◀" },
  { action: "right", labelHi: "दायाँ", labelEn: "Right", labelHinglish: "Daayaan", symbol: "▶" },
  { action: "jump", labelHi: "कूदो", labelEn: "Jump", labelHinglish: "Koodo", symbol: "▲" },
];
export const MIN_TARGET_PX = 48;
const ACTIONS = new Set(TOUCH_BUTTONS.map((b) => b.action));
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
export function bindTouchButtons(root, inputState) {
  const state = inputState &&
    (typeof inputState === "object" || typeof inputState === "function")
    ? inputState : {};
  for (const a of ACTIONS) {
    let current;
    try { current = state[a]; } catch { current = undefined; }
    if (typeof current !== "boolean") setInputHeld(state, a, {}, false);
  }
  const bindings = [];
  for (const el of findTouchElements(root)) {
    const a = actionOf(el);
    if (!a || typeof el.addEventListener !== "function") continue;
    const active = new Map();
    const kbdKeys = { Space: Symbol('kbdSpace'), Enter: Symbol('kbdEnter'),
      NumpadEnter: Symbol('kbdNumpadEnter') };
    const kbdIds = new Set(Object.values(kbdKeys));
    const press = (ev) => {
      try {
        if (ev?.button) return; // right/middle/eraser: daba nahi, pd bhi nahi
        const id = ev?.pointerId ?? null;
        if (!active.has(id)) active.set(id, {});
        setInputHeld(state, a, active.get(id), true);
        pdSafe(ev);
        try { el.setPointerCapture?.(id); } catch { /* best-effort */ }
      } catch { /* kharab event getter: daba na lage */ }
    };
    const release = (ev) => {
      try {
        if (ev?.button > 0 && !['pointercancel', 'pointerleave',
            'lostpointercapture'].includes(ev?.type)) return;
        const id = ev?.pointerId ?? null;
        let token = active.get(id);
        if (!token && id === null && active.size === 1 &&
            !kbdIds.has([...active.keys()][0])) {
          token = [...active.values()][0];
          active.clear();
        } else active.delete(id);
        if (token) setInputHeld(state, a, token, false);
        pdSafe(ev);
      } catch { // pointerId getter kharab: is button ka daba atke nahi
        for (const token of active.values()) setInputHeld(state, a, token, false);
        active.clear();
      }
    };
    const actId = (ev) => ev && (kbdKeys[ev.code] ||
      (ev.key === ' ' ? kbdKeys.Space
        : ev.key === 'Enter' ? kbdKeys.Enter : null));
    const keyRel = (id) => {
      const ids = id ? [id] : [...kbdIds]; // blur: saare kbd holder
      for (const k of ids) {
        const token = active.get(k);
        active.delete(k);
        if (token) setInputHeld(state, a, token, false);
      }
    };
    const h = {
      pointerdown: press,
      pointerup: release,
      pointercancel: release,
      pointerleave: release,
      lostpointercapture: release,
      keydown: (ev) => {
        try {
          const id = actId(ev);
          if (!id || ev.ctrlKey || ev.metaKey || ev.altKey ||
              ev.isComposing || ev.key === 'Process' ||
              ev.keyCode === 229) return;
          if (!active.has(id)) active.set(id, {});
          setInputHeld(state, a, active.get(id), true);
          pdSafe(ev); // scroll/click-activation roko, hold hi kaam
        } catch { /* kharab event: chup */ }
      },
      keyup: (ev) => {
        try {
          const id = actId(ev);
          if (!id) return;
          keyRel(id);
          if (!ev.ctrlKey && !ev.metaKey && !ev.altKey) pdSafe(ev);
        } catch { keyRel(); }
      },
      blur: () => keyRel(),
    };
    for (const [t, fn] of Object.entries(h)) el.addEventListener(t, fn);
    bindings.push([el, a, h, active]);
  }
  const releaseAll = () => {
    for (const [, a, , active] of bindings) {
      for (const token of active.values()) setInputHeld(state, a, token, false);
      active.clear();
    }
  };
  let doc = null, win = null;
  try {
    doc = root?.ownerDocument || root?.document || (root?.defaultView ? root : null);
  } catch { /* button se koshish neeche */ }
  try {
    doc = doc || bindings[0]?.[0]?.ownerDocument || null;
    win = doc?.defaultView;
  } catch { /* doc na mile to sirf button event */ }
  const unwatch = watchBlurHidden([win], doc, releaseAll);
  let bound = true;
  return function unbind() {
    if (!bound) return;
    bound = false;
    unwatch();
    for (const [el, a, h, active] of bindings) {
      for (const [t, fn] of Object.entries(h)) {
        try { el.removeEventListener?.(t, fn); } catch { /* chup */ }
      }
      for (const token of active.values()) setInputHeld(state, a, token, false);
      active.clear();
    }
    bindings.length = 0;
  };
}