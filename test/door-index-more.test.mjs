// Wave 35 Task 236: door tile-cell index ke aur kinare — ek cell
// mein kai darwaze, door add/remove, key/switch/rule se khulna,
// band darwaza har disha se block, simHash determinism, bade map
// perf budget. Wave 34 (Task 234) ka index spread darwazon par
// tez tha; yahan stacked (editor ek tile par stack deta hai) aur
// rule raaste ki jaanch hai.
//
// Teen asal bug mile aur fix hue:
// 1. Perf: 999 darwaze ek hi cell mein stacked + saare khule +
//    999 enemy paas se guzrein to har clamp query cell ke 999
//    darwaze scan karti thi (~550 ms/tick naapa, 30 ticks 15.9s).
//    Ab index mein har geometry ka ek representative hai (ids +
//    closedCount, openedDoors ke version par refresh) — wahi
//    scenario ~2.7 ms/tick, simHash pehle wala hi.
// 2. Rule closeDoor player ke doorway mein hote hue darwaza band
//    kar deta tha (switch wala pending-hold bypass): player
//    darwaze ke upar pop ya side mein teleport-eject hota tha.
//    Ab rule close bhi pending rehta hai; rule openDoor pending
//    close cancel karta hai (pehle khula darwaza baad mein band
//    ho jata tha).
// 3. state.game.entities mein mid-sim door add/remove index ko
//    nahi dikhta tha (checkEntities live padhta hai, cache nahi):
//    naya darwaza key se khul sakta tha par block kabhi nahi
//    karta, hata hua darwaza hamesha block karta. Ab entities
//    ref/length badalne par rects+index dobara bante hain.
// Poora naap + honest limits: docs/DOOR-INDEX-WAVE35.md.
// Real phone: UNTESTED (Node numbers only, VM throttled/noisy —
// budgets generous hain, order-of-magnitude regression ke liye).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSim, stepSim, simHash } from '../src/sim.js';
import { createRuleEngine } from '../src/rules.js';
import { createEditor, placeEntity, removeEntity, undo } from '../src/editor.js';
import { validateGame, MAX_ENTITIES } from '../src/schema.js';

const TS = 32;
const NONE = {};
const RIGHT = { right: true };
const LEFT = { left: true };

function makeGame(entities, { width = 20, height = 8, floorY = 7 } = {}) {
  const solid = new Array(width * height).fill(0);
  for (let x = 0; x < width; x++) solid[floorY * width + x] = 1;
  return {
    version: 1,
    name: 'door-index-fixture',
    tileSize: TS,
    width,
    height,
    layers: {
      background: new Array(width * height).fill(0),
      solid,
      foreground: new Array(width * height).fill(0),
    },
    entities,
    settings: { lives: 99 },
  };
}

const start = (x, y) => ({ id: 'start', type: 'start', x, y });
const goal = (x, y) => ({ id: 'goal', type: 'goal', x, y });
const door = (id, x, y, props) =>
  props ? { id, type: 'door', x, y, props } : { id, type: 'door', x, y };

function run(state, input, ticks, events = []) {
  for (let i = 0; i < ticks; i++) {
    stepSim(state, input);
    events.push(...state.events);
  }
  return events;
}

function runUntil(state, input, predicate, maxTicks = 600, events = []) {
  for (let i = 0; i < maxTicks && !predicate(state); i++) {
    stepSim(state, input);
    events.push(...state.events);
  }
  return events;
}

// --- Ek cell, kai darwaze -------------------------------------------

