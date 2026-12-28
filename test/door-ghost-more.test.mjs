// Wave 37 Task 247: door ghost ke aur kinare — Wave 35/36 ke
// index/stacked fix ke upar door add/remove/swap/in-place edit
// mid-sim, rule openDoor/closeDoor ghost id, chaabi se khula
// darwaza hataana, stacked ek cell, pending-hold, restart ke
// baad ghost, simHash sthirta.
//
// Ek asal bug mila aur fix hua:
// Rule openDoor ghost id (darwaza game mein hai hi nahi — delete
// hua darwaza, rule reh gaya, dangling rule validateGame se bhi
// nikal jata hai — ya id kisi coin/switch ki hai) openedDoors
// mein hamesha ke liye ghost ban jati thi. Wave 36 ka prune sirf
// index rebuild par tha, isliye bina entity-change ke ghost kabhi
// saaf nahi hota tha: simHash control run se alag (dikhaai kuch
// nahi), aur wahi id ka darwaza baad mein add ho ya coin door
// flip ho to bina chaabi khula resurrect ho jata tha. Wave 36
// doc ka "agle tick bhool jaya jata hai" daava sirf tab sach tha
// jab beech mein entity-change rebuild trigger ho.
// Fix: (1) rules.js openDoor — game entities pata hon to sirf
// asal door entity khulegi, plain state par purana vyavhaar;
// (2) sim.js har tick ghost opened/pending id prune karta hai,
// sirf rebuild par nahi. Poori jaanch: docs/DOOR-GHOST-WAVE37.md.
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
    name: 'door-ghost-fixture',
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

// --- Rule openDoor / closeDoor ghost id -----------------------------

test('rule openDoor ghost id: openedDoors mein nahi, hash control jaisa', () => {
  const mk = () => createSim(makeGame([start(1, 6), door('door-a', 20, 3), goal(24, 6)]));
  const s = mk();
  const control = mk();
  run(s, RIGHT, 10);
  run(control, RIGHT, 10);
  const applied = rule('openDoor', 'ghost-1').fire('switchPressed', {}, s);
  assert.equal(applied.length, 1, 'rule fire hua, record waisa hi');
  assert.equal(s.openedDoors.has('ghost-1'), false, 'ghost id khula nahi');
  run(s, NONE, 60);
  run(control, NONE, 60);
  assert.equal(s.openedDoors.size, 0);
  assert.equal(simHash(s), simHash(control), 'bina dikhne wale farak ke hash alag nahi');
});

test('dangling rule validateGame se nikalta hai, phir bhi ghost nahi banta', () => {
  // Darwaza delete, rule reh gaya: schema target existence nahi
  // jaanchta, isliye sim/rule raaste ko khud ghost rokna hai.
  const game = makeGame([start(1, 6), goal(24, 6)]);
  game.rules = [
    { id: 'r1', when: { event: 'coinCollected' }, then: { action: 'openDoor', doorId: 'ghost-1' } },
  ];
  assert.equal(validateGame(game).ok, true, 'dangling rule schema se nikal gaya');
  const s = createSim(game);
  createRuleEngine(game.rules).fire('coinCollected', { coins: 1 }, s);
  run(s, RIGHT, 120);
  assert.equal(s.openedDoors.size, 0, 'ghost openedDoors mein nahi');
});

test('ghost id ka darwaza baad mein add: band block, khula resurrect nahi', () => {
  const s = createSim(makeGame([start(1, 6), goal(24, 6)]));
  run(s, RIGHT, 10);
  rule('openDoor', 'ghost-1').fire('switchPressed', {}, s);
  run(s, NONE, 30); // koi entity-change nahi — pehle ghost yahin atka rehta tha
  s.game.entities.push(door('ghost-1', 12, 6, { keyId: 'silver' }));
  run(s, RIGHT, 400);
  assert.equal(s.openedDoors.has('ghost-1'), false);
  assert.equal(s.player.x + s.player.w, 12 * TS, 'naya darwaza band block karta hai');
  assert.equal(s.won, false);
});

