// Kheluma edit/play session — Wave 1 Task 10 (edit ⇄ play toggle).
// Vanilla JS, no dependencies.
//
// The session owns the edit-mode game (source of truth). Entering play
// builds a FRESH sim from a deep copy, so anything that happens in play
// (coins collected, enemies stomped, death) can never mutate the edit
// game. Exiting to edit discards the sim; re-entering play starts clean —
// a coin collected in play is back, score is 0.
//
// Sim contract (src/sim.js, built by another specialist):
//   createSim(game) -> state, stepSim(state, input, dt), simHash(state)
//   state has player, collected (Set or array), score, dead, won.
//
// sim.js may not exist yet during parallel Wave 1 work, so it is loaded
// with a guarded dynamic import instead of a static one: when the file
// lands it is picked up automatically; until then callers/tests inject a
// factory via createSession(game, simFactory, stepFn?).

let defaultCreateSim = null;
let defaultStepSim = null;
try {
  const sim = await import('./sim.js');
  if (typeof sim.createSim === 'function') defaultCreateSim = sim.createSim;
  if (typeof sim.stepSim === 'function') defaultStepSim = sim.stepSim;
} catch (err) {
  // Only swallow "sim.js not there yet"; a broken sim.js must surface.
  const missing =
    err && err.code === 'ERR_MODULE_NOT_FOUND' && /sim\.js/.test(String(err.message));
  if (!missing) throw err;
}

/** True when the real src/sim.js was found and loaded. */
export const SIM_AVAILABLE = defaultCreateSim !== null;

function deepCopy(value) {
  if (value === undefined) return undefined;
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

/**
 * Create a session in edit mode around a deep copy of `game`.
 *
 * @param {object} game  Game JSON v1.
 * @param {Function|{createSim:Function, stepSim?:Function}} [simFactory]
 *        Optional injected sim factory (tests / pre-sim.js). A bare
 *        function is treated as createSim; an object may carry both
 *        createSim and stepSim. Defaults to createSim from ./sim.js.
 * @param {Function} [stepFn]  Optional injected stepSim(state, input, dt).
 * @returns {{mode:'edit', game:object, sim:null}}
 */
export function createSession(game, simFactory, stepFn) {
  if (game === null || typeof game !== 'object' || Array.isArray(game)) {
    throw new TypeError('createSession: game must be an object');
  }
  let createSim = defaultCreateSim;
  let stepSim = defaultStepSim;
  if (typeof simFactory === 'function') {
    createSim = simFactory;
  } else if (simFactory && typeof simFactory === 'object') {
    if (typeof simFactory.createSim === 'function') createSim = simFactory.createSim;
    if (typeof simFactory.stepSim === 'function') stepSim = simFactory.stepSim;
  }
  if (typeof stepFn === 'function') stepSim = stepFn;

  return {
    mode: 'edit',
    game: deepCopy(game),
    sim: null,
    // Internal wiring (not part of the game JSON).
    _createSim: createSim,
    _stepSim: stepSim,
  };
}

/**
 * Enter play mode with a fresh sim built from a deep copy of the edit
 * game. Calling it while already playing restarts play from scratch.
 * Returns the session.
 */
export function enterPlay(session) {
  if (typeof session._createSim !== 'function') {
    throw new Error(
      'enterPlay: कोई सिम उपलब्ध नहीं है — src/sim.js missing and no simFactory injected',
    );
  }
  session.sim = session._createSim(deepCopy(session.game));
  session.mode = 'play';
  return session;
}

/**
 * Return to edit mode: sim discarded, edit game exactly as it was before
 * play (never mutated by play). Returns the session.
 */
export function exitToEdit(session) {
  session.mode = 'edit';
  session.sim = null;
  return session;
}

/** Toggle edit ⇄ play. Returns the session (read session.mode for state). */
export function toggleMode(session) {
  return session.mode === 'play' ? exitToEdit(session) : enterPlay(session);
}

/**
 * Advance the sim one step. No-op in edit mode (returns null).
 * In play, returns the current sim state. Supports both mutating
 * stepSim implementations and ones returning a fresh state object
 * (recognised by a `player` property).
 */
export function stepSession(session, input = {}, dt = 1 / 60) {
  if (session.mode !== 'play' || session.sim === null) return null;
  let result;
  if (typeof session._stepSim === 'function') {
    result = session._stepSim(session.sim, input, dt);
  } else if (session.sim && typeof session.sim.step === 'function') {
    result = session.sim.step(input, dt);
  } else {
    throw new Error(
      'stepSession: कोई स्टेप फ़ंक्शन नहीं है — stepSim missing and sim has no step()',
    );
  }
  if (result && typeof result === 'object' && 'player' in result) {
    session.sim = result;
  }
  return session.sim;
}
