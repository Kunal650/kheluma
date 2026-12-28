import { test } from 'node:test';
import assert from 'node:assert/strict';

import { PHYSICS, createSim, stepSim, simHash } from '../src/sim.js';

const TS = 32;

// Build a small fixture game. `tiles` is a list of [tx, ty, tileId].
function makeGame({ width = 12, height = 8, tiles = [], entities = [] } = {}) {
  const solid = new Array(width * height).fill(0);
  for (const [tx, ty, id] of tiles) solid[ty * width + tx] = id;
  return {
    version: 1,
    name: 'fixture',
    tileSize: TS,
    width,
    height,
    layers: {
      background: new Array(width * height).fill(0),
      solid,
      foreground: new Array(width * height).fill(0),
    },
    entities,
  };
}

const floorRow = (y, x0 = 0, x1 = 11, id = 1) => {
  const tiles = [];
  for (let x = x0; x <= x1; x++) tiles.push([x, y, id]);
  return tiles;
};

const start = (x, y) => ({ id: 'start', type: 'start', x, y });
const NONE = { left: false, right: false, jump: false };
const RIGHT = { left: false, right: true, jump: false };
const LEFT = { left: true, right: false, jump: false };
const JUMP = { left: false, right: false, jump: true };

function run(state, input, ticks) {
  for (let i = 0; i < ticks; i++) stepSim(state, input);
  return state;
}

test('player falls and lands on the floor', () => {
  const game = makeGame({ tiles: floorRow(7), entities: [start(1, 3)] });
  const s = run(createSim(game), NONE, 90);
  assert.equal(s.player.onGround, true);
  assert.equal(s.player.y + s.player.h, 7 * TS);
  assert.equal(s.player.vy, 0);
  assert.equal(s.dead, false);
});

test('spawn is bottom-aligned in the start tile; missing start throws', () => {
  const game = makeGame({ tiles: floorRow(7), entities: [start(2, 6)] });
  const s = createSim(game);
  assert.equal(s.player.w, 24);
  assert.equal(s.player.h, 28);
  assert.equal(s.player.y + s.player.h, 7 * TS);
  assert.deepEqual(s.spawn, { x: s.player.x, y: s.player.y });

  const noStart = makeGame({ tiles: floorRow(7), entities: [] });
  assert.throws(() => createSim(noStart), (err) => err.name === 'MissingStartError');
});

test('createSim deep-copies the game', () => {
  const game = makeGame({ tiles: floorRow(7), entities: [start(1, 6)] });
  const s = createSim(game);
  game.layers.solid.fill(0); // wiping the original floor must not affect the sim
  game.entities.length = 0;
  run(s, NONE, 30);
  assert.equal(s.player.onGround, true);
  assert.equal(s.player.y + s.player.h, 7 * TS);
});

test('wall stops horizontal movement', () => {
  const wall = [];
  for (let y = 0; y < 7; y++) wall.push([6, y, 1]);
  const game = makeGame({ tiles: [...floorRow(7), ...wall], entities: [start(1, 6)] });
  const s = run(createSim(game), RIGHT, 180);
  assert.equal(s.player.x + s.player.w, 6 * TS);
  assert.equal(s.player.vx, 0);
  assert.equal(s.player.facing, 1);
});

test('ceiling stops a jump', () => {
  // Ceiling at row 3 (bottom edge y=128); an unobstructed jump would go higher.
  const game = makeGame({
    tiles: [...floorRow(7), ...floorRow(3)],
    entities: [start(1, 6)],
  });
  const s = createSim(game);
  run(s, NONE, 5); // settle
  let minY = Infinity;
  for (let i = 0; i < 90; i++) {
    stepSim(s, JUMP);
    minY = Math.min(minY, s.player.y);
  }
  assert.ok(minY >= 4 * TS, `head should stop at ceiling bottom, minY=${minY}`);
  assert.ok(Math.abs(minY - 4 * TS) < 1, `minY should touch ceiling, got ${minY}`);
});

test('one-way platform: land from above', () => {
  const game = makeGame({
    tiles: [...floorRow(7), ...floorRow(5, 3, 8, 2)],
    entities: [start(5, 2)],
  });
  const s = run(createSim(game), NONE, 90);
  assert.equal(s.player.onGround, true);
  assert.equal(s.player.y + s.player.h, 5 * TS);
});

test('one-way platform: jump up through it from below, then land on it', () => {
  const game = makeGame({
    tiles: [...floorRow(7), ...floorRow(5, 3, 8, 2)],
    entities: [start(5, 6)],
  });
  const s = createSim(game);
  run(s, NONE, 5); // settle on floor
  let roseAbovePlatform = false;
  for (let i = 0; i < 120; i++) {
    stepSim(s, JUMP);
    if (s.player.y + s.player.h < 5 * TS) roseAbovePlatform = true;
  }
  assert.equal(roseAbovePlatform, true, 'player should pass up through the platform');
  assert.equal(s.player.onGround, true);
  assert.equal(s.player.y + s.player.h, 5 * TS, 'player should land on the platform');
});

