// Kheluma keyboard input + scripted replay. No depe

import { createSim, stepSim, simHash } from './sim.js';

export function createInputState() {
  return { left: false, right: false, jump: false };
}

// Wave52: ek hi state par keyboard+touch dono bandhe hain (app/
// exporter). Har source apna holder rakhta hai; ek chhode to
// doosra daba rahe — pehle ek ka release doosre ko bhi band kar
// deta tha. Holder state object par nahi, WeakMap mein hai, taaki
// state ka roop {left,right,jump} hi rahe.
const inputHolders = new WeakMap();
export function setInputHeld(state, action, holder, held) {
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

const KEY_MAP = Object.freeze({
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump',
});

/** KeyboardEvent.code -> action ya null. */
export function keyToAction(code) {
  // Wave51: non-string code (null-proto object samet) throw na
  if (typeof code !== 'string') return null;
  return Object.prototype.hasOwnProperty.call(KEY_MAP, code) ? KEY_MAP[code] : null;
}

/** Task 180: form control par game keys chhodo (typ */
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

/** keydown/keyup listeners target par lagao. */
export function attachKeyboard(target, state) {
  if (!target || typeof target.addEventListener !== 'function' ||
      typeof target.removeEventListener !== 'function') {
    throw new TypeError('attachKeyboard: target must be an EventTarget');
  }
  // Wave51: frozen/kharab state handler throw na kare.
  const st = state && (typeof state === 'object' || typeof state === 'function')
    ? state : createInputState();
  // Wave52: har key apna holder (ArrowRight+KeyD dono right hain;
  // ek chhodo to doosra daba rahe, touch holder bhi).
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
    // Focus badla ho tab bhi key atke nahi; bina dabaye keyup
    // touch/doosri key ka holder nahi kaatta.
    setInputHeld(st, action, tokenFor(event.code), false);
    if (isFormControlKeyEvent(event)) return;
    if (typeof event.preventDefault === 'function') event.preventDefault();
  };
  target.addEventListener('keydown', onKeyDown);
  target.addEventListener('keyup', onKeyUp);
  return function detach() {
    target.removeEventListener('keydown', onKeyDown);
    target.removeEventListener('keyup', onKeyUp);
  };
}

/** Scripted input replay, deterministic. */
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