test('rule openDoor coin ki id: coin door flip ho to bhi band block', () => {
  const s = createSim(
    makeGame([start(1, 6), { id: 'coin-1', type: 'coin', x: 12, y: 6 }, goal(24, 6)])
  );
  run(s, RIGHT, 10);
  rule('openDoor', 'coin-1').fire('switchPressed', {}, s);
  assert.equal(s.openedDoors.size, 0, 'coin ki id darwaza nahi kholti');
  run(s, NONE, 30);
  s.game.entities.find((e) => e.id === 'coin-1').type = 'door';
  run(s, RIGHT, 400);
  assert.equal(s.player.x + s.player.w, 12 * TS, 'flip hua darwaza band hai');
  assert.equal(s.won, false);
});

test('seedha ghusa ghost id agle tick prune (bina entity-change ke bhi)', () => {
  const mk = () => createSim(makeGame([start(1, 6), door('door-a', 20, 3), goal(24, 6)]));
  const s = mk();
  const control = mk();
  run(s, RIGHT, 10);
  run(control, RIGHT, 10);
  s.openedDoors.add('ghost-direct');
  s._pendingDoorCloses.add('ghost-pending');
  run(s, NONE, 1);
  run(control, NONE, 1);
  assert.equal(s.openedDoors.size, 0, 'ghost opened agle tick gaya');
  assert.equal(s._pendingDoorCloses.size, 0, 'ghost pending agle tick gaya');
  assert.equal(simHash(s), simHash(control));
});

test('rule closeDoor ghost id: pehle se ghusa ghost bhi saaf, pending nahi', () => {
  const s = createSim(makeGame([start(1, 6), door('door-a', 12, 6), goal(24, 6)]));
  run(s, NONE, 10);
  s.openedDoors.add('ghost-2');
  rule('closeDoor', 'ghost-2').fire('switchPressed', {}, s);
  assert.equal(s.openedDoors.size, 0);
  assert.equal(s._pendingDoorCloses.size, 0);
  // Coin ki id band karna bhi kuch nahi kholta/banata.
  const s2 = createSim(
    makeGame([start(8, 6), { id: 'coin-1', type: 'coin', x: 8, y: 6 }, goal(24, 6)])
  );
  s2.openedDoors.add('coin-1');
  rule('closeDoor', 'coin-1').fire('switchPressed', {}, s2);
  assert.equal(s2.openedDoors.size, 0);
  assert.equal(s2._pendingDoorCloses.size, 0);
  run(s2, NONE, 30);
  assert.equal(s2.openedDoors.size, 0);
});

test('rule openDoor plain state (bina game) purana vyavhaar waisa hi', () => {
  const plain = { openedDoors: new Set(), score: 0, lives: 3 };
  const applied = rule('openDoor', 'door-1').fire('switchPressed', {}, plain);
  assert.deepEqual(applied, [{ ruleId: 'r', action: 'openDoor', doorId: 'door-1' }]);
  assert.ok(plain.openedDoors.has('door-1'), 'bina entities jaankari ke purana raasta');
  const plainArr = { openedDoors: [], game: { entities: [door('door-1', 8, 6)] }, score: 0, lives: 3 };
  rule('openDoor', 'ghost-1').fire('switchPressed', {}, plainArr);
  assert.deepEqual(plainArr.openedDoors, [], 'array state mein bhi ghost nahi');
  rule('openDoor', 'door-1').fire('switchPressed', {}, plainArr);
  assert.deepEqual(plainArr.openedDoors, ['door-1'], 'asal darwaza array mein khulta hai');
});

test('switch ghost target: kuch nahi khulta, raasta saaf', () => {
  const s = createSim(
    makeGame([
      start(1, 6),
      { id: 'sw', type: 'switch', x: 3, y: 6, props: { targetId: 'ghost' } },
      goal(24, 6),
    ])
  );
  runUntil(s, RIGHT, (st) => st.won);
  assert.equal(s.openedDoors.size, 0);
});

// --- Chaabi se khula darwaza hataana --------------------------------

function keyOpenedSim() {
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
  assert.equal(s.won, false);
  return s;
}

test('chaabi se khula darwaza hatao, silver re-add wahi id: band block', () => {
  const s = keyOpenedSim();
  s.game.entities = s.game.entities.filter((e) => e.id !== 'door-a');
  run(s, NONE, 30);
  assert.equal(s.openedDoors.size, 0, 'khula id ghost nahi raha');
  s.game.entities.push(door('door-a', 14, 6, { keyId: 'silver' }));
  run(s, RIGHT, 400);
  assert.equal(s.player.x + s.player.w, 14 * TS, 'silver re-add band, gold chaabi nahi kholti');
  assert.equal(s.won, false);
});