test('same cell teen darwaze, alag keyId: do khule phir bhi teesra block', () => {
  const s = createSim(
    makeGame([
      start(1, 6),
      { id: 'key-gold', type: 'key', x: 3, y: 6, props: { keyId: 'gold' } },
      { id: 'key-silver', type: 'key', x: 4, y: 6, props: { keyId: 'silver' } },
      door('door-gold', 8, 6, { keyId: 'gold' }),
      door('door-silver', 8, 6, { keyId: 'silver' }),
      door('door-bronze', 8, 6, { keyId: 'bronze' }),
      goal(15, 6),
    ])
  );
  const events = run(s, RIGHT, 300);
  assert.deepEqual([...s.openedDoors].sort(), ['door-gold', 'door-silver']);
  assert.equal(s.player.x + s.player.w, 8 * TS, 'bronze darwaza ab bhi band, exact face');
  assert.equal(s.won, false);
  const opens = events.filter((e) => e.type === 'doorOpen').map((e) => e.id);
  assert.deepEqual(opens.sort(), ['door-gold', 'door-silver'], 'bronze ka doorOpen nahi');
});

test('same cell same keyId: ek chaabi dono kholti hai, raasta khul gaya', () => {
  const s = createSim(
    makeGame([
      start(1, 6),
      { id: 'key-gold', type: 'key', x: 3, y: 6, props: { keyId: 'gold' } },
      door('door-a', 8, 6, { keyId: 'gold' }),
      door('door-b', 8, 6, { keyId: 'gold' }),
      goal(15, 6),
    ])
  );
  const events = runUntil(s, RIGHT, (st) => st.won, 300);
  assert.equal(s.won, true);
  assert.deepEqual([...s.openedDoors].sort(), ['door-a', 'door-b']);
  const opens = events.filter((e) => e.type === 'doorOpen').map((e) => e.id);
  assert.deepEqual(opens.sort(), ['door-a', 'door-b'], 'dono ke doorOpen event');
});

test('same cell: switch ek khole to doosra block, chaabi doosra khole to pass', () => {
  const s = createSim(
    makeGame([
      start(1, 6),
      { id: 'sw-1', type: 'switch', x: 3, y: 6, props: { targetId: 'door-sw' } },
      { id: 'key-gold', type: 'key', x: 12, y: 6, props: { keyId: 'gold' } },
      door('door-sw', 8, 6),
      door('door-key', 8, 6, { keyId: 'gold' }),
      goal(15, 6),
    ])
  );
  run(s, RIGHT, 300);
  assert.ok(s.openedDoors.has('door-sw'), 'switch ne apna darwaza khola');
  assert.equal(s.openedDoors.has('door-key'), false);
  assert.equal(s.player.x + s.player.w, 8 * TS, 'chaabi wala ab bhi block');
  assert.equal(s.won, false);
});

test('stacked darwaze index mein ek representative, ids saare', () => {
  const s = createSim(
    makeGame([
      start(1, 6),
      door('door-a', 8, 6),
      door('door-b', 8, 6),
      door('door-c', 8, 6),
      door('door-far', 14, 6),
      goal(17, 6),
    ])
  );
  stepSim(s, RIGHT);
  assert.equal(s._doorRects.length, 4);
  assert.equal(s._doorReps.length, 2, 'do geometry = do representative');
  const stacked = s._doorReps.find((r) => r.x === 8 * TS);
  assert.deepEqual(stacked.ids, ['door-a', 'door-b', 'door-c']);
  assert.equal(stacked.closedCount, 3);
  s.openedDoors.add('door-b');
  stepSim(s, NONE);
  assert.equal(stacked.closedCount, 2, 'version badla to count refresh');
});

// --- Band darwaza har disha se block --------------------------------

test('band darwaza: left se bhi exact face par block', () => {
  const s = createSim(
    makeGame([start(12, 6), door('door-1', 8, 6), goal(2, 6)])
  );
  run(s, LEFT, 300);
  assert.equal(s.player.x, 9 * TS, 'darwaze ke right face par ruka');
  assert.equal(s.won, false);
});

