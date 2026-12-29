// Kheluma keyboard input + scripted replay. No depe

import { createSim, stepSim, simHash } from './sim.js';

export function createInputState() {
  return { left: false, right: false, jump: false };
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
  const set = (action, value) => {
    try { st[action] = value; } catch { /* frozen state: chup */ }
  };
  const onKeyDown = (event) => {
    const action = keyToAction(event && event.code);
    if (!action || isFormControlKeyEvent(event)) return;
    if (typeof event.preventDefault === 'function') event.preventDefault();
    set(action, true);
  };
  const onKeyUp = (event) => {
    const action = keyToAction(event && event.code);
    if (!action) return;
    set(action, false); // focus badla ho tab bhi key atke nahi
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
