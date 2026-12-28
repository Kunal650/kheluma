import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createInputState, keyToAction, attachKeyboard, replayInputs } from '../src/input.js';
import { createSim, stepSim } from '../src/sim.js';

function makeGame() {
  const width = 16;
  const height = 8;
  const solid = new Array(width * height).fill(0);
  for (let x = 0; x < width; x++) solid[7 * width + x] = 1;
  return {
    version: 1,
    name: 'fixture',
    tileSize: 32,
    width,
    height,
    layers: {
      background: new Array(width * height).fill(0),
      solid,
      foreground: new Array(width * height).fill(0),
    },
    entities: [
      { id: 'start', type: 'start', x: 1, y: 6 },
      { id: 'c1', type: 'coin', x: 5, y: 6 },
    ],
  };
}

function keyEvent(type, code) {
  const event = new Event(type, { cancelable: true });
  event.code = code;
  return event;
}

test('keyToAction maps game keys and rejects others', () => {
  assert.equal(keyToAction('ArrowLeft'), 'left');
  assert.equal(keyToAction('KeyA'), 'left');
  assert.equal(keyToAction('ArrowRight'), 'right');
  assert.equal(keyToAction('KeyD'), 'right');
  assert.equal(keyToAction('ArrowUp'), 'jump');
  assert.equal(keyToAction('KeyW'), 'jump');
  assert.equal(keyToAction('Space'), 'jump');
  assert.equal(keyToAction('ArrowDown'), null);
  assert.equal(keyToAction('KeyS'), null);
  assert.equal(keyToAction('Enter'), null);
  assert.equal(keyToAction(undefined), null);
});

test('createInputState starts with nothing held', () => {
  assert.deepEqual(createInputState(), { left: false, right: false, jump: false });
});

test('attachKeyboard updates state, preventDefaults game keys, detach stops it', () => {
  const target = new EventTarget();
  const state = createInputState();
  const detach = attachKeyboard(target, state);

  const down = keyEvent('keydown', 'ArrowRight');
  target.dispatchEvent(down);
  assert.equal(state.right, true);
  assert.equal(down.defaultPrevented, true);

  const jumpDown = keyEvent('keydown', 'Space');
  target.dispatchEvent(jumpDown);
  assert.equal(state.jump, true);
  assert.equal(jumpDown.defaultPrevented, true);

  const other = keyEvent('keydown', 'KeyP');
  target.dispatchEvent(other);
  assert.equal(other.defaultPrevented, false);
  assert.deepEqual(state, { left: false, right: true, jump: true });

  target.dispatchEvent(keyEvent('keyup', 'ArrowRight'));
  assert.equal(state.right, false);
  assert.equal(state.jump, true);

  detach();
  target.dispatchEvent(keyEvent('keydown', 'ArrowLeft'));
  target.dispatchEvent(keyEvent('keyup', 'Space'));
  assert.deepEqual(state, { left: false, right: false, jump: true },
    'no state changes after detach');
});

test('a held key stays held across sim steps until keyup', () => {
  const target = new EventTarget();
  const input = createInputState();
  const detach = attachKeyboard(target, input);
  const sim = createSim(makeGame());
  for (let i = 0; i < 5; i++) stepSim(sim, input); // settle

  target.dispatchEvent(keyEvent('keydown', 'KeyD'));
  let lastX = sim.player.x;
  for (let i = 0; i < 30; i++) {
    stepSim(sim, input);
    assert.ok(sim.player.x > lastX, `player should keep moving right at step ${i}`);
    lastX = sim.player.x;
  }

  target.dispatchEvent(keyEvent('keyup', 'KeyD'));
  const stoppedX = sim.player.x;
  for (let i = 0; i < 10; i++) stepSim(sim, input);
  assert.equal(sim.player.x, stoppedX);
  detach();
});

test('scripted replay hash is stable and input-sensitive', () => {
  const game = makeGame();
  const script = [];
  for (let i = 0; i < 240; i++) {
    script.push({ left: i >= 160, right: i < 120, jump: i % 50 < 25 });
  }
  const first = replayInputs(game, script);
  const second = replayInputs(game, script);
  assert.equal(first.hash, second.hash);
  assert.equal(first.state.tick, script.length);
  assert.equal(first.state.score, 1, 'replay should collect the coin on the way');

  const idle = replayInputs(game, script.map(() => ({ left: false, right: false, jump: false })));
  assert.notEqual(first.hash, idle.hash);
});