test('band darwaze ke upar land, rule openDoor par neeche girta hai', () => {
  const s = createSim(
    makeGame([start(8, 2), door('door-1', 8, 6), goal(15, 6)])
  );
  run(s, NONE, 120);
  assert.equal(s.player.y, 6 * TS - s.player.h, 'darwaze ke upar khada');
  assert.equal(s.player.onGround, true);
  const engine = createRuleEngine([
    { id: 'op', when: { event: 'coinCollected' }, then: { action: 'openDoor', doorId: 'door-1' } },
  ]);
  engine.fire('coinCollected', { coins: 1 }, s);
  run(s, NONE, 120);
  assert.equal(s.player.y, 7 * TS - s.player.h, 'darwaza khula to floor par gira');
  assert.equal(s.player.onGround, true);
});

test('jump mein sir band darwaze ke neeche takraata hai, paar nahi', () => {
  const s = createSim(
    makeGame([start(8, 6), door('door-1', 8, 4), goal(15, 6)])
  );
  run(s, NONE, 30);
  let minY = s.player.y;
  for (let i = 0; i < 90; i++) {
    stepSim(s, { jump: i < 40 });
    minY = Math.min(minY, s.player.y);
  }
  assert.equal(minY, 5 * TS, 'sir darwaze ke bottom (y=5 tile) par ruka');
  assert.equal(s.player.y, 7 * TS - s.player.h, 'wapas floor par');
});

test('patrol enemy stacked band darwazon se takra kar mudta hai', () => {
  const s = createSim(
    makeGame([
      start(1, 6),
      door('door-a', 10, 6),
      door('door-b', 10, 6),
      { id: 'e1', type: 'enemy', x: 7, y: 6, props: { variant: 'normal', range: 6, speed: 90 } },
      goal(17, 6),
    ])
  );
  let maxRight = 0;
  let turned = false;
  for (let i = 0; i < 600; i++) {
    stepSim(s, NONE);
    const e = s.enemies[0];
    maxRight = Math.max(maxRight, e.x + e.w);
    if (e.dir === -1 && e.x < 9 * TS) turned = true;
  }
  assert.ok(maxRight <= 10 * TS, `enemy darwaza paar nahi gaya (maxRight ${maxRight})`);
  assert.equal(turned, true, 'takra kar peeche muda');
  assert.equal(s.openedDoors.size, 0, 'enemy darwaza nahi kholta');
});

test('spawn band darwaze ke andar: upar khada hota hai, chal kar utar sakta hai', () => {
  // Editor start+door ek tile par stack deta hai. Pin vyavhaar:
  // idle par player darwaze ke upar settle hota hai (embed/crush
  // nahi), phir chal kar doosri taraf floor par utar sakta hai.
  const s = createSim(makeGame([start(8, 6), door('door-1', 8, 6), goal(15, 6)]));
  run(s, NONE, 30);
  assert.equal(s.player.y, 6 * TS - s.player.h);
  assert.equal(s.player.onGround, true);
  run(s, RIGHT, 180);
  assert.ok(s.player.x > 9 * TS, 'darwaze ke paar utar gaya');
  assert.equal(s.player.y, 7 * TS - s.player.h);
});

// --- Key / switch / rule se khulna ----------------------------------

test('chaabi paas aane par hi kholti hai, door se pehle nahi', () => {
  const s = createSim(
    makeGame([
      start(1, 6),
      { id: 'key-gold', type: 'key', x: 3, y: 6, props: { keyId: 'gold' } },
      door('door-1', 12, 6, { keyId: 'gold' }),
      goal(16, 6),
    ])
  );
  runUntil(s, RIGHT, (st) => st.keys.has('gold'), 120);
  run(s, RIGHT, 30);
  assert.equal(s.openedDoors.size, 0, 'chaabi hai par darwaza door hai — band');
  let openedAtRightEdge = null;
  for (let i = 0; i < 300 && openedAtRightEdge === null; i++) {
    stepSim(s, RIGHT);
    if (s.openedDoors.has('door-1')) openedAtRightEdge = s.player.x + s.player.w;
  }
  assert.ok(openedAtRightEdge !== null, 'paas aate hi khula');
  assert.ok(
    openedAtRightEdge > 12 * TS - 12 && openedAtRightEdge <= 12 * TS,
    `reach ke andar khula (rightEdge ${openedAtRightEdge})`
  );
});

