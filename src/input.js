import { createSim, stepSim, simHash } from './sim.js';
export function createInputState() {
  return { left: false, right: false, jump: false };
}
const inputHolders = new WeakMap();
export function setInputHeld(state, action, holder, held) {
  if (!state || (typeof state !== 'object' && typeof state !== 'function')) return;
  let byAction = inputHolders.get(state);
  if (!byAction) {
    byAction = { __proto__: null, left: new Set(), right: new Set(), jump: new Set() };
    inputHolders.set(state, byAction);
  }
  const holders = byAction[action];
  if (!holders) return;
  if (held) holders.add(holder); else holders.delete(holder);
  try { state[action] = holders.size > 0; } catch { /* frozen state: chup */ }
}
export function watchBlurHidden(blurNodes, doc, fn) {
  const run = () => { try { fn(); } catch {} };
  const onVis = () => {
    let hidden = false;
    try { hidden = doc.visibilityState === 'hidden'; } catch {}
    try { hidden = hidden || !!doc.hidden; } catch {}
    if (hidden) run();
  };
  const nodes = Array.isArray(blurNodes) ? blurNodes : [blurNodes];
  const extra = nodes.filter(Boolean)
    .flatMap((n) => [[n, 'blur', run], [n, 'pagehide', run]]);
  try {
    if (typeof doc?.addEventListener === 'function') extra.push([doc, 'visibilitychange', onVis]);
  } catch {}
  for (const [n, t, f] of extra) try { n.addEventListener(t, f); } catch {}
  return () => {
    for (const [n, t, f] of extra) try { n.removeEventListener?.(t, f); } catch {}
  };
}
const KEY_MAP = Object.freeze({
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump',
});
export function keyToAction(code) {
  if (typeof code !== 'string') return null;
  return Object.prototype.hasOwnProperty.call(KEY_MAP, code) ? KEY_MAP[code] : null;
}
export function isFormControlKeyEvent(event) {
  try {
    const el = event && event.target;
    if (!el || typeof el !== 'object') return false;
    if (el.isContentEditable) return true;
    const tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return true;
    const role = typeof el.getAttribute === 'function'
      ? el.getAttribute('role') : el.role;
    if (['textbox', 'searchbox', 'spinbutton', 'combobox', 'listbox',
      'slider'].includes(role)) return true;
    if (event.code === 'Space' &&
        (tag === 'BUTTON' || tag === 'SUMMARY' || tag === 'A')) return true;
    return false;
  } catch { return true; }
}
export function pdSafe(event) {
  try { event.preventDefault(); } catch {}
}
export function attachKeyboard(target, state) {
  if (!target || typeof target.addEventListener !== 'function' ||
      typeof target.removeEventListener !== 'function') {
    throw new TypeError('attachKeyboard: target must be an EventTarget');
  }
  const st = state && (typeof state === 'object' || typeof state === 'function')
    ? state : createInputState();
  const tokens = new Map();
  const tokenFor = (code) => {
    if (!tokens.has(code)) tokens.set(code, {});
    return tokens.get(code);
  };
  const releaseAll = () => {
    for (const [code, token] of tokens) setInputHeld(st, keyToAction(code), token, false);
  };
  const onKeyDown = (event) => {
    try {
      const action = keyToAction(event && event.code);
      if (!action || event.ctrlKey || event.metaKey || event.altKey ||
          event.isComposing || event.key === 'Process' ||
          event.keyCode === 229 || isFormControlKeyEvent(event)) return;
      setInputHeld(st, action, tokenFor(event.code), true);
      pdSafe(event);
    } catch { /* kharab event getter: daba na lage */ }
  };
  const onKeyUp = (event) => {
    try {
      const action = keyToAction(event && event.code);
      if (!action) return;
      setInputHeld(st, action, tokenFor(event.code), false);
      if (event.ctrlKey || event.metaKey || event.altKey ||
          isFormControlKeyEvent(event)) return;
      pdSafe(event);
    } catch { releaseAll(); }
  };
  let doc = target, win = null;
  try { doc = target.ownerDocument || target.document || target; } catch { /* target hi kaafi */ }
  try { win = target.defaultView || doc.defaultView || null; } catch {}
  const unwatch = watchBlurHidden([target, win !== target ? win : null], doc, releaseAll);
  try {
    target.addEventListener('keydown', onKeyDown);
    target.addEventListener('keyup', onKeyUp);
  } catch (err) { unwatch(); throw err; }
  let detached = false;
  return function detach() {
    if (detached) return;
    detached = true;
    for (const [t, f] of [['keydown', onKeyDown], ['keyup', onKeyUp]]) {
      try { target.removeEventListener(t, f); } catch {}
    }
    unwatch();
  };
}
export function replayInputs(game, inputScript) {
  if (!Array.isArray(inputScript)) {
    throw new TypeError('replayInputs: inputScript must be an array');
  }
  const state = createSim(game);
  for (const input of inputScript) {
    stepSim(state, input);
  }
  return { hash: simHash(state), state };
}