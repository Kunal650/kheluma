// Wave 36 Task 242: stacked darwazon ke aur kinare — Wave 35
// (Task 236) ke representative index ke upar key/switch/rule
// khulna-band hona, player doorway mein khada, stacked door
// remove/add mid-sim, representative badalna, simHash
// determinism, perf tick-ms cap.
//
// Teen asal bug mile aur fix hue:
// 1. Same-length swap / in-place edit index ko nahi dikhta tha:
//    ek stacked darwaza hata kar doosra jodo (same array, same
//    length) ya entity ka x/type/id badlo to ghost darwaza block
//    karta rehta tha, naya darwaza block hi nahi karta tha
//    (checkEntities live padhta hai, cache nahi). Ab stepOnce har
//    tick door entities ka exact snapshot compare karta hai.
// 2. Rule closeDoor already-closed darwaze ko player overlap par
//    khol deta tha (pending-hold bina isOpen check ke): spawn
//    stack par "band karo" se player doorway mein gir jata tha.
//    Ab pending-hold sirf khule darwaze ke liye hai.
// 3. Hata hua khula darwaza openedDoors mein ghost id chhodta
//    tha: wahi id dobara jodne par darwaza khula resurrect ho
//    jata tha, simHash mein ghost id rehta tha. Ab index rebuild
//    par ghost opened/pending id saaf hote hain.
// Hash proof: perf scenario hash fix se pehle wale hi pin hain
// (two-stack 4bd02b23, toggle f33a011c) aur Wave 35 ke pin bhi
// waisi hi hain — semantics sirf upar wale teen kinaron par badli.
// Poora naap + honest limits: docs/DOOR-STACKED-WAVE36.md.
// Real phone: UNTESTED (Node numbers only; VM throttled hai,
// per-tick spikes ~65-90ms CPU steal hain, isliye tick cap
// median par hai, max par nahi).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSim, stepSim, simHash } from '../src/sim.js';
import { createRuleEngine } from '../src/rules.js';
import { validateGame, MAX_ENTITIES } from '../src/schema.js';

const TS = 32;
const NONE = {};
const RIGHT = { right: true };
const LEFT = { left: true };