test('rule openDoor coin par: bina chaabi darwaza khulta hai, jeet', () => {
  const game = makeGame([
    start(1, 6),
    { id: 'coin-1', type: 'coin', x: 4, y: 6 },
    door('door-1', 8, 6, { keyId: 'gold' }),
    goal(13, 6),
  ]);
  game.rules = [
    { id: 'r1', when: { event: 'coinCollected', count: 1 }, then: { action: 'openDoor', doorId: 'door-1' } },
  ];
  assert.equal(validateGame(game).ok, true);
  const s = createSim(game);
  const engine = createRuleEngine(game.rules);
  let coins = 0;
  for (let i = 0; i < 400 && !s.won; i++) {
    stepSim(s, RIGHT);
    for (const e of s.events) {
      if (e.type === 'coin') {
        coins += 1;
        engine.fire('coinCollected', { coins }, s);
      }
    }
  }
  assert.equal(s.won, true);
  assert.ok(s.openedDoors.has('door-1'));
});

test('rule closeDoor doorway mein: pending hold, pop/eject nahi, hat-te hi band', () => {
  const s = createSim(
    makeGame([start(1, 6), door('door-1', 5, 6), goal(15, 6)])
  );
  s.openedDoors.add('door-1');
  run(s, RIGHT, 35);
  assert.ok(
    s.player.x < 6 * TS && s.player.x + s.player.w > 5 * TS,
    'player doorway mein hai'
  );
  const engine = createRuleEngine([
    { id: 'shut', when: { event: 'switchPressed' }, then: { action: 'closeDoor', doorId: 'door-1' } },
  ]);
  engine.fire('switchPressed', {}, s);
  assert.ok(s.openedDoors.has('door-1'), 'band hona pending — darwaza khula rakha');
  assert.ok(s._pendingDoorCloses.has('door-1'));
  const xInDoorway = s.player.x;
  run(s, NONE, 30);
  assert.equal(s.player.x, xInDoorway, 'idle par teleport-eject nahi');
  assert.equal(s.player.y, 7 * TS - s.player.h, 'darwaze ke upar pop nahi, floor par hai');
  assert.ok(s.openedDoors.has('door-1'), 'doorway mein khade rehne par held');
  runUntil(s, RIGHT, (st) => st.player.x >= 6 * TS, 300);
  run(s, NONE, 5);
  assert.equal(s.openedDoors.has('door-1'), false, 'hat-te hi band');
  assert.equal(s._pendingDoorCloses.size, 0);
  run(s, LEFT, 180);
  assert.equal(s.player.x, 6 * TS, 'band darwaza phir block karta hai');
});

test('rule openDoor pending close cancel karta hai', () => {
  const s = createSim(
    makeGame([
      start(1, 6),
      { id: 'sw-1', type: 'switch', x: 5, y: 6, props: { targetId: 'door-1' } },
      door('door-1', 5, 6),
      goal(15, 6),
    ])
  );
  s.openedDoors.add('door-1');
  run(s, RIGHT, 35); // switch doorway mein: close pending
  assert.ok(s._pendingDoorCloses.has('door-1'), 'switch se close pending');
  const engine = createRuleEngine([
    { id: 'op', when: { event: 'coinCollected' }, then: { action: 'openDoor', doorId: 'door-1' } },
  ]);
  engine.fire('coinCollected', { coins: 1 }, s);
  assert.equal(s._pendingDoorCloses.size, 0, 'rule open ne pending cancel kiya');
  run(s, RIGHT, 180);
  assert.ok(s.openedDoors.has('door-1'), 'hatne ke baad bhi khula raha');
});