test('chaabi se khula hatao, gold re-add: approach se pehle band, paas aane par chaabi khole', () => {
  const s = keyOpenedSim();
  s.game.entities = s.game.entities.filter((e) => e.id !== 'door-a');
  run(s, NONE, 10);
  s.game.entities.push(door('door-a', 14, 6, { keyId: 'gold' }));
  run(s, NONE, 10);
  assert.equal(s.openedDoors.has('door-a'), false, 'door se khula resurrect nahi');
  runUntil(s, RIGHT, (st) => st.won);
  assert.ok(s.openedDoors.has('door-a'), 'chaabi reach par asal mein khula');
});

// --- Add / remove / swap / in-place edit mid-sim --------------------

test('stacked splice swap: beech wala badlo, representative ids sahi, block waisa hi', () => {
  const s = createSim(
    makeGame([
      start(1, 6),
      door('door-a', 8, 6),
      door('door-b', 8, 6),
      door('door-c', 8, 6),
      goal(24, 6),
    ])
  );
  run(s, RIGHT, 300);
  assert.equal(s.player.x + s.player.w, 8 * TS);
  const idx = s.game.entities.findIndex((e) => e.id === 'door-b');
  s.game.entities.splice(idx, 1, door('door-d', 8, 6));
  run(s, RIGHT, 60);
  assert.equal(s.player.x + s.player.w, 8 * TS, 'swap ke baad bhi stacked block');
  assert.equal(s._doorReps.length, 1);
  assert.deepEqual(s._doorReps[0].ids, ['door-a', 'door-d', 'door-c']);
  assert.equal(s._doorReps[0].closedCount, 3);
});

test('do darwazon ki jagah in-place swap: khula a nayi jagah, band b purani jagah block', () => {
  const s = createSim(
    makeGame([start(1, 6), door('door-a', 8, 6), door('door-b', 12, 6), goal(24, 6)])
  );
  s.openedDoors.add('door-a');
  run(s, RIGHT, 20);
  const ea = s.game.entities.find((e) => e.id === 'door-a');
  const eb = s.game.entities.find((e) => e.id === 'door-b');
  [ea.x, eb.x] = [eb.x, ea.x];
  run(s, RIGHT, 400);
  assert.equal(s.player.x + s.player.w, 8 * TS, 'b ab 8 par hai aur band block karta hai');
  assert.deepEqual([...s.openedDoors], ['door-a'], 'a khula raha, ghost nahi');
});

test('in-place id edit: khula door-a door-b bana to band block, purana id gaya', () => {
  const s = createSim(makeGame([start(1, 6), door('door-a', 8, 6), goal(24, 6)]));
  s.openedDoors.add('door-a');
  run(s, RIGHT, 20);
  s.game.entities.find((e) => e.id === 'door-a').id = 'door-b';
  run(s, RIGHT, 300);
  assert.equal(s.openedDoors.size, 0, 'purana khula id ghost nahi');
  assert.equal(s.player.x + s.player.w, 8 * TS, 'naya id band block');
});

test('in-place keyId edit: silver se gold karne par paas khadi chaabi kholti hai', () => {
  const s = createSim(
    makeGame([
      start(1, 6),
      { id: 'key-gold', type: 'key', x: 3, y: 6, props: { keyId: 'gold' } },
      door('door-a', 8, 6, { keyId: 'silver' }),
      goal(24, 6),
    ])
  );
  run(s, RIGHT, 300);
  assert.equal(s.player.x + s.player.w, 8 * TS, 'silver darwaza gold se nahi khula');
  s.game.entities.find((e) => e.id === 'door-a').props.keyId = 'gold';
  runUntil(s, RIGHT, (st) => st.player.x > 9 * TS);
  assert.ok(s.openedDoors.has('door-a'), 'keyId edit live padha gaya');
});

