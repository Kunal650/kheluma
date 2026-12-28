// Kheluma edit/play session, no deps. Session edit-mode game ka
// malik hai (source of truth): play mein deep copy se FRESH sim
// banta hai, play ki koi cheez (coin, dushman, maut) edit game ko
// mutate nahi kar sakti. Edit par wapas sim discard; phir play
// saaf shuru (coin wapas, score 0).
// Sim contract: createSim(game), stepSim(state,input,dt),
// simHash(state); state mein player, collected, score, dead, won.
// sim.js guarded dynamic import se aata hai; caller/test factory
// inject kar sakta hai: createSession(game, simFactory, stepFn?).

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

/** Edit mode session game ki deep copy par. simFactory function
 * (createSim) ya {createSim,stepSim} object; default ./sim.js ka
 * createSim. stepFn optional injected stepSim. {mode:'edit',
 * game, sim:null} milta hai. */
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