test('rule closeDoor doorway se door: turant band, plain state par bhi', () => {
  const s = createSim(
    makeGame([start(1, 6), door('door-1', 8, 6), goal(15, 6)])
  );
  s.openedDoors.add('door-1');
  const engine = createRuleEngine([
    { id: 'shut', when: { event: 'switchPressed' }, then: { action: 'closeDoor', doorId: 'door-1' } },
  ]);
  engine.fire('switchPressed', {}, s);
  assert.equal(s.openedDoors.has('door-1'), false, 'player door hai — turant band');
  assert.equal(s._pendingDoorCloses.size, 0);
  run(s, RIGHT, 300);
  assert.equal(s.player.x + s.player.w, 8 * TS);
  // Bina player/game wala plain state: purana vyavhaar waisa hi.
  const plain = { openedDoors: new Set(['door-1']), score: 0, lives: 3 };
  engine.fire('switchPressed', {}, plain);
  assert.equal(plain.openedDoors.has('door-1'), false);
});

// --- Door add / remove ----------------------------------------------

test('editor mein door add/remove/undo: naya sim waisa hi vyavhaar', () => {
  const ed = createEditor(makeGame([start(1, 6), goal(15, 6)]));
  const placed = placeEntity(ed, 'door', 8, 6);
  assert.ok(placed && placed.id, 'door rakha');
  const blocked = createSim(ed.game);
  run(blocked, RIGHT, 300);
  assert.equal(blocked.player.x + blocked.player.w, 8 * TS, 'naya darwaza block');
  assert.equal(blocked.won, false);

  assert.equal(removeEntity(ed, placed.id), true);
  const cleared = createSim(ed.game);
  runUntil(cleared, RIGHT, (st) => st.won, 300);
  assert.equal(cleared.won, true, 'hataya darwaza raasta nahi rokta');

  const ed2 = createEditor(makeGame([start(1, 6), goal(15, 6)]));
  placeEntity(ed2, 'door', 8, 6);
  assert.equal(undo(ed2), true);
  const undone = createSim(ed2.game);
  runUntil(undone, RIGHT, (st) => st.won, 300);
  assert.equal(undone.won, true, 'undo ke baad darwaza gaya');
});

test('original game mein baad ka add sim mein nahi aata (deep copy)', () => {
  const game = makeGame([start(1, 6), goal(15, 6)]);
  const s = createSim(game);
  game.entities.push(door('door-late', 8, 6));
  runUntil(s, RIGHT, (st) => st.won, 300);
  assert.equal(s.won, true);
});

test('mid-sim state.game mein door add block karta hai, remove hatata hai', () => {
  const s = createSim(makeGame([start(1, 6), goal(15, 6)]));
  run(s, RIGHT, 10); // index ban gaya (khaali)
  s.game.entities.push(door('door-late', 8, 6));
  run(s, RIGHT, 300);
  assert.equal(s.player.x + s.player.w, 8 * TS, 'add hua darwaza block karta hai');
  assert.equal(s.won, false);

  s.game.entities = s.game.entities.filter((e) => e.id !== 'door-late');
  runUntil(s, RIGHT, (st) => st.won, 300);
  assert.equal(s.won, true, 'remove hua darwaza block nahi karta');
});

test('mid-sim add hua darwaza chaabi se khulta bhi hai', () => {
  const s = createSim(
    makeGame([
      start(1, 6),
      { id: 'key-gold', type: 'key', x: 3, y: 6, props: { keyId: 'gold' } },
      goal(15, 6),
    ])
  );
  runUntil(s, RIGHT, (st) => st.keys.has('gold'), 120);
  s.game.entities.push(door('door-late', 8, 6, { keyId: 'gold' }));
  runUntil(s, RIGHT, (st) => st.won, 300);
  assert.ok(s.openedDoors.has('door-late'));
  assert.equal(s.won, true);
});

// --- Determinism -----------------------------------------------------

