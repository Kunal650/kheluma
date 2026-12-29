// Kheluma keyboard input + scripted replay. No depe
import { createSim, stepSim, simHash } from './sim.js';
export function createInputState() {
  return { left: false, right: false, jump: false };
}
// Wave52: keyboard+touch ek state, har source ka holder (WeakMap).
const inputHolders = new WeakMap();
export function setInputHeld(state, action, holder, held) {
  // Wave53: primitive state WeakMap key nahi; chup, throw nahi.
  if (!state || (typeof state !== 'object' && typeof state !== 'function')) return;
  let byAction = inputHolders.get(state);
  if (!byAction) {
    byAction = { left: new Set(), right: new Set(), jump: new Set() };
    inputHolders.set(state, byAction);
  }
  const holders = byAction[action];
  if (!holders) return;
  if (held) holders.add(holder); else holders.delete(holder);
  try { state[action] = holders.size > 0; } catch { /* frozen state: chup */ }
}
// Wave53: blur/hidden par fn apne holder chhode; lautaya fn listener hataye.
export function watchBlurHidden(blurNodes, doc, fn) {
  const onVis = () => {
    try { if (doc.visibilityState === 'hidden' || doc.hidden) fn(); } catch { /* chup */ }
  };
  const extra = blurNodes.filter(Boolean).map((n) => [n, 'blur', fn]);
  if (typeof doc?.addEventListener === 'function') extra.push([doc, 'visibilitychange', onVis]);
  for (const [n, t, f] of extra) try { n.addEventListener(t, f); } catch { /* best-effort */ }
  return () => {
    for (const [n, t, f] of extra) try { n.removeEventListener?.(t, f); } catch { /* chup */ }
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
// KeyboardEvent.code -> action ya null.
export function keyToAction(code) {
  // Wave51: non-string code (null-proto object samet) throw na
  if (typeof code !== 'string') return null;
  return Object.prototype.hasOwnProperty.call(KEY_MAP, code) ? KEY_MAP[code] : null;
}
// Task 180: form control par game keys chhodo (typ
export function isFormControlKeyEvent(event) {
  const el = event && event.target;
  if (!el || typeof el !== 'object') return false;
  if (el.isContentEditable) return true;
  const tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : '';
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return true;
  if (event.code === 'Space' &&
      (tag === 'BUTTON' || tag === 'SUMMARY' || tag === 'A')) return true;
  return false;
}
// keydown/keyup listeners target par lagao.
export function attachKeyboard(target, state) {
  if (!target || typeof target.addEventListener !== 'function' ||
      typeof target.removeEventListener !== 'function') {
    throw new TypeError('attachKeyboard: target must be an EventTarget');
  }
  // Wave51: frozen/kharab state handler throw na kare.
  const st = state && (typeof state === 'object' || typeof state === 'function')
    ? state : createInputState();
  // Wave52: har key ka holder; ek chhodo, doosra daba rahe.
  const tokens = new Map();
  const tokenFor = (code) => {
    if (!tokens.has(code)) tokens.set(code, {});
    return tokens.get(code);
  };
  const onKeyDown = (event) => {
    const action = keyToAction(event && event.code);
    if (!action || isFormControlKeyEvent(event)) return;
    if (typeof event.preventDefault === 'function') event.preventDefault();
    setInputHeld(st, action, tokenFor(event.code), true);
  };
  const onKeyUp = (event) => {
    const action = keyToAction(event && event.code);
    if (!action) return;
    // Bina dabaye keyup doosre ka holder nahi kaatta.
    setInputHeld(st, action, tokenFor(event.code), false);
    if (isFormControlKeyEvent(event)) return;
    if (typeof event.preventDefault === 'function') event.preventDefault();
  };
  // Wave53: blur/hidden par apne holder; repeat keydown phir lagayega.
  const releaseAll = () => {
    for (const [code, token] of tokens) setInputHeld(st, keyToAction(code), token, false);
  };
  let doc = target, win = null;
  try { doc = target.document || target; win = target.defaultView; } catch { /* target hi kaafi */ }
  const unwatch = watchBlurHidden([target, win !== target ? win : null], doc, releaseAll);
  target.addEventListener('keydown', onKeyDown);
  target.addEventListener('keyup', onKeyUp);
  return function detach() {
    target.removeEventListener('keydown', onKeyDown);
    target.removeEventListener('keyup', onKeyUp);
    unwatch();
  };
}
// Scripted input replay, deterministic.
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