test('entities array / entity object replace wahi id: khula darwaza khula rehta hai', () => {
  // Pehchan id se hai, object ref se nahi — poora array ya ek
  // entity object badalna (editor reload jaisa) khula darwaza
  // band nahi karta, aur ghost bhi nahi banata.
  const s = createSim(makeGame([start(1, 6), door('door-a', 12, 6), goal(24, 6)]));
  s.openedDoors.add('door-a');
  run(s, RIGHT, 10);
  s.game.entities = [start(1, 6), door('door-a', 12, 6), goal(24, 6)];
  run(s, NONE, 10);
  assert.deepEqual([...s.openedDoors], ['door-a']);
  const idx = s.game.entities.findIndex((e) => e.id === 'door-a');
  s.game.entities[idx] = door('door-a', 16, 6);
  runUntil(s, RIGHT, (st) => st.won);
  assert.deepEqual([...s.openedDoors], ['door-a'], 'nayi jagah bhi wahi khula darwaza');
});

test('stacked ghost+real ek cell: ghost rule ke baad dono add, real block', () => {
  const s = createSim(makeGame([start(1, 6), goal(24, 6)]));
  run(s, RIGHT, 10);
  rule('openDoor', 'ghost-s').fire('switchPressed', {}, s);
  s.game.entities.push(door('door-real', 12, 6), door('ghost-s', 12, 6));
  run(s, RIGHT, 400);
  assert.equal(s.openedDoors.size, 0, 'stacked ghost bhi khula nahi');
  assert.equal(s.player.x + s.player.w, 12 * TS);
  assert.equal(s._doorReps.length, 1, 'ek cell = ek representative');
  assert.equal(s._doorReps[0].closedCount, 2);
});

// --- Pending-hold kinare --------------------------------------------

function pendingSim() {
  const s = createSim(makeGame([start(1, 6), door('door-a', 5, 6), goal(24, 6)]));
  s.openedDoors.add('door-a');
  run(s, RIGHT, 35);
  assert.ok(s.player.x < 6 * TS && s.player.x + s.player.w > 5 * TS, 'doorway mein');
  rule('closeDoor', 'door-a').fire('switchPressed', {}, s);
  assert.ok(s._pendingDoorCloses.has('door-a'));
  return s;
}

test('pending darwaza in-place door move: pending band, nayi jagah block', () => {
  const s = pendingSim();
  s.game.entities.find((e) => e.id === 'door-a').x = 10;
  run(s, NONE, 30);
  assert.equal(s.openedDoors.size, 0, 'player nayi jagah par nahi, band ho gaya');
  assert.equal(s._pendingDoorCloses.size, 0);
  run(s, RIGHT, 400);
  assert.equal(s.player.x + s.player.w, 10 * TS, 'nayi jagah band block');
});

test('pending darwaza id edit doorway mein: pending/opened gaya, upar settle, chal kar utar', () => {
  const s = pendingSim();
  const xIn = s.player.x;
  s.game.entities.find((e) => e.id === 'door-a').id = 'door-b';
  run(s, NONE, 60);
  assert.equal(s.openedDoors.size, 0);
  assert.equal(s._pendingDoorCloses.size, 0, 'ghost pending nahi');
  assert.equal(s.player.x, xIn, 'side eject nahi');
  assert.equal(s.player.y, 6 * TS - s.player.h, 'band darwaze ke upar settle');
  run(s, RIGHT, 180);
  assert.ok(s.player.x > 6 * TS, 'chal kar paar utar gaya');
  assert.equal(s.player.y, 7 * TS - s.player.h);
});

test('pending darwaza remove+re-add ticks ke beech, nayi jagah: band ho jata hai', () => {
  const s = pendingSim();
  s.game.entities = s.game.entities.filter((e) => e.id !== 'door-a');
  s.game.entities.push(door('door-a', 12, 6));
  run(s, NONE, 30);
  assert.equal(s.openedDoors.size, 0, 'pending nayi jagah par poora hua');
  assert.equal(s._pendingDoorCloses.size, 0);
  run(s, RIGHT, 400);
  assert.equal(s.player.x + s.player.w, 12 * TS);
});

// --- Restart ke baad ghost ------------------------------------------

