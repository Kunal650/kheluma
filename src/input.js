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
 * Attach keydown/keyup listeners to `target` (window, document, or any
 * EventTarget), keeping `state` ({left,right,jump}) up to date.
 * Game keys are preventDefault()-ed so arrows/space don't scroll the page.
 * Returns a detach function that removes both listeners.
 */
export function attachKeyboard(target, state) {
  if (!target || typeof target.addEventListener !== 'function' ||
      typeof target.removeEventListener !== 'function') {
    throw new TypeError('attachKeyboard: target must be an EventTarget');
  }
  const onKeyDown = (event) => {
    const action = keyToAction(event && event.code);
    if (!action) return;
    if (typeof event.preventDefault === 'function') event.preventDefault();
    state[action] = true;
  };
  const onKeyUp = (event) => {
    const action = keyToAction(event && event.code);
    if (!action) return;
    if (typeof event.preventDefault === 'function') event.preventDefault();
    state[action] = false;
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