test('coyote time: jump works shortly after leaving a ledge', () => {
  // Floor only under x=0..5; run right off the edge, wait a few ticks, jump.
  const game = makeGame({ tiles: floorRow(7, 0, 5), entities: [start(3, 6)] });
  const s = createSim(game);
  run(s, NONE, 5); // settle
  let guard = 0;
  while (s.player.onGround && guard++ < 300) stepSim(s, RIGHT);
  assert.equal(s.player.onGround, false, 'player should have left the ledge');
  run(s, RIGHT, 3); // ~0.05s airborne, inside the 0.10s coyote window
  stepSim(s, { left: false, right: true, jump: true });
  assert.ok(s.player.vy < 0, `coyote jump should launch upward, vy=${s.player.vy}`);
});

test('coyote time expires: no jump long after leaving a ledge', () => {
  const game = makeGame({ tiles: floorRow(7, 0, 5), entities: [start(3, 6)] });
  const s = createSim(game);
  run(s, NONE, 5);
  let guard = 0;
  while (s.player.onGround && guard++ < 300) stepSim(s, RIGHT);
  run(s, RIGHT, 20); // well past the coyote window
  stepSim(s, { left: false, right: true, jump: true });
  assert.ok(s.player.vy > 0, 'player should keep falling');
});

test('jump buffer: pressing slightly before landing jumps on landing', () => {
  const game = makeGame({ tiles: floorRow(7), entities: [start(1, 1)] });

  // Probe: how many ticks until the falling player lands?
  const probe = createSim(game);
  let landTick = 0;
  while (!probe.player.onGround && landTick < 300) {
    stepSim(probe, NONE);
    landTick++;
  }
  assert.ok(landTick > 10, 'fixture should give a real fall');

  const s = createSim(game);
  run(s, NONE, landTick - 4); // still airborne
  assert.equal(s.player.onGround, false);
  // Press (and hold) jump a few ticks before touchdown.
  let jumped = false;
  for (let i = 0; i < 12; i++) {
    stepSim(s, JUMP);
    if (s.player.vy < 0) jumped = true;
  }
  assert.equal(jumped, true, 'buffered press should jump right after landing');
});

test('variable jump height: tap is lower than held', () => {
  const game = makeGame({ tiles: floorRow(7), entities: [start(1, 6)] });

  const apex = (script) => {
    const s = createSim(game);
    run(s, NONE, 5);
    let minY = s.player.y;
    for (const input of script) {
      stepSim(s, input);
      minY = Math.min(minY, s.player.y);
    }
    return minY;
  };

  const held = apex(new Array(90).fill(JUMP));
  const tapped = apex([JUMP, ...new Array(89).fill(NONE)]);
  assert.ok(tapped > held + 20, `tap apex y=${tapped} should be well below held apex y=${held}`);
});

test('deterministic replay: same inputs same hash, different inputs different hash', () => {
  const game = makeGame({
    tiles: floorRow(7),
    entities: [start(1, 6), { id: 'c1', type: 'coin', x: 4, y: 6 }],
  });
  const script = [];
  for (let i = 0; i < 180; i++) {
    script.push({ left: i >= 120, right: i < 90, jump: i % 45 < 20 });
  }
  const play = (inputs) => {
    const s = createSim(game);
    for (const input of inputs) stepSim(s, input);
    return simHash(s);
  };
  assert.equal(play(script), play(script));
  const other = script.map((input) => ({ ...input, right: false, left: true }));
  assert.notEqual(play(script), play(other));
});

test('large dt is substepped at the fixed rate', () => {
  const game = makeGame({ tiles: floorRow(7), entities: [start(1, 6)] });
  const a = createSim(game);
  const b = createSim(game);
  stepSim(a, RIGHT, 1 / 30);
  stepSim(b, RIGHT, PHYSICS.fixedDt);
  stepSim(b, RIGHT, PHYSICS.fixedDt);
  assert.equal(a.tick, 2);
  assert.equal(simHash(a), simHash(b));
});

test('coin is collected once, even when crossed again', () => {
  const game = makeGame({
    tiles: floorRow(7),
    entities: [start(1, 6), { id: 'coin-1', type: 'coin', x: 4, y: 6 }],
  });
  const s = createSim(game);
  run(s, RIGHT, 90);
  assert.equal(s.score, 1);
  assert.equal(s.collected.size, 1);
  run(s, LEFT, 90); // run back over the coin tile
  run(s, RIGHT, 90); // and over it again
  assert.equal(s.score, 1);
  assert.equal(s.collected.size, 1);
});

test('goal overlap wins', () => {
  const game = makeGame({
    tiles: floorRow(7),
    entities: [start(1, 6), { id: 'goal', type: 'goal', x: 5, y: 6 }],
  });
  const s = run(createSim(game), RIGHT, 180);
  assert.equal(s.won, true);
  assert.equal(s.dead, false);
});

test('hazard overlap kills', () => {
  const game = makeGame({
    tiles: floorRow(7),
    entities: [start(1, 6), { id: 'spike', type: 'hazard', x: 5, y: 6 }],
  });
  const s = run(createSim(game), RIGHT, 180);
  assert.equal(s.dead, true);
  assert.equal(s.won, false);
});

test('falling below the map kills', () => {
  const game = makeGame({ tiles: [], entities: [start(1, 1)] });
  const s = run(createSim(game), NONE, 300);
  assert.equal(s.dead, true);
});

test('solid tile variants (3-9) collide like solid', () => {
  const game = makeGame({ tiles: floorRow(7, 0, 11, 5), entities: [start(1, 3)] });
  const s = run(createSim(game), NONE, 90);
  assert.equal(s.player.onGround, true);
  assert.equal(s.player.y + s.player.h, 7 * TS);
});
