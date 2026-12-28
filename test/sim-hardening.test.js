// Wave 2 Task 35: sim hardening — enemy gravity/landing/wall-turn,
// moving-platform carry into walls/floors/doors (no embed), and
// switch-door closing on the player (hold, never crush/embed).
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createSim, stepSim, simHash } from '../src/sim.js';

const TS = 32;

function makeGame({ width = 16, height = 8, tiles = [], entities = [], settings } = {}) {
  const solid = new Array(width * height).fill(0);
  for (const [tx, ty, id] of tiles) solid[ty * width + tx] = id;
  const game = {
    version: 1,
    name: 'hardening-fixture',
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
const column = (x, y0, y1, id = 1) => {
  const tiles = [];
  for (let y = y0; y <= y1; y++) tiles.push([x, y, id]);
  return tiles;
};

const start = (x, y) => ({ id: 'start', type: 'start', x, y });
const NONE = { left: false, right: false, jump: false };
const RIGHT = { left: false, right: true, jump: false };
const LEFT = { left: true, right: false, jump: false };

function run(state, input, ticks) {
  for (let i = 0; i < ticks; i++) stepSim(state, input);
  return state;
}
function runUntil(state, input, predicate, maxTicks = 600) {
  for (let i = 0; i < maxTicks && !predicate(state); i++) stepSim(state, input);
  return state;
}

// --- Enemy gravity / landing ------------------------------------------------

test('enemy falls under gravity and lands on the floor (even at speed 0)', () => {
  const s = createSim(makeGame({
    tiles: floorRow(),
    entities: [
      start(1, 6),
      { id: 'enemy-1', type: 'enemy', x: 8, y: 2, props: { behaviour: 'patrol', range: 0, speed: 0 } },
    ],
  }));
  const y0 = s.enemies[0].y;
  run(s, NONE, 10);
  assert.ok(s.enemies[0].y > y0, 'enemy fell');
  assert.equal(s.enemies[0].onGround, false, 'still airborne mid-fall');
  run(s, NONE, 120);
  assert.equal(s.enemies[0].alive, true);
  assert.equal(s.enemies[0].y + s.enemies[0].h, 7 * TS, 'landed on floor top');
  assert.equal(s.enemies[0].onGround, true);
  assert.equal(s.enemies[0].vy, 0);
});

test('enemy lands on a one-way tile from above', () => {
  const s = createSim(makeGame({
    tiles: [...floorRow(), ...floorRow(5, 6, 10, 2)],
    entities: [
      start(1, 6),
      { id: 'enemy-1', type: 'enemy', x: 8, y: 2, props: { behaviour: 'patrol', range: 0, speed: 0 } },
    ],
  }));
  run(s, NONE, 180);
  assert.equal(s.enemies[0].y + s.enemies[0].h, 5 * TS, 'landed on one-way top');
  assert.equal(s.enemies[0].onGround, true);
});

test('patrol enemy turns at a wall instead of embedding or passing through', () => {
  const s = createSim(makeGame({
    tiles: [...floorRow(), ...column(11, 0, 6)],
    entities: [
      start(1, 6),
      { id: 'enemy-1', type: 'enemy', x: 8, y: 6, props: { behaviour: 'patrol', range: 5, speed: 60 } },
    ],
  }));
  let maxRight = 0;
  for (let i = 0; i < 600 && s.enemies[0].dir !== -1; i++) {
    stepSim(s, NONE);
    maxRight = Math.max(maxRight, s.enemies[0].x + s.enemies[0].w);
  }
  assert.equal(s.enemies[0].dir, -1, 'turned at the wall');
  assert.ok(maxRight <= 11 * TS, `never embedded in wall, maxRight=${maxRight}`);
  assert.equal(maxRight, 11 * TS, 'reached the wall face exactly');
  const xAtWall = s.enemies[0].x;
  run(s, NONE, 30);
  assert.ok(s.enemies[0].x < xAtWall - 20, 'walks away from the wall after turning');
  assert.equal(s.enemies[0].y + s.enemies[0].h, 7 * TS, 'stays grounded');
});

test('patrol enemy turns at a closed door', () => {
  const s = createSim(makeGame({
    tiles: floorRow(),
    entities: [
      start(1, 6),
      { id: 'door-1', type: 'door', x: 11, y: 6, props: { keyId: 'gold' } },
      { id: 'enemy-1', type: 'enemy', x: 8, y: 6, props: { behaviour: 'patrol', range: 5, speed: 60 } },
    ],
  }));
  let maxRight = 0;
  for (let i = 0; i < 600 && s.enemies[0].dir !== -1; i++) {
    stepSim(s, NONE);
    maxRight = Math.max(maxRight, s.enemies[0].x + s.enemies[0].w);
  }
  assert.equal(s.enemies[0].dir, -1, 'turned at the closed door');
  assert.equal(maxRight, 11 * TS, 'clamped at the door face, no embed');
  assert.equal(s.openedDoors.size, 0, 'enemy does not open doors');
});

test('patrol enemy walks off a ledge, falls, lands and keeps patrolling', () => {
  const s = createSim(makeGame({
    height: 12,
    tiles: [...floorRow(5, 5, 9), ...floorRow(11)],
    entities: [
      start(1, 10),
      { id: 'enemy-1', type: 'enemy', x: 7, y: 4, props: { behaviour: 'patrol', range: 4, speed: 60 } },
    ],
  }));
  run(s, NONE, 30);
  assert.equal(s.enemies[0].y + s.enemies[0].h, 5 * TS, 'starts on the upper ledge');
  runUntil(s, NONE, (st) => st.enemies[0].y + st.enemies[0].h === 11 * TS, 600);
  assert.equal(s.enemies[0].alive, true);
  assert.equal(s.enemies[0].onGround, true, 'landed on the lower floor');
  assert.ok(
    Math.abs(s.enemies[0].x - s.enemies[0].originX) <= 4 * TS,
    'still leashed to spawn ± range after the fall',
  );
  assert.equal(s.lives, 3, 'player untouched');
});

test('chase enemy is clamped at a wall face, never embedded', () => {
  const s = createSim(makeGame({
    tiles: [...floorRow(), ...column(6, 0, 6)],
    entities: [
      start(2, 6),
      { id: 'enemy-1', type: 'enemy', x: 9, y: 6, props: { behaviour: 'chase', range: 8, speed: 60 } },
    ],
  }));
  let minX = Infinity;
  for (let i = 0; i < 300; i++) {
    stepSim(s, NONE);
    minX = Math.min(minX, s.enemies[0].x);
  }
  assert.equal(minX, 7 * TS, 'stopped exactly at the wall face');
  assert.equal(s.enemies[0].x, 7 * TS, 'still pressed at the wall, not embedded');
  assert.equal(s.lives, 3);
});

test('enemy that falls out of the map is removed deterministically', () => {
  const s = createSim(makeGame({
    tiles: floorRow(7, 0, 4),
    entities: [
      start(1, 6),
      { id: 'enemy-1', type: 'enemy', x: 9, y: 3, props: { behaviour: 'patrol', range: 1, speed: 60 } },
    ],
  }));
  runUntil(s, NONE, (st) => !st.enemies[0].alive, 600);
  assert.equal(s.enemies[0].alive, false, 'fell past the kill plane and was removed');
  assert.equal(s.lives, 3);
});

// --- Platform carry into wall / floor / door --------------------------------

test('platform carry into a wall: player stops at the face, no embed, rides back', () => {
  const s = createSim(makeGame({
    height: 10,
    tiles: [...floorRow(9), ...column(9, 0, 8)],
    entities: [
      start(3, 6),
      { id: 'plat-1', type: 'movingPlatform', x: 2, y: 7, props: { axis: 'x', distance: 6, speed: 60, wTiles: 3 } },
    ],
  }));
  run(s, NONE, 10); // settle onto the platform
  assert.equal(s.player.y + s.player.h, 7 * TS, 'standing on the deck');
  let maxRight = 0;
  let clampedTicks = 0;
  for (let i = 0; i < 600; i++) {
    stepSim(s, NONE);
    maxRight = Math.max(maxRight, s.player.x + s.player.w);
    if (s.player.x + s.player.w === 9 * TS) clampedTicks++;
    assert.ok(s.player.x + s.player.w <= 9 * TS, 'never embedded in the wall');
    assert.equal(s.player.y + s.player.h, 7 * TS, 'stays on the deck');
  }
  assert.equal(maxRight, 9 * TS, 'carried exactly to the wall face');
  assert.ok(clampedTicks > 10, 'held at the wall while the platform slid on');
  assert.equal(s.lives, 3);
  assert.equal(s.dead, false);
});

test('platform slides out from under a wall-clamped player, who falls safely', () => {
  const s = createSim(makeGame({
    height: 10,
    tiles: [...floorRow(9), ...column(9, 0, 8)],
    entities: [
      start(3, 6),
      { id: 'plat-1', type: 'movingPlatform', x: 2, y: 7, props: { axis: 'x', distance: 8, speed: 120, wTiles: 3 } },
    ],
  }));
  run(s, NONE, 10);
  let maxRight = 0;
  for (let i = 0; i < 600 && !(s.player.onGround && s.player.y + s.player.h === 9 * TS); i++) {
    stepSim(s, NONE);
    maxRight = Math.max(maxRight, s.player.x + s.player.w);
    assert.ok(s.player.x + s.player.w <= 9 * TS, 'never embedded in the wall');
  }
  assert.equal(maxRight, 9 * TS, 'was clamped at the wall face');
  assert.equal(s.player.y + s.player.h, 9 * TS, 'fell to the floor after the deck left');
  assert.equal(s.player.onGround, true);
  assert.equal(s.lives, 3, 'no crush damage');
});

test('platform carry into a closed door: player stops at the door face', () => {
  const s = createSim(makeGame({
    height: 10,
    tiles: floorRow(9),
    entities: [
      start(3, 6),
      { id: 'door-1', type: 'door', x: 9, y: 6, props: { keyId: 'gold' } },
      { id: 'plat-1', type: 'movingPlatform', x: 2, y: 7, props: { axis: 'x', distance: 8, speed: 120, wTiles: 3 } },
    ],
  }));
  run(s, NONE, 10);
  let maxRightWhileOnDeck = 0;
  for (let i = 0; i < 300; i++) {
    stepSim(s, NONE);
    if (s.player.y + s.player.h <= 7 * TS) {
      maxRightWhileOnDeck = Math.max(maxRightWhileOnDeck, s.player.x + s.player.w);
      assert.ok(s.player.x + s.player.w <= 9 * TS, 'never embedded in the door');
    }
  }
  assert.equal(maxRightWhileOnDeck, 9 * TS, 'clamped exactly at the door face');
  assert.equal(s.openedDoors.size, 0, 'door stayed closed (no key)');
  assert.equal(s.lives, 3);
});

test('vertical platform carry down into the floor: player stops on the floor', () => {
  const s = createSim(makeGame({
    height: 10,
    tiles: floorRow(7),
    entities: [
      start(3, 4),
      { id: 'plat-1', type: 'movingPlatform', x: 2, y: 5, props: { axis: 'y', distance: 3, speed: 60, wTiles: 3 } },
    ],
  }));
  run(s, NONE, 10);
  assert.equal(s.player.onGround, true, 'standing on the descending deck');
  let maxBottom = 0;
  for (let i = 0; i < 300; i++) {
    stepSim(s, NONE);
    maxBottom = Math.max(maxBottom, s.player.y + s.player.h);
    assert.ok(s.player.y + s.player.h <= 7 * TS, 'never embedded in the floor');
  }
  assert.equal(maxBottom, 7 * TS, 'carried exactly to the floor top');
  assert.equal(s.player.y + s.player.h, 7 * TS, 'left standing on the floor');
  assert.equal(s.player.onGround, true);
  assert.equal(s.lives, 3);
});

test('vertical platform carry up into a ceiling: no crush-embed, deck passes', () => {
  const s = createSim(makeGame({
    height: 10,
    tiles: [...floorRow(9), ...floorRow(4, 0, 6)],
    entities: [
      start(10, 8),
      { id: 'plat-1', type: 'movingPlatform', x: 2, y: 5, props: { axis: 'y', distance: 2, speed: 60, wTiles: 3 } },
    ],
  }));
  run(s, NONE, 64); // deck descends to its bottom pose (top = 7*TS)
  assert.equal(s.platforms[0].y, 7 * TS);
  // Board at the bottom pose, under the ceiling row (bottom edge 5*TS).
  s.player.x = 3 * TS + 4;
  s.player.y = 7 * TS - s.player.h;
  s.player.vx = 0;
  s.player.vy = 0;
  s.player.onGround = true;
  s._standingPlatformId = 'plat-1';
  let minY = Infinity;
  for (let i = 0; i < 300; i++) {
    stepSim(s, NONE);
    minY = Math.min(minY, s.player.y);
    assert.ok(s.player.y >= 5 * TS, `head never embedded in ceiling, y=${s.player.y}`);
  }
  assert.equal(minY, 5 * TS, 'carried exactly to the ceiling face');
  assert.equal(s.player.y + s.player.h, 9 * TS, 'deck passed; player fell to the floor');
  assert.equal(s.lives, 3, 'no crush damage');
});

// --- Switch-door closing on the player --------------------------------------

function doorHoldFixture() {
  // Switch tile x=3, door tile x=4: the player can straddle both, leave
  // the switch while inside the doorway, then step back onto the switch
  // to command a close while still overlapping the door tile.
  return createSim(makeGame({
    tiles: floorRow(),
    entities: [
      start(1, 6),
      { id: 'switch-1', type: 'switch', x: 3, y: 6, props: { targetId: 'door-1' } },
      { id: 'door-1', type: 'door', x: 4, y: 6 },
    ],
  }));
}

function commandCloseWhileInDoorway(s) {
  runUntil(s, RIGHT, (st) => st.openedDoors.has('door-1'), 300);
  assert.ok(s.openedDoors.has('door-1'), 'switch opened the door');
  runUntil(s, RIGHT, (st) => st.player.x >= 4 * TS, 300); // off switch, in doorway
  runUntil(s, LEFT, (st) => !st.activeSwitches.has('switch-1'), 300); // close commanded
  assert.ok(
    s.player.x < 5 * TS && s.player.x + s.player.w > 4 * TS,
    'player still overlaps the door tile when the close is commanded',
  );
}

test('door told to close on the player holds open, then closes once clear', () => {
  const s = doorHoldFixture();
  commandCloseWhileInDoorway(s);
  assert.ok(s.openedDoors.has('door-1'), 'door held open — no crush, no embed');
  assert.ok(s._pendingDoorCloses.has('door-1'), 'close is pending');
  assert.equal(s.lives, 3);
  // Standing in the doorway keeps it held.
  run(s, NONE, 60);
  assert.ok(s.openedDoors.has('door-1'), 'still held while the player stands there');
  // Step clear: the door closes.
  runUntil(s, RIGHT, (st) => st.player.x >= 5 * TS, 300);
  run(s, NONE, 5);
  assert.equal(s.openedDoors.has('door-1'), false, 'closed after the player stepped clear');
  assert.equal(s._pendingDoorCloses.size, 0);
  // And the closed door blocks again.
  run(s, LEFT, 120);
  assert.equal(s.player.x, 5 * TS, 'closed door is a solid blocker again');
  assert.equal(s.lives, 3);
});

test('toggling the switch again cancels a held door close', () => {
  const s = doorHoldFixture();
  commandCloseWhileInDoorway(s);
  assert.ok(s._pendingDoorCloses.has('door-1'));
  // Leave the switch (still in the doorway), step back on: cancel.
  runUntil(s, RIGHT, (st) => st.player.x >= 4 * TS, 300);
  runUntil(s, LEFT, (st) => st.activeSwitches.has('switch-1'), 300);
  assert.equal(s._pendingDoorCloses.size, 0, 'pending close cancelled');
  assert.ok(s.openedDoors.has('door-1'), 'door stays open');
  runUntil(s, RIGHT, (st) => st.player.x >= 6 * TS, 300);
  run(s, NONE, 30);
  assert.ok(s.openedDoors.has('door-1'), 'no delayed close after cancellation');
});

test('hardening is deterministic: identical runs, identical hash', () => {
  const game = makeGame({
    height: 10,
    tiles: [...floorRow(9), ...column(12, 0, 8)],
    entities: [
      start(1, 8),
      { id: 'enemy-1', type: 'enemy', x: 9, y: 3, props: { behaviour: 'patrol', range: 3, speed: 70 } },
      { id: 'plat-1', type: 'movingPlatform', x: 3, y: 7, props: { axis: 'x', distance: 5, speed: 55, wTiles: 3 } },
      { id: 'switch-1', type: 'switch', x: 5, y: 8, props: { targetId: 'door-1' } },
      { id: 'door-1', type: 'door', x: 6, y: 8 },
    ],
  });
  const play = () => {
    const s = createSim(game);
    for (let i = 0; i < 360; i++) {
      stepSim(s, { left: i >= 240, right: i < 180, jump: i % 50 < 15 });
    }
    return s;
  };
  const a = play();
  const b = play();
  assert.equal(simHash(a), simHash(b));
  assert.equal(a.enemies[0].x, b.enemies[0].x);
  assert.equal(a.enemies[0].y, b.enemies[0].y);
  assert.equal(a.player.x, b.player.x);
});
