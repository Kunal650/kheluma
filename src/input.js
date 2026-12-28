// Kheluma keyboard input + scripted replay. No dependencies.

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

/** Map a KeyboardEvent.code to an action name, or null for non-game keys. */
export function keyToAction(code) {
  return Object.prototype.hasOwnProperty.call(KEY_MAP, code) ? KEY_MAP[code] : null;
}

/**
 * Wave 23 Task 180 (a11y): form control par game keys chhodo — pehle
 * text dabbe mein a/d/w/space type nahi hota tha, select/range par
 * arrow aur button par Space bhi rukta tha. Button/summary/link par
 * sirf Space chhodo; arrows game ke rahen.
 */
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

/**
 * Attach keydown/keyup listeners to `target` (window, document, or any
 * EventTarget), keeping `state` ({left,right,jump}) up to date.
 * Game keys preventDefault hoti hain (scroll rokein), form controls
 * par nahi. Keyup par state hamesha saaf — key atke nahi.
 * Returns a detach function that removes both listeners.
 */
export function attachKeyboard(target, state) {
  if (!target || typeof target.addEventListener !== 'function' ||
      typeof target.removeEventListener !== 'function') {
    throw new TypeError('attachKeyboard: target must be an EventTarget');
  }
  const onKeyDown = (event) => {
    const action = keyToAction(event && event.code);
    if (!action || isFormControlKeyEvent(event)) return;
    if (typeof event.preventDefault === 'function') event.preventDefault();
    state[action] = true;
  };
  const onKeyUp = (event) => {
    const action = keyToAction(event && event.code);
    if (!action) return;
    state[action] = false; // focus badla ho tab bhi key atke nahi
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

/**
 * Replay a scripted input sequence deterministically: one {left,right,jump}
 * entry per fixed tick. Returns { hash, state }.
 */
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
