let defaultCreateSim = null;
let defaultStepSim = null;
try {
  const sim = await import('./sim.js');
  if (typeof sim.createSim === 'function') defaultCreateSim = sim.createSim;
  if (typeof sim.stepSim === 'function') defaultStepSim = sim.stepSim;
} catch (err) {
  const missing =
    err && err.code === 'ERR_MODULE_NOT_FOUND' && /sim\.js/.test(String(err.message));
  if (!missing) throw err;
}
export const SIM_AVAILABLE = defaultCreateSim !== null;
function deepCopy(value) {
  if (value === undefined) return undefined;
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}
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
    _createSim: createSim,
    _stepSim: stepSim,
  };
}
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
export function exitToEdit(session) {
  session.mode = 'edit';
  session.sim = null;
  return session;
}
export function toggleMode(session) {
  return session.mode === 'play' ? exitToEdit(session) : enterPlay(session);
}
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