function makeGame(entities, { width = 24, height = 8, floorY = 7 } = {}) {
  const solid = new Array(width * height).fill(0);
  for (let x = 0; x < width; x++) solid[floorY * width + x] = 1;
  return {
    version: 1,
    name: 'door-stacked-fixture',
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
const rule = (action, doorId) =>
  createRuleEngine([
    { id: 'r', when: { event: 'switchPressed' }, then: { action, doorId } },
  ]);

function run(state, input, ticks, events = []) {
  for (let i = 0; i < ticks; i++) {
    stepSim(state, input);
    events.push(...state.events);
  }
  return events;
}

function runUntil(state, input, predicate, maxTicks = 600) {
  for (let i = 0; i < maxTicks && !predicate(state); i++) stepSim(state, input);
  assert.ok(predicate(state), 'runUntil predicate maxTicks mein nahi mila');
}

// --- Stacked + key / switch / rule ----------------------------------

test('stacked key: gold chaabi a+c kholti hai, silver b block; order ulta hash wahi', () => {
  const doors = [
    door('door-a', 8, 6, { keyId: 'gold' }),
    door('door-b', 8, 6, { keyId: 'silver' }),
    door('door-c', 8, 6, { keyId: 'gold' }),
  ];
  const mk = (ds) =>
    createSim(
      makeGame([
        start(1, 6),
        { id: 'key-gold', type: 'key', x: 3, y: 6, props: { keyId: 'gold' } },
        ...ds,
        goal(20, 6),
      ])
    );
  const fwd = mk(doors);
  const rev = mk([...doors].reverse());
  run(fwd, RIGHT, 300);
  run(rev, RIGHT, 300);
  assert.deepEqual([...fwd.openedDoors].sort(), ['door-a', 'door-c']);
  assert.equal(fwd.player.x + fwd.player.w, 8 * TS, 'silver b ab bhi block');
  assert.equal(fwd._doorReps.length, 1, 'teen stacked = ek representative');
  assert.equal(fwd._doorReps[0].closedCount, 1);
  assert.equal(simHash(fwd), simHash(rev), 'entity order hash nahi badalta');
});

test('stacked switch+key: switch b, chaabi a — toggle band kare to block, phir pass', () => {
  const s = createSim(
    makeGame([
      start(1, 6),
      { id: 'sw-1', type: 'switch', x: 3, y: 6, props: { targetId: 'door-b' } },
      { id: 'key-gold', type: 'key', x: 4, y: 6, props: { keyId: 'gold' } },
      door('door-a', 8, 6, { keyId: 'gold' }),
      // b silver hai: gold chaabi use nahi kholti, sirf switch.
      door('door-b', 8, 6, { keyId: 'silver' }),
      { id: 'sw-2', type: 'switch', x: 12, y: 6, props: { targetId: 'door-b' } },
      goal(20, 6),
    ])
  );
  runUntil(s, RIGHT, (st) => st.player.x > 10 * TS);
  assert.deepEqual([...s.openedDoors].sort(), ['door-a', 'door-b'], 'dono khule, paar');
  runUntil(s, RIGHT, (st) => st.player.x > 12 * TS + 8); // switch tile ke andar ruko
  assert.equal(s.openedDoors.has('door-b'), false, 'doosra switch: b band');
  assert.equal(s.openedDoors.has('door-a'), true, 'a chaabi se khula raha');
  run(s, LEFT, 300);
  assert.equal(s.player.x, 9 * TS, 'b band hai to stacked wapas block');
  runUntil(s, RIGHT, (st) => st.player.x > 12 * TS + 8); // switch tile ke andar ruko
  assert.equal(s.openedDoors.has('door-b'), true, 'switch dobara: b khula');
  runUntil(s, LEFT, (st) => st.player.x < 7 * TS);
  runUntil(s, RIGHT, (st) => st.won);
  assert.equal(s.won, true);
});

test('stacked rule: openDoor ek-ek karke, pehle block phir pass', () => {
  const s = createSim(
    makeGame([start(1, 6), door('door-a', 8, 6), door('door-b', 8, 6), goal(20, 6)])
  );
  run(s, RIGHT, 300);
  assert.equal(s.player.x + s.player.w, 8 * TS);
  rule('openDoor', 'door-a').fire('switchPressed', {}, s);
  run(s, RIGHT, 120);
  assert.equal(s.player.x + s.player.w, 8 * TS, 'a khula, b ab bhi block');
  rule('openDoor', 'door-b').fire('switchPressed', {}, s);
  runUntil(s, RIGHT, (st) => st.player.x > 9 * TS);
  assert.deepEqual([...s.openedDoors].sort(), ['door-a', 'door-b']);
});

test('stacked ke upar khada: ek khule to khada, dono khule to doorway mein gira, ek band pending', () => {
  const s = createSim(
    makeGame([start(8, 2), door('door-a', 8, 6), door('door-b', 8, 6), goal(22, 6)])
  );
  run(s, NONE, 90);
  assert.equal(s.player.y, 6 * TS - s.player.h, 'band stacked ke upar');
  rule('openDoor', 'door-a').fire('switchPressed', {}, s);
  run(s, NONE, 30);
  assert.equal(s.player.y, 6 * TS - s.player.h, 'b band hai, ab bhi upar khada');
  rule('openDoor', 'door-b').fire('switchPressed', {}, s);
  run(s, NONE, 60);
  assert.equal(s.player.y, 7 * TS - s.player.h, 'dono khule to floor par, doorway mein');
  rule('closeDoor', 'door-a').fire('switchPressed', {}, s);
  assert.ok(s._pendingDoorCloses.has('door-a'), 'doorway mein close pending');
  assert.ok(s.openedDoors.has('door-a'));
  runUntil(s, RIGHT, (st) => st.player.x > 10 * TS);
  run(s, NONE, 5);
  assert.equal(s.openedDoors.has('door-a'), false, 'hat-te hi a band');
  assert.equal(s.openedDoors.has('door-b'), true);
  run(s, LEFT, 300);
  assert.equal(s.player.x, 9 * TS, 'a band hai to wapas block, b khula hone par bhi');
});

// --- Player doorway mein khada --------------------------------------

function doorwaySim(extra = []) {
  const s = createSim(
    makeGame([start(1, 6), door('door-a', 5, 6), door('door-b', 5, 6), ...extra, goal(22, 6)])
  );
  s.openedDoors.add('door-a');
  s.openedDoors.add('door-b');
  run(s, RIGHT, 35);
  assert.ok(
    s.player.x < 6 * TS && s.player.x + s.player.w > 5 * TS,
    'player doorway mein hai'
  );
  return s;
}

test('doorway pending dono: peeche wapas niklo to dono band, re-enter block', () => {
  const s = doorwaySim();
  rule('closeDoor', 'door-a').fire('switchPressed', {}, s);
  rule('closeDoor', 'door-b').fire('switchPressed', {}, s);
  assert.deepEqual([...s._pendingDoorCloses].sort(), ['door-a', 'door-b']);
  const xIn = s.player.x;
  run(s, NONE, 30);
  assert.equal(s.player.x, xIn, 'khade rehne par eject/pop nahi');
  assert.equal(s.openedDoors.size, 2, 'doorway mein held');
  run(s, LEFT, 120);
  assert.equal(s.openedDoors.size, 0, 'peeche nikalte hi dono band');
  assert.equal(s._pendingDoorCloses.size, 0);
  run(s, RIGHT, 180);
  assert.equal(s.player.x + s.player.w, 5 * TS, 'band stacked re-enter block');
});

test('doorway pending: jump karke upar niklo to band stacked ke upar land', () => {
  const s = doorwaySim();
  run(s, NONE, 10);
  rule('closeDoor', 'door-a').fire('switchPressed', {}, s);
  rule('closeDoor', 'door-b').fire('switchPressed', {}, s);
  for (let i = 0; i < 120; i++) stepSim(s, { jump: i < 30 });
  assert.equal(s.openedDoors.size, 0, 'upar nikalte hi dono band');
  assert.equal(s.player.y, 6 * TS - s.player.h, 'band stacked ke upar land');
  assert.equal(s.player.onGround, true);
});

test('doorway pending: hazard respawn ke baad dono band, raasta block', () => {
  const s = doorwaySim([{ id: 'hz', type: 'hazard', x: 7, y: 6 }]);
  rule('closeDoor', 'door-a').fire('switchPressed', {}, s);
  rule('closeDoor', 'door-b').fire('switchPressed', {}, s);
  run(s, RIGHT, 300);
  assert.equal(s.respawnCount, 1, 'hazard se respawn hua');
  assert.equal(s.openedDoors.size, 0, 'respawn ke baad pending band ho gaye');
  assert.equal(s._pendingDoorCloses.size, 0);
  assert.equal(s.player.x + s.player.w, 5 * TS, 'band stacked phir block');
});

test('doorway pending dono: rule open a sirf a ka pending cancel, b band hota hai', () => {
  const s = doorwaySim();
  rule('closeDoor', 'door-a').fire('switchPressed', {}, s);
  rule('closeDoor', 'door-b').fire('switchPressed', {}, s);
  rule('closeDoor', 'door-a').fire('switchPressed', {}, s);
  assert.deepEqual([...s._pendingDoorCloses].sort(), ['door-a', 'door-b'], 'dobara close idempotent');
  rule('openDoor', 'door-a').fire('switchPressed', {}, s);
  assert.deepEqual([...s._pendingDoorCloses], ['door-b'], 'sirf a ka pending cancel');
  runUntil(s, RIGHT, (st) => st.player.x > 7 * TS);
  run(s, NONE, 5);
  assert.equal(s.openedDoors.has('door-a'), true, 'a khula raha');
  assert.equal(s.openedDoors.has('door-b'), false, 'b band ho gaya');
  run(s, LEFT, 300);
  assert.equal(s.player.x, 6 * TS, 'b band hai to wapas block');
});

// --- Stacked remove / add mid-sim, representative badalna -----------

test('same-length swap: representative hata kar naya darwaza — ghost gaya, naya block', () => {
  const s = createSim(
    makeGame([
      start(1, 6),
      { id: 'key-gold', type: 'key', x: 3, y: 6, props: { keyId: 'gold' } },
      door('door-a', 8, 6, { keyId: 'silver' }),
      door('door-b', 8, 6, { keyId: 'gold' }),
      goal(20, 6),
    ])
  );
  runUntil(s, RIGHT, (st) => st.keys.has('gold'));
  const ents = s.game.entities;
  const len = ents.length;
  ents.splice(ents.findIndex((e) => e.id === 'door-a'), 1);
  ents.push(door('door-new', 12, 6, { keyId: 'silver' }));
  assert.equal(s.game.entities.length, len, 'same length, same array ref');
  run(s, RIGHT, 400);
  assert.ok(s.openedDoors.has('door-b'), 'chaabi ne b khola');
  assert.equal(s.player.x + s.player.w, 12 * TS, 'naya darwaza block, ghost a nahi');
  assert.deepEqual(
    s._doorReps.map((r) => r.ids),
    [['door-b'], ['door-new']]
  );
});

test('in-place edit: stacked door-b move, aur type-flip door<->coin', () => {
  const s = createSim(
    makeGame([
      start(1, 6),
      { id: 'key-gold', type: 'key', x: 3, y: 6, props: { keyId: 'gold' } },
      door('door-a', 8, 6, { keyId: 'gold' }),
      door('door-b', 8, 6, { keyId: 'silver' }),
      goal(20, 6),
    ])
  );
  runUntil(s, RIGHT, (st) => st.keys.has('gold'));
  s.game.entities.find((e) => e.id === 'door-b').x = 12;
  run(s, RIGHT, 400);
  assert.equal(s.player.x + s.player.w, 12 * TS, 'move hua b nayi jagah block, purani nahi');

  const s2 = createSim(
    makeGame([
      start(1, 6),
      door('door-a', 8, 6),
      { id: 'coin-1', type: 'coin', x: 12, y: 6 },
      goal(20, 6),
    ])
  );
  run(s2, RIGHT, 10);
  s2.game.entities.find((e) => e.id === 'door-a').type = 'coin';
  runUntil(s2, RIGHT, (st) => st.player.x > 9 * TS);
  assert.equal(s2.score, 1, 'coin bana darwaza block nahi karta, collect hua');
  s2.game.entities.find((e) => e.id === 'coin-1').type = 'door';
  run(s2, RIGHT, 400);
  assert.equal(s2.player.x + s2.player.w, 12 * TS, 'darwaza bana coin block karta hai');
});

test('representative remove: khula rep hatao to band stack block, ek-ek hatao to pass', () => {
  const s = createSim(
    makeGame([
      start(1, 6),
      door('door-a', 8, 6),
      door('door-b', 8, 6),
      door('door-c', 8, 6),
      goal(20, 6),
    ])
  );
  s.openedDoors.add('door-a');
  run(s, RIGHT, 300);
  assert.equal(s.player.x + s.player.w, 8 * TS, 'rep khula, b+c band block');
  assert.equal(s._doorReps[0].id, 'door-a');
  assert.equal(s._doorReps[0].closedCount, 2);

  s.game.entities = s.game.entities.filter((e) => e.id !== 'door-a');
  run(s, RIGHT, 60);
  assert.equal(s.player.x + s.player.w, 8 * TS, 'rep gaya, naya rep b block');
  assert.equal(s._doorReps[0].id, 'door-b', 'representative badal gaya');
  assert.deepEqual(s._doorReps[0].ids, ['door-b', 'door-c']);
  assert.equal(s.openedDoors.has('door-a'), false, 'ghost opened id saaf');

  s.game.entities = s.game.entities.filter((e) => e.id !== 'door-b');
  run(s, RIGHT, 60);
  assert.equal(s.player.x + s.player.w, 8 * TS, 'c akela block');
  assert.equal(s._doorReps[0].id, 'door-c');

  s.game.entities = s.game.entities.filter((e) => e.id !== 'door-c');
  runUntil(s, RIGHT, (st) => st.player.x > 9 * TS);
  assert.equal(s._doorReps.length, 0, 'koi darwaza nahi, koi representative nahi');
});

test('all-open stack mein naya darwaza add: silver block, gold chaabi se khul kar pass', () => {
  const mk = () =>
    createSim(
      makeGame([
        start(1, 6),
        { id: 'key-gold', type: 'key', x: 3, y: 6, props: { keyId: 'gold' } },
        door('door-a', 8, 6, { keyId: 'gold' }),
        goal(20, 6),
      ])
    );
  const silver = mk();
  runUntil(silver, RIGHT, (st) => st.openedDoors.has('door-a'));
  silver.game.entities.push(door('door-silver', 8, 6, { keyId: 'silver' }));
  run(silver, RIGHT, 300);
  assert.equal(silver.player.x + silver.player.w, 8 * TS, 'naya silver darwaza block');
  assert.equal(silver._doorReps[0].closedCount, 1);

  const gold = mk();
  runUntil(gold, RIGHT, (st) => st.openedDoors.has('door-a'));
  gold.game.entities.push(door('door-gold2', 8, 6, { keyId: 'gold' }));
  runUntil(gold, RIGHT, (st) => st.player.x > 9 * TS);
  assert.ok(gold.openedDoors.has('door-gold2'), 'naya gold darwaza reach par khula');
});

test('doorway mein khade player par band darwaza add: upar settle, chal kar utar sakta hai', () => {
  const s = doorwaySim();
  const xIn = s.player.x;
  s.game.entities = s.game.entities.filter((e) => e.id !== 'door-b');
  s.game.entities.push(door('door-c', 5, 6));
  run(s, NONE, 60);
  assert.equal(s.player.x, xIn, 'idle par side eject nahi');
  assert.equal(s.player.y, 6 * TS - s.player.h, 'naye band darwaze ke upar settle (spawn jaisa)');
  run(s, RIGHT, 180);
  assert.ok(s.player.x > 6 * TS, 'chal kar paar utar gaya');
  assert.equal(s.player.y, 7 * TS - s.player.h);
});

test('ghost prune: khula darwaza remove = control hash, wahi id re-add band block', () => {
  const control = createSim(
    makeGame([start(1, 6), door('door-b', 5, 6), goal(22, 6)])
  );
  control.openedDoors.add('door-b');
  run(control, RIGHT, 35);
  run(control, NONE, 30);

  const s = doorwaySim();
  s.game.entities = s.game.entities.filter((e) => e.id !== 'door-a');
  run(s, NONE, 30);
  assert.equal(s.tick, control.tick);
  assert.deepEqual([...s.openedDoors], ['door-b'], 'ghost door-a openedDoors se gaya');
  assert.equal(simHash(s), simHash(control), 'remove ke baad hash control jaisa');

  runUntil(s, RIGHT, (st) => st.player.x > 7 * TS);
  s.game.entities.push(door('door-a', 5, 6));
  run(s, LEFT, 300);
  assert.equal(s.player.x, 6 * TS, 're-add hua door-a band hai, khula resurrect nahi');
});

test('pending darwaza doorway mein remove: b se re-enter, re-add a band block', () => {
  const s = doorwaySim();
  rule('closeDoor', 'door-a').fire('switchPressed', {}, s);
  assert.ok(s._pendingDoorCloses.has('door-a'));
  s.game.entities = s.game.entities.filter((e) => e.id !== 'door-a');
  runUntil(s, RIGHT, (st) => st.player.x > 7 * TS);
  run(s, NONE, 5);
  assert.equal(s._pendingDoorCloses.size, 0, 'ghost pending saaf');
  assert.deepEqual([...s.openedDoors], ['door-b']);
  runUntil(s, LEFT, (st) => st.player.x < 4 * TS);
  runUntil(s, RIGHT, (st) => st.player.x > 7 * TS);
  s.game.entities.push(door('door-a', 5, 6));
  run(s, LEFT, 300);
  assert.equal(s.player.x, 6 * TS, 're-add a band block, b khula hone par bhi');
});

// --- Rule closeDoor already-closed bug ------------------------------

test('rule closeDoor already-closed + overlap: darwaza khulta nahi (stacked, single, plain)', () => {
  const stacked = createSim(
    makeGame([start(8, 6), door('door-a', 8, 6), door('door-b', 8, 6), goal(20, 6)])
  );
  rule('closeDoor', 'door-a').fire('switchPressed', {}, stacked);
  rule('closeDoor', 'door-b').fire('switchPressed', {}, stacked);
  assert.equal(stacked.openedDoors.size, 0, 'band karo se khula nahi');
  assert.equal(stacked._pendingDoorCloses.size, 0, 'pending bhi nahi');
  run(stacked, NONE, 60);
  assert.equal(stacked.player.y, 6 * TS - stacked.player.h, 'upar settle, doorway mein gira nahi');

  const single = createSim(makeGame([start(8, 6), door('door-a', 8, 6), goal(20, 6)]));
  rule('closeDoor', 'door-a').fire('switchPressed', {}, single);
  run(single, NONE, 60);
  assert.equal(single.player.y, 6 * TS - single.player.h, 'single bhi upar settle (pehle floor par girta tha)');
  assert.equal(single.openedDoors.size, 0);

  const plain = {
    openedDoors: [],
    _pendingDoorCloses: new Set(),
    player: { x: 8 * TS + 4, y: 6 * TS + 4, w: 24, h: 28 },
    game: { entities: [door('door-a', 8, 6)] },
    tileSize: TS,
    score: 0,
    lives: 3,
  };
  rule('closeDoor', 'door-a').fire('switchPressed', {}, plain);
  assert.deepEqual(plain.openedDoors, [], 'plain array state mein bhi khula nahi');
  assert.equal(plain._pendingDoorCloses.size, 0);
  plain.openedDoors = ['door-a'];
  rule('closeDoor', 'door-a').fire('switchPressed', {}, plain);
  assert.deepEqual(plain.openedDoors, ['door-a'], 'khula + overlap: pending-hold waisa hi');
  assert.ok(plain._pendingDoorCloses.has('door-a'));
});

// --- Enemy doorway mein ---------------------------------------------

test('enemy doorway mein, stacked ek band: paar nahi, takra kar mudta hai, zinda', () => {
  const s = createSim(
    makeGame([
      start(1, 6),
      door('door-a', 8, 6),
      door('door-b', 8, 6),
      { id: 'e1', type: 'enemy', x: 8, y: 6, props: { variant: 'normal', range: 6, speed: 90 } },
      goal(22, 6),
    ])
  );
  s.openedDoors.add('door-a');
  s.openedDoors.add('door-b');
  run(s, NONE, 5);
  rule('closeDoor', 'door-a').fire('switchPressed', {}, s);
  assert.equal(s.openedDoors.has('door-a'), false, 'player door hai, turant band');
  let maxRight = 0;
  let minX = Infinity;
  for (let i = 0; i < 600; i++) {
    stepSim(s, NONE);
    const e = s.enemies[0];
    maxRight = Math.max(maxRight, e.x + e.w);
    minX = Math.min(minX, e.x);
  }
  assert.ok(maxRight <= 8 * TS, `enemy band stacked paar nahi gaya (maxRight ${maxRight})`);
  assert.ok(minX < 7 * TS, 'takra kar peeche patrol karta raha, atka nahi');
  assert.equal(s.enemies[0].alive, true);
  assert.equal(s.enemies[0].y, 7 * TS - s.enemies[0].h, 'floor par hai, embed nahi');
});

// --- simHash determinism / sensitivity ------------------------------

test('simHash: a-khula vs b-khula alag, pending vs khula alag, position wahi', () => {
  const mk = () =>
    createSim(makeGame([start(1, 6), door('door-a', 8, 6), door('door-b', 8, 6), goal(20, 6)]));
  const aOpen = mk();
  aOpen.openedDoors.add('door-a');
  const bOpen = mk();
  bOpen.openedDoors.add('door-b');
  run(aOpen, RIGHT, 300);
  run(bOpen, RIGHT, 300);
  assert.equal(aOpen.player.x, bOpen.player.x, 'dono block, position ek jaisi');
  assert.notEqual(simHash(aOpen), simHash(bOpen), 'kaun-sa khula hai hash mein dikhta hai');

  const held = doorwaySim();
  const pending = doorwaySim();
  rule('closeDoor', 'door-a').fire('switchPressed', {}, pending);
  assert.equal(held.player.x, pending.player.x);
  assert.equal(held.tick, pending.tick);
  assert.notEqual(simHash(held), simHash(pending), 'pending close hash mein dikhta hai');
});

// --- Perf budget: tick ms cap (median) ------------------------------

function bigGame(entities) {
  const width = 48;
  const height = 16;
  const solid = new Array(width * height).fill(0);
  for (let x = 0; x < width; x++) solid[15 * width + x] = 1;
  return {
    version: 1,
    name: 'door-stacked-big',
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

// Tick cap median par hai: dev VM throttled hai, per-tick spikes
// ~65-90ms CPU steal ke hain (median ~0.7ms naapa), max cap VM
// noise par fail hoga, sim regression par nahi. Median cap 10ms
// Wave 35 se pehle wale ~550ms/tick scan se 55x neeche hai, aur
// total budget 150 ticks < 6s waisa hi hai.
function benchMedian(t, label, game, setup, perTick) {
  let bestMedian = Infinity;
  let bestTotal = Infinity;
  let last;
  for (let batch = 0; batch < 2; batch++) {
    const s = createSim(game);
    if (setup) setup(s);
    const times = [];
    for (let i = 0; i < 150; i++) {
      if (perTick) perTick(s, i);
      const t0 = performance.now();
      stepSim(s, NONE);
      times.push(performance.now() - t0);
    }
    times.sort((a, b) => a - b);
    bestMedian = Math.min(bestMedian, times[75]);
    bestTotal = Math.min(bestTotal, times.reduce((a, b) => a + b, 0));
    last = s;
  }
  t.diagnostic(
    `${label}: 150 ticks min-of-2 total ${bestTotal.toFixed(1)}ms, ` +
      `median tick ${bestMedian.toFixed(2)}ms (caps: total 6000ms, median 10ms)`
  );
  assert.ok(bestTotal < 6000, `${label} total ${bestTotal.toFixed(1)}ms over 6000ms`);
  assert.ok(bestMedian < 10, `${label} median tick ${bestMedian.toFixed(2)}ms over 10ms cap`);
  return last;
}

test('perf: do stack (500+499) saare khule + 999 enemy, tick cap + hash pin', (t) => {
  const entities = [start(1, 14), goal(46, 14)];
  for (let i = 0; i < 500; i++) entities.push(door(`a-${i}`, 16, 14));
  for (let i = 0; i < 499; i++) entities.push(door(`b-${i}`, 32, 14));
  for (let i = 0; i < 999; i++) {
    entities.push({ id: `enemy-${i}`, type: 'enemy', x: 15, y: 14, props: { variant: 'normal' } });
  }
  assert.equal(entities.length, MAX_ENTITIES);
  const game = bigGame(entities);
  assert.equal(validateGame(game).ok, true);
  const s = benchMedian(t, 'do stack khule 999door+999enemy', game, (st) => {
    for (let i = 0; i < 500; i++) st.openedDoors.add(`a-${i}`);
    for (let i = 0; i < 499; i++) st.openedDoors.add(`b-${i}`);
  });
  assert.equal(s._doorReps.length, 2, 'do stack = do representative');
  assert.equal(simHash(s), '4bd02b23', 'fix se pehle wala hash');
});

test('perf: stacked 999 mein ek darwaza har tick toggle + 999 enemy, tick cap + hash pin', (t) => {
  const entities = [start(1, 14), goal(46, 14)];
  for (let i = 0; i < 999; i++) entities.push(door(`door-${i}`, 24, 14));
  for (let i = 0; i < 999; i++) {
    entities.push({ id: `enemy-${i}`, type: 'enemy', x: 23, y: 14, props: { variant: 'normal' } });
  }
  assert.equal(entities.length, MAX_ENTITIES);
  const game = bigGame(entities);
  assert.equal(validateGame(game).ok, true);
  const s = benchMedian(
    t,
    'stacked toggle har tick 999door+999enemy',
    game,
    (st) => {
      for (let i = 0; i < 999; i++) st.openedDoors.add(`door-${i}`);
    },
    (st, i) => {
      // Har tick version badla: closedCount refresh O(999) ek baar.
      if (i % 2) st.openedDoors.delete('door-0');
      else st.openedDoors.add('door-0');
    }
  );
  assert.equal(s._doorReps.length, 1);
  assert.equal(simHash(s), 'f33a011c', 'fix se pehle wala hash');
});

test('doc naap ke saath hai, UNTESTED aur zero saaf likha hai', () => {
  const doc = readFileSync(
    new URL('../docs/DOOR-STACKED-WAVE36.md', import.meta.url),
    'utf8'
  );
  assert.match(doc, /Task 242/);
  assert.match(doc, /UNTESTED/);
  assert.match(doc, /[Uu]sers 0/);
  assert.match(doc, /₹0/);
});
