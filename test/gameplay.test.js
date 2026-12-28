import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createSim, stepSim, simHash } from '../src/sim.js';
import { createEmptyGame } from '../src/schema.js';

const TS = 32;

// Build a small fixture game. `tiles` is a list of [tx, ty, tileId].
function makeGame({ width = 16, height = 8, tiles = [], entities = [], settings } = {}) {
  const solid = new Array(width * height).fill(0);
  for (const [tx, ty, id] of tiles) solid[ty * width + tx] = id;
  const game = {
    version: 1,
    name: 'gameplay-fixture',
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
  if (settings !== undefined) game.settings = settings;
  return game;
}

const floorRow = (y = 7, x0 = 0, x1 = 15, id = 1) => {
  const tiles = [];
  for (let x = x0; x <= x1; x++) tiles.push([x, y, id]);
  return tiles;
};

const start = (x, y) => ({ id: 'start', type: 'start', x, y });
const NONE = { left: false, right: false, jump: false };
const RIGHT = { left: false, right: true, jump: false };
const LEFT = { left: true, right: false, jump: false };
const JUMP = { left: false, right: false, jump: true };

// Run ticks, collecting every emitted event across calls.
function run(state, input, ticks, events = []) {
  for (let i = 0; i < ticks; i++) {
    stepSim(state, input);
    events.push(...state.events);
  }
  return events;
}

// Run until predicate(state) is true or maxTicks elapse; returns events.
function runUntil(state, input, predicate, maxTicks = 600, events = []) {
  for (let i = 0; i < maxTicks && !predicate(state); i++) {
    stepSim(state, input);
    events.push(...state.events);
  }
  return events;
}

const types = (events) => events.map((e) => e.type);

test('scripted playthrough: collect coin (value), reach goal, win event', () => {
  const game = makeGame({
    tiles: floorRow(),
    entities: [
      start(1, 6),
      { id: 'coin-1', type: 'coin', x: 4, y: 6, props: { value: 5 } },
      { id: 'goal', type: 'goal', x: 9, y: 6 },
    ],
  });
  const s = createSim(game);
  assert.equal(s.lives, 3, 'default lives');
  assert.equal(s.timeLeft, null, 'no timer by default');
  const events = runUntil(s, RIGHT, (st) => st.won, 300);
  assert.equal(s.won, true);
  assert.equal(s.dead, false);
  assert.equal(s.score, 5, 'coin props.value added to score');
  assert.ok(types(events).includes('coin'));
  assert.ok(types(events).includes('win'));
  // Terminal state is frozen and events clear on the next call.
  const tick = s.tick;
  stepSim(s, RIGHT);
  assert.equal(s.tick, tick);
  assert.deepEqual(s.events, []);
});

test('createEmptyGame from schema is playable to a win', () => {
  const s = createSim(createEmptyGame({ width: 12, height: 8 }));
  runUntil(s, RIGHT, (st) => st.won, 600);
  assert.equal(s.won, true);
});

test('hazard: costs a life, respawns at checkpoint keeping score, final death loses', () => {
  const game = makeGame({
    tiles: floorRow(),
    entities: [
      start(1, 6),
      { id: 'coin-1', type: 'coin', x: 2, y: 6 },
      { id: 'cp-1', type: 'checkpoint', x: 3, y: 6 },
      { id: 'spike', type: 'hazard', x: 6, y: 6 },
      { id: 'goal', type: 'goal', x: 14, y: 6 },
    ],
  });
  const s = createSim(game);
  const events = runUntil(s, RIGHT, (st) => st.lives < 3, 300);
  assert.equal(s.lives, 2);
  assert.equal(s.dead, false);
  assert.equal(s.respawnCount, 1);
  assert.equal(s.checkpointId, 'cp-1');
  assert.equal(s.score, 1, 'collected coin/score kept after respawn');
  // Respawned bottom-aligned in the checkpoint tile.
  assert.equal(s.player.x, 3 * TS + 4);
  assert.equal(s.player.y + s.player.h, 7 * TS);
  assert.ok(types(events).includes('checkpoint'));
  assert.ok(types(events).includes('hurt'));
  assert.ok(types(events).includes('respawn'));

  // Keep running into the hazard: lives drain to a final death.
  const events2 = runUntil(s, RIGHT, (st) => st.dead, 600);
  assert.equal(s.dead, true);
  assert.equal(s.lives, 0);
  assert.equal(s.lostReason, 'lives');
  assert.equal(s.respawnCount, 2, 'two respawns, third hit is final');
  assert.ok(types(events2).includes('lose'));
});

test('falling below the map costs a life; last life lostReason is fall', () => {
  const game = makeGame({
    tiles: [],
    entities: [start(1, 1)],
    settings: { lives: 1 },
  });
  const s = createSim(game);
  const events = runUntil(s, NONE, (st) => st.dead, 300);
  assert.equal(s.dead, true);
  assert.equal(s.lostReason, 'fall');
  assert.ok(types(events).includes('lose'));
});

test('timer expiry loses with lostReason time', () => {
  const game = makeGame({
    tiles: floorRow(),
    entities: [start(1, 6), { id: 'goal', type: 'goal', x: 14, y: 6 }],
    settings: { timeLimitSec: 0.5 },
  });
  const s = createSim(game);
  assert.equal(s.timeLeft, 0.5);
  run(s, NONE, 10);
  assert.ok(s.timeLeft > 0 && s.timeLeft < 0.5, 'timeLeft counts down');
  assert.ok(s.elapsed > 0);
  const events = runUntil(s, NONE, (st) => st.dead, 120);
  assert.equal(s.dead, true);
  assert.equal(s.won, false);
  assert.equal(s.timeLeft, 0);
  assert.equal(s.lostReason, 'time');
  assert.ok(types(events).includes('lose'));
});

test('closed door blocks without a key; matching key opens it', () => {
  const door = { id: 'door-1', type: 'door', x: 6, y: 6, props: { keyId: 'gold' } };

  const noKey = createSim(makeGame({
    tiles: floorRow(),
    entities: [start(1, 6), door, { id: 'goal', type: 'goal', x: 10, y: 6 }],
  }));
  run(noKey, RIGHT, 180);
  assert.equal(noKey.player.x + noKey.player.w, 6 * TS, 'door is a solid blocker');
  assert.equal(noKey.openedDoors.size, 0);
  assert.equal(noKey.won, false);

  // Wrong keyId does not open it either.
  const wrongKey = createSim(makeGame({
    tiles: floorRow(),
    entities: [
      start(1, 6),
      { id: 'key-silver', type: 'key', x: 3, y: 6, props: { keyId: 'silver' } },
      door,
    ],
  }));
  run(wrongKey, RIGHT, 180);
  assert.ok(wrongKey.keys.has('silver'));
  assert.equal(wrongKey.openedDoors.size, 0);
  assert.equal(wrongKey.player.x + wrongKey.player.w, 6 * TS);

  const withKey = createSim(makeGame({
    tiles: floorRow(),
    entities: [
      start(1, 6),
      { id: 'key-gold', type: 'key', x: 3, y: 6, props: { keyId: 'gold' } },
      door,
      { id: 'goal', type: 'goal', x: 10, y: 6 },
    ],
  }));
  const events = runUntil(withKey, RIGHT, (st) => st.won, 300);
  assert.ok(withKey.keys.has('gold'));
  assert.ok(withKey.openedDoors.has('door-1'));
  assert.equal(withKey.won, true, 'player passed through the opened door');
  assert.ok(types(events).includes('key'));
  assert.ok(types(events).includes('doorOpen'));
});

test('door without keyId opens with any key', () => {
  const s = createSim(makeGame({
    tiles: floorRow(),
    entities: [
      start(1, 6),
      { id: 'key-1', type: 'key', x: 3, y: 6 },
      { id: 'door-1', type: 'door', x: 6, y: 6 },
      { id: 'goal', type: 'goal', x: 10, y: 6 },
    ],
  }));
  runUntil(s, RIGHT, (st) => st.won, 300);
  assert.equal(s.won, true);
  assert.ok(s.openedDoors.has('door-1'));
});

test('switch toggles its target door, once per entry', () => {
  const s = createSim(makeGame({
    tiles: floorRow(),
    entities: [
      start(1, 6),
      { id: 'switch-1', type: 'switch', x: 3, y: 6, props: { targetId: 'door-1' } },
      { id: 'door-1', type: 'door', x: 8, y: 6 },
    ],
  }));
  const events = runUntil(s, RIGHT, (st) => st.activeSwitches.has('switch-1'), 120);
  assert.ok(s.openedDoors.has('door-1'), 'switch opened target door');
  assert.ok(types(events).includes('switch'));

  // Standing on the switch does not re-toggle it every tick.
  run(s, NONE, 30);
  assert.ok(s.activeSwitches.has('switch-1'));
  assert.ok(s.openedDoors.has('door-1'));

  // Leave and step on it again: toggles back off, door closes.
  run(s, LEFT, 20);
  runUntil(s, RIGHT, (st) => !st.activeSwitches.has('switch-1'), 120);
  assert.equal(s.activeSwitches.has('switch-1'), false);
  assert.equal(s.openedDoors.has('door-1'), false, 'second press closed the door');
});

test('switch starts/stops its target moving platform', () => {
  const s = createSim(makeGame({
    tiles: floorRow(),
    entities: [
      start(1, 6),
      { id: 'switch-1', type: 'switch', x: 3, y: 6, props: { targetId: 'plat-1' } },
      { id: 'plat-1', type: 'movingPlatform', x: 8, y: 4, props: { axis: 'x', distance: 2, speed: 60 } },
    ],
  }));
  assert.equal(s.platforms[0].active, true);
  runUntil(s, RIGHT, (st) => st.activeSwitches.has('switch-1'), 120);
  assert.equal(s.platforms[0].active, false, 'switch stopped the platform');
  const stoppedX = s.platforms[0].x;
  run(s, NONE, 30);
  assert.equal(s.platforms[0].x, stoppedX, 'stopped platform does not move');
});

test('moving platform carries a standing player with no input', () => {
  const s = createSim(makeGame({
    tiles: floorRow(),
    entities: [
      start(3, 4),
      { id: 'plat-1', type: 'movingPlatform', x: 2, y: 5, props: { axis: 'x', distance: 3, speed: 60, wTiles: 3 } },
    ],
  }));
  run(s, NONE, 10); // settle onto the platform
  assert.equal(s.player.onGround, true);
  assert.equal(s.player.y + s.player.h, 5 * TS, 'standing on platform top');
  const x0 = s.player.x;
  run(s, NONE, 60); // 1 second, no input
  assert.ok(s.player.x > x0 + 40, `platform should carry player right, moved ${s.player.x - x0}px`);
  assert.equal(s.player.onGround, true);
  assert.equal(s.player.y + s.player.h, 5 * TS);
});

test('vertical moving platform carries a standing player down', () => {
  const s = createSim(makeGame({
    tiles: floorRow(),
    entities: [
      start(3, 3),
      { id: 'plat-1', type: 'movingPlatform', x: 2, y: 4, props: { axis: 'y', distance: 2, speed: 60, wTiles: 3 } },
    ],
  }));
  run(s, NONE, 10);
  assert.equal(s.player.onGround, true);
  assert.equal(s.player.y + s.player.h, s.platforms[0].y, 'standing on platform top');
  const y0 = s.player.y;
  run(s, NONE, 60);
  assert.ok(s.player.y > y0 + 40, `platform should carry player down, moved ${s.player.y - y0}px`);
  assert.equal(s.player.onGround, true);
  assert.equal(s.player.y + s.player.h, s.platforms[0].y);
});

test('one-way tiles still work: jump up through, land on top', () => {
  const s = createSim(makeGame({
    tiles: [...floorRow(), ...floorRow(5, 3, 8, 2)],
    entities: [start(5, 6)],
  }));
  run(s, NONE, 5);
  let roseAbove = false;
  for (let i = 0; i < 120; i++) {
    stepSim(s, JUMP);
    if (s.player.y + s.player.h < 5 * TS) roseAbove = true;
  }
  assert.equal(roseAbove, true);
  assert.equal(s.player.onGround, true);
  assert.equal(s.player.y + s.player.h, 5 * TS);
});

test('enemy patrol is deterministic: two runs, same positions and hash', () => {
  const game = makeGame({
    tiles: floorRow(),
    entities: [
      start(1, 6),
      { id: 'enemy-1', type: 'enemy', x: 9, y: 6, props: { behaviour: 'patrol', range: 2, speed: 60 } },
    ],
  });
  const play = () => {
    const s = createSim(game);
    run(s, NONE, 180);
    return s;
  };
  const a = play();
  const b = play();
  assert.equal(a.enemies[0].alive, true);
  assert.notEqual(a.enemies[0].x, a.enemies[0].originX, 'enemy actually patrolled');
  assert.ok(Math.abs(a.enemies[0].x - a.enemies[0].originX) <= 2 * TS, 'within patrol range');
  assert.equal(a.enemies[0].x, b.enemies[0].x);
  assert.equal(simHash(a), simHash(b));
});

test('chase enemy moves toward the player', () => {
  const s = createSim(makeGame({
    tiles: floorRow(),
    entities: [
      start(3, 6),
      { id: 'enemy-1', type: 'enemy', x: 7, y: 6, props: { behaviour: 'chase', range: 5, speed: 60 } },
    ],
  }));
  const x0 = s.enemies[0].x;
  run(s, NONE, 30); // player idle to the left of the enemy
  assert.ok(s.enemies[0].x < x0 - 20, `chase enemy should move left toward player, ${x0} -> ${s.enemies[0].x}`);
  assert.equal(s.enemies[0].dir, -1);
  assert.equal(s.lives, 3, 'has not reached the player yet');
});

test('stomp defeats the enemy and bounces the player', () => {
  const s = createSim(makeGame({
    tiles: floorRow(),
    entities: [
      start(5, 3),
      { id: 'enemy-1', type: 'enemy', x: 5, y: 6, props: { behaviour: 'patrol', range: 0, speed: 0 } },
    ],
  }));
  let bounceVy = null;
  const events = [];
  for (let i = 0; i < 120 && s.enemies[0].alive; i++) {
    stepSim(s, NONE);
    events.push(...s.events);
    if (!s.enemies[0].alive) bounceVy = s.player.vy;
  }
  assert.equal(s.enemies[0].alive, false);
  assert.ok(bounceVy !== null && bounceVy < 0, `player should bounce up, vy=${bounceVy}`);
  assert.equal(s.lives, 3, 'stomp costs no life');
  assert.ok(types(events).includes('enemyStomp'));
});

test('enemy side touch hurts: life lost, respawn, brief invulnerability', () => {
  const s = createSim(makeGame({
    tiles: floorRow(),
    entities: [
      start(1, 6),
      { id: 'enemy-1', type: 'enemy', x: 6, y: 6, props: { behaviour: 'patrol', range: 0, speed: 0 } },
    ],
  }));
  const events = runUntil(s, RIGHT, (st) => st.lives < 3, 180);
  assert.equal(s.lives, 2);
  assert.equal(s.dead, false);
  assert.equal(s.respawnCount, 1);
  assert.equal(s.player.x, s.spawn.x, 'respawned at spawn (no checkpoint)');
  assert.ok(s.player.invuln > 0, 'invulnerable briefly after respawn');
  assert.ok(types(events).includes('hurt'));
  assert.ok(types(events).includes('respawn'));
});

test('signboard event fires once per entry, not every tick', () => {
  const s = createSim(makeGame({
    tiles: floorRow(),
    entities: [
      start(1, 6),
      { id: 'board-1', type: 'signboard', x: 3, y: 6, props: { textHi: 'आगे बढ़ो' } },
    ],
  }));
  const events = runUntil(s, RIGHT, (st) => types(st.events).includes('signboard'), 120);
  assert.equal(events.filter((e) => e.type === 'signboard').length, 1);
  assert.equal(events.find((e) => e.type === 'signboard').id, 'board-1');
  const standing = run(s, NONE, 30);
  assert.equal(standing.filter((e) => e.type === 'signboard').length, 0, 'no repeat while standing');
  run(s, LEFT, 20); // leave
  const reentry = runUntil(s, RIGHT, (st) => types(st.events).includes('signboard'), 120);
  assert.equal(reentry.filter((e) => e.type === 'signboard').length, 1, 'fires again on re-entry');
});
