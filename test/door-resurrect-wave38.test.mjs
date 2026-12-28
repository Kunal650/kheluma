// Wave 38 Task 251: door resurrect ke aur kinare — Wave 37
// (Task 247) ke ghost fix ke upar rule openDoor/closeDoor
// sequence, darwaza hata kar wahi id dobara, chaabi se khula
// darwaza hata/dobara, stacked darwaze, mid-sim add/remove,
// restart par state reset.
//
// Ek asal bug mila aur fix hua:
// openDoor ghost id (darwaza game mein hai hi nahi) naya ghost
// to nahi banata tha (Wave 37) aur pending ghost saaf bhi
// karta tha, par pehle se ghusa stale opened id saaf nahi
// karta tha. Sequence: darwaza khula -> hata (tick nahi hua)
// -> dangling openDoor rule fire -> purana opened id reh gaya
// -> wahi id ka darwaza turant re-add -> bina chaabi khula
// resurrect. closeDoor ghost yahi id pehle se saaf karta tha,
// openDoor nahi — wahi asamanata bug thi. Fix src/rules.js
// openDoor ghost branch mein hai: Set/array dono se stale
// opened id gaya, plain state (bina game entities) waisa hi.
// Poori jaanch: docs/DOOR-RESURRECT-WAVE38.md.
// Real phone: UNTESTED (Node numbers only).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSim, stepSim, simHash } from '../src/sim.js';
import { createRuleEngine } from '../src/rules.js';
import { createSession, enterPlay, exitToEdit } from '../src/session.js';
import { validateGame } from '../src/schema.js';

const TS = 32;
const NONE = {};
const RIGHT = { right: true };
const LEFT = { left: true };