test('determinism: stacked+switch+enemy teen runs, ek hash; dt substep bhi', () => {
  const game = makeGame([
    start(1, 6),
    { id: 'sw-1', type: 'switch', x: 3, y: 6, props: { targetId: 'door-a' } },
    { id: 'key-gold', type: 'key', x: 4, y: 6, props: { keyId: 'gold' } },
    door('door-a', 8, 6),
    door('door-b', 8, 6, { keyId: 'gold' }),
    door('door-c', 11, 6, { keyId: 'silver' }),
    { id: 'e1', type: 'enemy', x: 13, y: 6, props: { variant: 'normal', range: 3, speed: 70 } },
    goal(17, 6),
  ]);
  const play = () => {
    const s = createSim(game);
    for (let i = 0; i < 420; i++) {
      stepSim(s, { left: i >= 300, right: i < 300, jump: i % 60 < 12 });
    }
    return s;
  };
  const hashes = [play(), play(), play()].map(simHash);
  assert.equal(hashes[0], hashes[1]);
  assert.equal(hashes[1], hashes[2]);

  const a = createSim(game);
  const b = createSim(game);
  for (let i = 0; i < 210; i++) stepSim(a, RIGHT, 1 / 30);
  for (let i = 0; i < 420; i++) stepSim(b, RIGHT, 1 / 60);
  assert.equal(simHash(a), simHash(b), '1/30 substep = 2x 1/60');
});

test('determinism: darwazon ka entity order badlo, hash wahi', () => {
  const doors = [
    door('door-a', 8, 6, { keyId: 'gold' }),
    door('door-b', 8, 6, { keyId: 'gold' }),
    door('door-c', 11, 5),
    door('door-d', 11, 6),
  ];
  const rest = [
    start(1, 6),
    { id: 'key-gold', type: 'key', x: 3, y: 6, props: { keyId: 'gold' } },
    goal(16, 6),
  ];
  const play = (entities) => {
    const s = createSim(makeGame(entities));
    run(s, RIGHT, 360);
    return s;
  };
  const forward = play([...rest, ...doors]);
  const reversed = play([...rest, ...[...doors].reverse()]);
  assert.equal(simHash(forward), simHash(reversed));
  assert.deepEqual([...forward.openedDoors].sort(), [...reversed.openedDoors].sort());
});

test('determinism: door add+remove mid-run, control run se hash wahi', () => {
  const base = () =>
    makeGame([start(1, 6), door('door-1', 14, 3), goal(17, 6)]);
  const control = createSim(base());
  run(control, RIGHT, 240);

  const s = createSim(base());
  run(s, RIGHT, 60);
  s.game.entities.push(door('door-temp', 5, 2)); // raaste se door, upar
  run(s, RIGHT, 60);
  s.game.entities = s.game.entities.filter((e) => e.id !== 'door-temp');
  run(s, RIGHT, 120);
  assert.equal(s.tick, control.tick);
  assert.equal(simHash(s), simHash(control), 'index rebuild vyavhaar nahi badalta');
});

test('duplicate door id schema reject karta hai (sim tak nahi pahunchta)', () => {
  const game = makeGame([
    start(1, 6),
    door('door-1', 8, 6),
    door('door-1', 10, 6),
    goal(15, 6),
  ]);
  const result = validateGame(game);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.code === 'DUPLICATE_ID'));
});

// --- Bade map perf budget -------------------------------------------

function bigGame(entities, width, height, floorY) {
  const solid = new Array(width * height).fill(0);
  for (let x = 0; x < width; x++) solid[floorY * width + x] = 1;
  return {
    version: 1,
    name: 'door-index-big',
    tileSize: TS,
    width,
    height,
    layers: {
      background: new Array(width * height).fill(0),
      solid,
      foreground: new Array(width * height).fill(0),
    },
    entities,
    settings: { lives: 99 },
  };
}