test('restart (session enterPlay dobara): ghost/open/pending sab saaf, hash fresh control', () => {
  const game = makeGame([start(1, 6), door('door-a', 8, 6), goal(24, 6)]);
  const session = createSession(game);
  enterPlay(session);
  session.sim.openedDoors.add('door-a');
  session.sim.openedDoors.add('ghost-old');
  session.sim._pendingDoorCloses.add('door-a');
  run(session.sim, RIGHT, 35);
  enterPlay(session); // khelte hue restart
  assert.equal(session.sim.tick, 0);
  assert.equal(session.sim.openedDoors.size, 0, 'restart par khula/ghost gaya');
  assert.equal(session.sim._pendingDoorCloses.size, 0);
  run(session.sim, RIGHT, 120);
  const control = createSim(game);
  run(control, RIGHT, 120);
  assert.equal(simHash(session.sim), simHash(control), 'restart hash fresh jaisa');
  assert.equal(session.sim.player.x + session.sim.player.w, 8 * TS, 'darwaza phir band block');
  exitToEdit(session);
  enterPlay(session);
  run(session.sim, RIGHT, 120);
  assert.equal(simHash(session.sim), simHash(control), 'edit se wapas play bhi fresh');
});

test('jeet ke baad sim frozen: remove par tick/hash nahi badalta, restart saaf karta hai', () => {
  // Honest limit pin: terminal state frozen hai, isliye jeet ke
  // baad entity hatane par ghost prune nahi chalta — par tick aur
  // hash bhi nahi badalte, aur naya sim/restart bilkul saaf hai.
  const game = makeGame([start(1, 6), door('door-a', 8, 6), goal(12, 6)]);
  const s = createSim(game);
  s.openedDoors.add('door-a');
  runUntil(s, RIGHT, (st) => st.won);
  const tickAtWin = s.tick;
  const hashAtWin = simHash(s);
  s.game.entities = s.game.entities.filter((e) => e.id !== 'door-a');
  run(s, NONE, 30);
  assert.equal(s.tick, tickAtWin, 'frozen tick');
  assert.equal(simHash(s), hashAtWin, 'frozen hash, ghost se bhi nahi badla');
  const fresh = createSim(game);
  assert.equal(fresh.openedDoors.size, 0, 'restart/fresh sim mein ghost nahi');
});

// --- simHash sthirta -------------------------------------------------

test('simHash: add/remove churn cycles ke baad control hash wahi', () => {
  const base = () => makeGame([start(1, 6), door('door-a', 20, 3), goal(24, 6)]);
  const control = createSim(base());
  run(control, RIGHT, 240);
  const s = createSim(base());
  for (let k = 0; k < 5; k++) {
    run(s, RIGHT, 24);
    s.game.entities.push(door(`temp-${k}`, 5, 2));
    run(s, RIGHT, 12);
    s.game.entities = s.game.entities.filter((e) => e.id !== `temp-${k}`);
    run(s, RIGHT, 12);
  }
  assert.equal(s.tick, control.tick);
  assert.equal(simHash(s), simHash(control), 'churn vyavhaar/hash nahi badalta');
});

test('simHash: ghost rule + stacked order ulta + dt substep, sab sthir', () => {
  const doors = [door('door-a', 8, 6), door('door-b', 8, 6), door('door-c', 11, 6)];
  const mk = (ds) => createSim(makeGame([start(1, 6), ...ds, goal(24, 6)]));
  const fwd = mk(doors);
  const rev = mk([...doors].reverse());
  rule('openDoor', 'ghost-x').fire('switchPressed', {}, fwd);
  rule('openDoor', 'ghost-x').fire('switchPressed', {}, rev);
  run(fwd, RIGHT, 300);
  run(rev, RIGHT, 300);
  assert.equal(fwd.openedDoors.size, 0);
  assert.equal(simHash(fwd), simHash(rev), 'order + ghost rule hash nahi badalte');

  const a = mk(doors);
  const b = mk(doors);
  rule('openDoor', 'ghost-x').fire('switchPressed', {}, a);
  for (let i = 0; i < 150; i++) stepSim(a, RIGHT, 1 / 30);
  for (let i = 0; i < 300; i++) stepSim(b, RIGHT, 1 / 60);
  assert.equal(simHash(a), simHash(b), '1/30 substep = 2x 1/60, ghost ke saath bhi');
});

test('doc naap ke saath hai, UNTESTED aur zero saaf likha hai', () => {
  const doc = readFileSync(
    new URL('../docs/DOOR-GHOST-WAVE37.md', import.meta.url),
    'utf8'
  );
  assert.match(doc, /Task 247/);
  assert.match(doc, /UNTESTED/);
  assert.match(doc, /[Uu]sers 0/);
  assert.match(doc, /₹0/);
});