function makeGame(entities, { width = 28, height = 8, floorY = 7 } = {}) {
  const solid = new Array(width * height).fill(0);
  for (let x = 0; x < width; x++) solid[floorY * width + x] = 1;
  return {
    version: 1,
    name: 'door-resurrect-fixture',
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

function run(state, input, ticks) {
  for (let i = 0; i < ticks; i++) stepSim(state, input);
}
function runUntil(state, input, predicate, maxTicks = 600) {
  for (let i = 0; i < maxTicks && !predicate(state); i++) stepSim(state, input);
  assert.ok(predicate(state), 'runUntil predicate maxTicks mein nahi mila');
}

// --- Asal bug: openDoor ghost stale opened id -----------------------

test('BUG: khula darwaza hata, tick se pehle openDoor ghost fire, re-add band block', () => {
  const s = createSim(makeGame([start(1, 6), door('door-a', 8, 6), goal(24, 6)]));
  rule('openDoor', 'door-a').fire('switchPressed', {}, s);
  run(s, NONE, 10);
  assert.ok(s.openedDoors.has('door-a'));
  s.game.entities = s.game.entities.filter((e) => e.id !== 'door-a');
  // Tick nahi hua — sim prune abhi nahi chala. Dangling rule
  // fire hona hi woh pal hai jahan code ko pata hai darwaza
  // hai hi nahi; stale opened id wahin saaf hona chahiye.
  const applied = rule('openDoor', 'door-a').fire('switchPressed', {}, s);
  assert.equal(applied.length, 1, 'rule fire hua, record waisa hi');
  assert.equal(s.openedDoors.size, 0, 'stale opened ghost saaf');
  s.game.entities.push(door('door-a', 12, 6));
  run(s, RIGHT, 400);
  assert.equal(s.player.x + s.player.w, 12 * TS, 're-add band block, khula resurrect nahi');
  assert.equal(s.won, false);
});

test('BUG kinare: coin-id stale opened/pending aur array state bhi saaf', () => {
  const s = createSim(
    makeGame([start(1, 6), { id: 'coin-1', type: 'coin', x: 12, y: 6 }, goal(24, 6)])
  );
  s.openedDoors.add('coin-1');
  s._pendingDoorCloses.add('coin-1');
  rule('openDoor', 'coin-1').fire('switchPressed', {}, s);
  assert.equal(s.openedDoors.size, 0, 'coin id ka stale opened gaya');
  assert.equal(s._pendingDoorCloses.size, 0, 'pending bhi gaya');

  const plainArr = {
    openedDoors: ['ghost-1', 'door-1'],
    _pendingDoorCloses: new Set(['ghost-1']),
    game: { entities: [door('door-1', 8, 6)] },
    score: 0,
    lives: 3,
  };
  rule('openDoor', 'ghost-1').fire('switchPressed', {}, plainArr);
  assert.deepEqual(plainArr.openedDoors, ['door-1'], 'array se ghost gaya, asal darwaza raha');
  assert.equal(plainArr._pendingDoorCloses.size, 0);
});

test('BUG kinara: pending-close darwaza hata, openDoor ghost fire, re-add band', () => {
  const s = createSim(makeGame([start(1, 6), door('door-a', 5, 6), goal(24, 6)]));
  s.openedDoors.add('door-a');
  run(s, RIGHT, 35);
  rule('closeDoor', 'door-a').fire('switchPressed', {}, s);
  assert.ok(s._pendingDoorCloses.has('door-a'), 'doorway mein pending');
  s.game.entities = s.game.entities.filter((e) => e.id !== 'door-a');
  rule('openDoor', 'door-a').fire('switchPressed', {}, s);
  assert.equal(s.openedDoors.size, 0, 'pending wala stale opened bhi gaya');
  assert.equal(s._pendingDoorCloses.size, 0);
  s.game.entities.push(door('door-a', 12, 6));
  run(s, RIGHT, 500);
  assert.equal(s.player.x + s.player.w, 12 * TS, 're-add band block');
  assert.equal(s.won, false);
});

// --- Rule openDoor / closeDoor sequence -----------------------------

test('ek hi engine mein open>close band, close>open khula (order hi faisla)', () => {
  for (const [order, shouldPass] of [
    [['openDoor', 'closeDoor'], false],
    [['closeDoor', 'openDoor'], true],
  ]) {
    const s = createSim(makeGame([start(1, 6), door('door-a', 8, 6), goal(24, 6)]));
    run(s, NONE, 10);
    const engine = createRuleEngine(
      order.map((action, i) => ({
        id: `r${i}`,
        when: { event: 'switchPressed' },
        then: { action, doorId: 'door-a' },
      }))
    );
    const applied = engine.fire('switchPressed', {}, s);
    assert.equal(applied.length, 2, 'dono rule fire hue');
    run(s, RIGHT, 400);
    if (shouldPass) {
      assert.equal(s.won, true, `${order.join('>')} par darwaza khula`);
    } else {
      assert.equal(s.player.x + s.player.w, 8 * TS, `${order.join('>')} par band block`);
      assert.equal(s.won, false);
    }
  }
});

test('doorway sequence: close pending, open cancel, close pending, bahar nikalte hi band', () => {
  const s = createSim(makeGame([start(1, 6), door('door-a', 5, 6), goal(24, 6)]));
  rule('openDoor', 'door-a').fire('switchPressed', {}, s);
  run(s, RIGHT, 35);
  assert.ok(s.player.x < 6 * TS && s.player.x + s.player.w > 5 * TS, 'doorway mein');
  rule('closeDoor', 'door-a').fire('switchPressed', {}, s);
  assert.ok(s._pendingDoorCloses.has('door-a'), 'pehla close pending');
  rule('openDoor', 'door-a').fire('switchPressed', {}, s);
  assert.equal(s._pendingDoorCloses.size, 0, 'open ne pending cancel kiya');
  assert.ok(s.openedDoors.has('door-a'));
  rule('closeDoor', 'door-a').fire('switchPressed', {}, s);
  assert.ok(s._pendingDoorCloses.has('door-a'), 'dusra close phir pending');
  run(s, RIGHT, 90);
  assert.ok(s.player.x > 6 * TS, 'doorway se bahar');
  assert.equal(s.openedDoors.size, 0, 'bahar nikalte hi band ho gaya');
  assert.equal(s._pendingDoorCloses.size, 0);
  run(s, LEFT, 400);
  assert.equal(s.player.x, 6 * TS, 'wapas aane par band darwaza block karta hai');
});

// --- Hata kar wahi id dobara ----------------------------------------

test('remove+re-add: beech mein 1 tick ho to band, bina tick pehchan id se khula', () => {
  // Honest pin: bina tick remove+re-add sim ke liye entity
  // object replace jaisa hai (Wave 37 pin: pehchan id se hai),
  // isliye khula rehta hai. Ek bhi tick beech mein aaye to
  // ghost prune id bhool jata hai aur re-add band hota hai.
  // Editor ka asal raasta edit ke baad naya sim hai; mid-sim
  // edit user feature nahi hai.
  for (const ticksBetween of [0, 1]) {
    const s = createSim(makeGame([start(1, 6), door('door-a', 8, 6), goal(24, 6)]));
    rule('openDoor', 'door-a').fire('switchPressed', {}, s);
    run(s, NONE, 10);
    s.game.entities = s.game.entities.filter((e) => e.id !== 'door-a');
    run(s, NONE, ticksBetween);
    s.game.entities.push(door('door-a', 12, 6));
    run(s, RIGHT, 400);
    if (ticksBetween === 0) {
      assert.equal(s.won, true, 'bina tick: wahi pehchan, khula raha');
    } else {
      assert.equal(s.player.x + s.player.w, 12 * TS, '1 tick: prune ke baad band block');
      assert.equal(s.won, false);
    }
  }
});

test('type flip door->coin->door: beech mein tick ho to band, bina tick khula', () => {
  for (const ticksBetween of [0, 1]) {
    const s = createSim(makeGame([start(1, 6), door('door-a', 8, 6), goal(24, 6)]));
    s.openedDoors.add('door-a');
    run(s, NONE, 10);
    const e = s.game.entities.find((en) => en.id === 'door-a');
    e.type = 'coin';
    run(s, NONE, ticksBetween);
    e.type = 'door';
    e.x = 12;
    run(s, RIGHT, 400);
    if (ticksBetween === 0) {
      assert.equal(s.won, true, 'bina tick flip: pehchan wahi');
    } else {
      assert.equal(s.player.x + s.player.w, 12 * TS, 'tick ke baad flip-back band');
      assert.equal(s.won, false);
    }
  }
});

test('do darwazon ki id in-place swap: khula id ke saath nayi jagah jata hai', () => {
  const s = createSim(
    makeGame([start(1, 6), door('door-a', 8, 6), door('door-b', 12, 6), goal(24, 6)])
  );
  s.openedDoors.add('door-a');
  run(s, NONE, 10);
  const ea = s.game.entities.find((e) => e.id === 'door-a');
  const eb = s.game.entities.find((e) => e.id === 'door-b');
  ea.id = 'door-tmp';
  eb.id = 'door-a';
  ea.id = 'door-b';
  run(s, RIGHT, 400);
  assert.equal(s.player.x + s.player.w, 8 * TS, '8 par ab door-b hai, band block');
  assert.deepEqual([...s.openedDoors], ['door-a'], 'khula id 12 wale darwaze ke saath');
});

// --- Chaabi se khula hata/dobara ------------------------------------

test('chaabi se khula hata, openDoor ghost fire, silver re-add turant: band block', () => {
  const s = createSim(
    makeGame([
      start(1, 6),
      { id: 'key-gold', type: 'key', x: 3, y: 6, props: { keyId: 'gold' } },
      door('door-a', 8, 6, { keyId: 'gold' }),
      goal(24, 6),
    ])
  );
  runUntil(s, RIGHT, (st) => st.player.x > 10 * TS);
  assert.ok(s.openedDoors.has('door-a'), 'chaabi se khula');
  s.game.entities = s.game.entities.filter((e) => e.id !== 'door-a');
  rule('openDoor', 'door-a').fire('switchPressed', {}, s);
  assert.equal(s.openedDoors.size, 0, 'chaabi wala stale opened bhi saaf');
  s.game.entities.push(door('door-a', 14, 6, { keyId: 'silver' }));
  run(s, RIGHT, 400);
  assert.equal(s.player.x + s.player.w, 14 * TS, 'silver re-add band, gold chaabi nahi kholti');
  assert.equal(s.won, false);
});

// --- Stacked darwaze --------------------------------------------------

test('stacked: khula a hata+tick+re-add, sirf b kholne par bhi block, a kholne par pass', () => {
  const s = createSim(
    makeGame([start(1, 6), door('door-a', 8, 6), door('door-b', 8, 6), goal(24, 6)])
  );
  s.openedDoors.add('door-a');
  run(s, NONE, 10);
  s.game.entities = s.game.entities.filter((e) => e.id !== 'door-a');
  run(s, NONE, 10);
  s.game.entities.push(door('door-a', 8, 6));
  run(s, RIGHT, 300);
  assert.equal(s.player.x + s.player.w, 8 * TS, 're-add a band, stack block');
  assert.equal(s._doorReps.length, 1);
  assert.equal(s._doorReps[0].closedCount, 2);
  rule('openDoor', 'door-b').fire('switchPressed', {}, s);
  run(s, RIGHT, 60);
  assert.equal(s.player.x + s.player.w, 8 * TS, 'sirf b khula, a resurrect nahi hua');
  assert.equal(s._doorReps[0].closedCount, 1);
  rule('openDoor', 'door-a').fire('switchPressed', {}, s);
  runUntil(s, RIGHT, (st) => st.won);
});

test('duplicate id stacked: schema invalid hai, raw sim mein ek id dono kholta hai', () => {
  // Duplicate entity id asal game mein aa hi nahi sakta
  // (validateGame DUPLICATE_ID), ye pin sirf raw mid-sim
  // mutation ke vyavhaar ka hai, feature ka daava nahi.
  const game = makeGame([start(1, 6), door('dup', 8, 6), door('dup', 8, 6), goal(24, 6)]);
  const check = validateGame(game);
  assert.equal(check.ok, false);
  assert.ok(check.errors.some((e) => e.code === 'DUPLICATE_ID'));
  const s = createSim(game);
  run(s, RIGHT, 300);
  assert.equal(s.player.x + s.player.w, 8 * TS, 'dono band block');
  s.openedDoors.add('dup');
  runUntil(s, RIGHT, (st) => st.won);
  assert.equal(s._doorReps[0].closedCount, 0, 'ek id khula = dono khule (invalid input pin)');
});

// --- Mid-sim add/remove ----------------------------------------------

test('band darwaza mid-sim player ke upar add: upar settle, chal kar utar, peeche band', () => {
  const s = createSim(makeGame([start(1, 6), goal(24, 6)]));
  run(s, RIGHT, 80);
  const tx = Math.floor((s.player.x + s.player.w / 2) / TS);
  s.game.entities.push(door('door-a', tx, 6));
  run(s, NONE, 60);
  assert.equal(s.openedDoors.size, 0, 'add hua darwaza khula nahi');
  assert.equal(s.player.y, 6 * TS - s.player.h, 'band darwaze ke upar settle, eject nahi');
  run(s, RIGHT, 90);
  assert.ok(s.player.x > (tx + 1) * TS, 'chal kar paar utar gaya');
  assert.equal(s.player.y, 7 * TS - s.player.h);
  run(s, LEFT, 400);
  assert.equal(s.player.x, (tx + 1) * TS, 'wapas aane par wahi darwaza band block');
});

test('switch ghost press, darwaza baad mein add: khula nahi, dobara switch dabane par khulta hai', () => {
  const s = createSim(
    makeGame([
      start(1, 6),
      { id: 'sw', type: 'switch', x: 3, y: 6, props: { targetId: 'door-a' } },
      goal(24, 6),
    ])
  );
  runUntil(s, RIGHT, (st) => st.activeSwitches.has('sw'));
  s.game.entities.push(door('door-a', 12, 6));
  run(s, NONE, 30);
  assert.equal(s.openedDoors.size, 0, 'ghost press se baad wala darwaza khula nahi');
  run(s, RIGHT, 400);
  assert.equal(s.player.x + s.player.w, 12 * TS, 'darwaza band block');
  // Wapas jaakar switch dobara dabana asal toggle hai.
  runUntil(s, LEFT, (st) => st.openedDoors.has('door-a'));
  runUntil(s, RIGHT, (st) => st.won);
});

test('pending darwaza hata+tick, wahi cell re-add: band, upar settle, chal kar utar', () => {
  const s = createSim(makeGame([start(1, 6), door('door-a', 5, 6), goal(24, 6)]));
  s.openedDoors.add('door-a');
  run(s, RIGHT, 35);
  rule('closeDoor', 'door-a').fire('switchPressed', {}, s);
  assert.ok(s._pendingDoorCloses.has('door-a'));
  s.game.entities = s.game.entities.filter((e) => e.id !== 'door-a');
  run(s, NONE, 30);
  assert.equal(s.openedDoors.size, 0, 'hat-te hi opened gaya');
  assert.equal(s._pendingDoorCloses.size, 0, 'pending ghost nahi raha');
  s.game.entities.push(door('door-a', 5, 6));
  run(s, NONE, 60);
  assert.equal(s.openedDoors.size, 0, 'wahi cell re-add bhi band');
  assert.equal(s.player.y, 6 * TS - s.player.h, 'band darwaze ke upar settle');
  run(s, RIGHT, 180);
  assert.ok(s.player.x > 6 * TS, 'chal kar paar utar gaya');
  assert.equal(s.player.y, 7 * TS - s.player.h);
});

test('simHash: open/remove/tick/re-add ke 3 cycle ke baad control hash wahi', () => {
  const base = () => makeGame([start(1, 6), door('door-a', 20, 3), goal(24, 6)]);
  const control = createSim(base());
  const s = createSim(base());
  for (let k = 0; k < 3; k++) {
    run(control, RIGHT, 40);
    rule('openDoor', 'door-a').fire('switchPressed', {}, s);
    run(s, RIGHT, 20);
    s.game.entities = s.game.entities.filter((e) => e.id !== 'door-a');
    run(s, RIGHT, 10);
    s.game.entities.push(door('door-a', 20, 3));
    run(s, RIGHT, 10);
    assert.equal(s.openedDoors.size, 0, `cycle ${k}: re-add band`);
  }
  assert.equal(s.tick, control.tick);
  assert.equal(simHash(s), simHash(control), 'churn ke baad hash control jaisa');
});

// --- Restart par state reset ------------------------------------------

test('restart: khula/pending/ghost/chaabi/coin/switch sab reset, hash fresh control', () => {
  const game = makeGame([
    start(1, 6),
    { id: 'coin-1', type: 'coin', x: 3, y: 6 },
    { id: 'key-gold', type: 'key', x: 4, y: 6, props: { keyId: 'gold' } },
    { id: 'sw', type: 'switch', x: 5, y: 6, props: { targetId: 'door-a' } },
    door('door-a', 8, 6, { keyId: 'gold' }),
    goal(24, 6),
  ]);
  const session = createSession(game);
  enterPlay(session);
  runUntil(session.sim, RIGHT, (st) => st.player.x > 10 * TS);
  assert.ok(session.sim.openedDoors.has('door-a'), 'khel mein darwaza khula');
  assert.ok(session.sim.keys.has('gold'));
  assert.ok(session.sim.collected.has('coin-1'));
  session.sim.openedDoors.add('ghost-old');
  session.sim._pendingDoorCloses.add('door-a');

  enterPlay(session); // khelte hue restart
  assert.equal(session.sim.tick, 0);
  assert.equal(session.sim.openedDoors.size, 0, 'khula/ghost reset');
  assert.equal(session.sim._pendingDoorCloses.size, 0, 'pending reset');
  assert.equal(session.sim.keys.size, 0, 'chaabi reset');
  assert.equal(session.sim.collected.size, 0, 'coin reset');
  assert.equal(session.sim.activeSwitches.size, 0, 'switch reset');
  assert.equal(session.sim.score, 0);
  assert.equal(
    session.game.entities.filter((e) => e.type === 'door').length,
    1,
    'edit game mein darwaza waisa hi, play ne mutate nahi kiya'
  );
  run(session.sim, RIGHT, 120);
  const control = createSim(game);
  run(control, RIGHT, 120);
  assert.equal(simHash(session.sim), simHash(control), 'restart hash fresh jaisa');

  exitToEdit(session);
  enterPlay(session);
  run(session.sim, RIGHT, 120);
  assert.equal(simHash(session.sim), simHash(control), 'edit se wapas play bhi fresh');
});

test('respawn restart nahi hai: maut ke baad khula darwaza khula rehta hai', () => {
  const s = createSim(
    makeGame([
      start(1, 6),
      door('door-a', 8, 6),
      { id: 'hz', type: 'hazard', x: 10, y: 6 },
      goal(24, 6),
    ])
  );
  s.openedDoors.add('door-a');
  runUntil(s, RIGHT, (st) => st.respawnCount === 1);
  assert.ok(s.openedDoors.has('door-a'), 'respawn par darwaza band nahi hua (design pin)');
  assert.equal(s.player.x, s.spawn.x, 'player spawn par wapas');
  s.game.entities = s.game.entities.filter((e) => e.id !== 'hz');
  runUntil(s, RIGHT, (st) => st.won);
});

test('doc naap ke saath hai, UNTESTED aur zero saaf likha hai', () => {
  const doc = readFileSync(
    new URL('../docs/DOOR-RESURRECT-WAVE38.md', import.meta.url),
    'utf8'
  );
  assert.match(doc, /Task 251/);
  assert.match(doc, /UNTESTED/);
  assert.match(doc, /[Uu]sers 0/);
  assert.match(doc, /₹0/);
});