function bench150(t, label, game, input, setup) {
  let bestMs = Infinity;
  let last;
  for (let batch = 0; batch < 2; batch++) {
    const s = createSim(game);
    if (setup) setup(s);
    const started = performance.now();
    for (let i = 0; i < 150; i++) stepSim(s, input);
    bestMs = Math.min(bestMs, performance.now() - started);
    last = s;
  }
  t.diagnostic(
    `${label}: 150 ticks min-of-2 ${bestMs.toFixed(1)}ms ` +
      `(${(bestMs / 150).toFixed(2)}ms/tick, budget 6000ms)`
  );
  // Fix se pehle all-open stacked ~550ms/tick tha (150 ticks ~82s);
  // 6s budget dono ke beech saaf hai, VM noise ke liye generous.
  assert.ok(bestMs < 6000, `${label} 150 ticks min-of-2 ${bestMs.toFixed(1)}ms over 6000ms`);
  return last;
}

test('perf: 999 darwaze ek cell stacked (band) + 999 enemy, hash pin', (t) => {
  const entities = [start(1, 14), goal(46, 14)];
  for (let i = 0; i < 999; i++) entities.push(door(`door-${i}`, 24, 14));
  for (let i = 0; i < 999; i++) {
    entities.push({ id: `enemy-${i}`, type: 'enemy', x: 23, y: 14, props: { variant: 'normal' } });
  }
  assert.equal(entities.length, MAX_ENTITIES);
  const game = bigGame(entities, 48, 16, 15);
  assert.equal(validateGame(game).ok, true);
  const probe = createSim(game);
  stepSim(probe, NONE);
  assert.equal(probe._doorReps.length, 1, '999 stacked = 1 representative');
  assert.equal(probe._doorReps[0].ids.length, 999);
  assert.equal(probe._doorReps[0].closedCount, 999);
  const s = bench150(t, 'stacked band 999door+999enemy', game, NONE);
  assert.equal(s.tick, 150);
  assert.equal(simHash(s), '9b0c9844', 'fix se pehle wala hash');
});

test('perf: 999 stacked darwaze saare khule + 999 enemy guzrein, hash pin', (t) => {
  const entities = [start(1, 14), goal(46, 14)];
  for (let i = 0; i < 999; i++) entities.push(door(`door-${i}`, 24, 14));
  for (let i = 0; i < 999; i++) {
    entities.push({ id: `enemy-${i}`, type: 'enemy', x: 23, y: 14, props: { variant: 'normal' } });
  }
  const game = bigGame(entities, 48, 16, 15);
  const s = bench150(t, 'stacked khule 999door+999enemy', game, NONE, (st) => {
    for (let i = 0; i < 999; i++) st.openedDoors.add(`door-${i}`);
  });
  assert.equal(s.tick, 150);
  // Fix se pehle bhi yahi hash tha (30 ticks par naapa), sirf
  // ~200x dheema tha — vyavhaar identical, scan gaya.
  assert.equal(simHash(s), '856c0d2c');
});

test('perf: 256x256 sabse bada map, 999 door + 999 enemy, hash pin', (t) => {
  const entities = [start(1, 254), goal(254, 254)];
  for (let i = 0; i < 999; i++) entities.push(door(`door-${i}`, i % 256, 250 - (i % 5)));
  for (let i = 0; i < 999; i++) {
    entities.push({ id: `enemy-${i}`, type: 'enemy', x: i % 256, y: 254, props: { variant: 'normal' } });
  }
  assert.equal(entities.length, MAX_ENTITIES);
  const game = bigGame(entities, 256, 256, 255);
  assert.equal(validateGame(game).ok, true);
  const s = bench150(t, '256x256 999door+999enemy', game, RIGHT);
  assert.equal(s.tick, 150);
  assert.equal(simHash(s), '39ddd88e', 'fix se pehle wala hash');
});

test('doc naap ke saath hai, UNTESTED aur zero saaf likha hai', () => {
  const doc = readFileSync(
    new URL('../docs/DOOR-INDEX-WAVE35.md', import.meta.url),
    'utf8'
  );
  assert.match(doc, /Task 236/);
  assert.match(doc, /UNTESTED/);
  assert.match(doc, /[Uu]sers 0/);
  assert.match(doc, /₹0/);
});
