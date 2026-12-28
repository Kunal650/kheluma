// Wave 1 Task 10: edit ⇄ play toggle, state reset.
// Run: node --test test/session.test.js
//
// Uses the REAL src/sim.js when it exists (createSession with no injected
// factory). While sim.js is absent (parallel Wave 1 work) an injected fake
// sim exercises the same toggle/reset logic; the fake mimics the contract:
// createSim(game) -> {player, collected, score, dead, won}, stepSim moves
// the player right and collects a coin on overlap, removing it from the
// sim's own copy of the game.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  createSession,
  enterPlay,
  exitToEdit,
  toggleMode,
  stepSession,
  SIM_AVAILABLE,
} from '../src/session.js';

// Floor along the bottom, start at (1,8), coin two tiles right at (3,8),
// goal far right. Player stands on the floor at coin height.
function makeGame() {
  const width = 40;
  const height = 10;
  const empty = () => new Array(width * height).fill(0);
  const solid = empty();
  for (let x = 0; x < width; x += 1) solid[9 * width + x] = 1;
  return {
    version: 1,
    name: 'सिक्का दौड़',
    tileSize: 32,
    width,
    height,
    layers: { background: empty(), solid, foreground: empty() },
    entities: [
      { id: 'start-1', type: 'start', x: 1, y: 8 },
      { id: 'coin-1', type: 'coin', x: 3, y: 8 },
      { id: 'goal-1', type: 'goal', x: 35, y: 8 },
    ],
  };
}

// --- Fake sim (only used while src/sim.js does not exist) -----------------
function fakeCreateSim(game) {
  const start = game.entities.find((e) => e.type === 'start') ?? { x: 0, y: 0 };
  return {
    game, // sim's private copy; collecting mutates THIS, never edit mode
    player: { x: start.x, y: start.y },
    collected: new Set(),
    score: 0,
    dead: false,
    won: false,
  };
}
function fakeStepSim(state, input) {
  if (input && input.right) state.player.x += 0.1;
  if (input && input.left) state.player.x -= 0.1;
  for (const e of state.game.entities) {
    if (
      e.type === 'coin' &&
      !state.collected.has(e.id) &&
      Math.abs(e.x - state.player.x) < 0.6 &&
      Math.abs(e.y - state.player.y) < 0.6
    ) {
      state.collected.add(e.id);
      state.score += 1;
      state.game.entities = state.game.entities.filter((c) => c.id !== e.id);
    }
  }
  return state;
}

function newSession(game) {
  return SIM_AVAILABLE
    ? createSession(game) // real sim.js
    : createSession(game, { createSim: fakeCreateSim, stepSim: fakeStepSim });
}

function collectedCount(sim) {
  if (!sim) return 0;
  if (sim.collected instanceof Set) return sim.collected.size;
  if (Array.isArray(sim.collected)) return sim.collected.length;
  if (sim.collected && typeof sim.collected === 'object') {
    return Object.keys(sim.collected).length;
  }
  return 0;
}

const hasCoin = (game) => game.entities.some((e) => e.type === 'coin' && e.id === 'coin-1');

// Sim input contract: { left, right, jump } booleans.
const HOLD_RIGHT = { left: false, right: true, jump: false };

function playUntilCoin(session, maxTicks = 180) {
  for (let tick = 0; tick < maxTicks; tick += 1) {
    stepSession(session, HOLD_RIGHT, 1 / 60);
    if (collectedCount(session.sim) > 0 || (session.sim.score ?? 0) > 0) return tick + 1;
  }
  return 0;
}

test(`session starts in edit mode, deep-copied (real sim present: ${SIM_AVAILABLE})`, () => {
  const source = makeGame();
  const session = newSession(source);
  assert.equal(session.mode, 'edit');
  assert.equal(session.sim, null);
  assert.deepEqual(session.game, source);
  // Mutating the source afterwards does not leak into the session.
  source.entities.length = 0;
  source.layers.solid[0] = 9;
  assert.equal(session.game.entities.length, 3);
  assert.equal(session.game.layers.solid[0], 0);
});

test('stepSession is a no-op in edit mode', () => {
  const session = newSession(makeGame());
  assert.equal(stepSession(session, HOLD_RIGHT, 1 / 60), null);
  assert.equal(session.mode, 'edit');
  assert.equal(session.sim, null);
  assert.ok(hasCoin(session.game));
});

test('collect coin in play → back to edit coin restored → re-enter fresh', () => {
  const session = newSession(makeGame());
  const editSnapshot = JSON.parse(JSON.stringify(session.game));

  enterPlay(session);
  assert.equal(session.mode, 'play');
  assert.ok(session.sim, 'sim created');
  assert.equal(session.sim.score ?? 0, 0, 'fresh sim score 0');
  assert.equal(collectedCount(session.sim), 0);

  const ticks = playUntilCoin(session);
  assert.ok(ticks > 0, `coin collected while holding right (sim: ${SIM_AVAILABLE ? 'real' : 'fake'})`);
  assert.ok(
    collectedCount(session.sim) > 0 || (session.sim.score ?? 0) > 0,
    'collected/score recorded in play',
  );

  // Edit game is the source of truth and was never mutated by play.
  assert.ok(hasCoin(session.game), 'coin still present in edit game during play');
  assert.deepEqual(session.game, editSnapshot);

  exitToEdit(session);
  assert.equal(session.mode, 'edit');
  assert.equal(session.sim, null, 'sim discarded');
  assert.ok(hasCoin(session.game), 'coin restored in edit');
  assert.deepEqual(session.game, editSnapshot, 'edit game exactly as before play');

  // Re-entering play starts completely fresh: coin back, score 0.
  enterPlay(session);
  assert.equal(session.mode, 'play');
  assert.equal(session.sim.score ?? 0, 0, 'score reset on re-enter');
  assert.equal(collectedCount(session.sim), 0, 'nothing collected on re-enter');
  const ticksAgain = playUntilCoin(session);
  assert.ok(ticksAgain > 0, 'coin collectable again on second run');
  exitToEdit(session);
  assert.deepEqual(session.game, editSnapshot);
});

test('toggleMode flips edit ⇄ play and resets each entry', () => {
  const session = newSession(makeGame());
  toggleMode(session);
  assert.equal(session.mode, 'play');
  assert.ok(session.sim);
  playUntilCoin(session);
  assert.ok((session.sim.score ?? 0) > 0 || collectedCount(session.sim) > 0);

  toggleMode(session);
  assert.equal(session.mode, 'edit');
  assert.equal(session.sim, null);
  assert.ok(hasCoin(session.game));

  toggleMode(session);
  assert.equal(session.mode, 'play');
  assert.equal(session.sim.score ?? 0, 0, 'fresh after toggle back into play');
  assert.equal(collectedCount(session.sim), 0);
});

test('enterPlay while already playing restarts fresh; exitToEdit in edit is safe', () => {
  const session = newSession(makeGame());
  exitToEdit(session); // already editing: no crash, stays edit
  assert.equal(session.mode, 'edit');

  enterPlay(session);
  playUntilCoin(session);
  assert.ok((session.sim.score ?? 0) > 0 || collectedCount(session.sim) > 0);
  const firstSim = session.sim;

  enterPlay(session); // restart
  assert.equal(session.mode, 'play');
  assert.notEqual(session.sim, firstSim, 'new sim instance');
  assert.equal(session.sim.score ?? 0, 0);
  assert.equal(collectedCount(session.sim), 0);
  assert.ok(hasCoin(session.game), 'edit coin untouched throughout');
});
