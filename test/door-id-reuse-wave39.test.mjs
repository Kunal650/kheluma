// Wave 39 Task 256: door id reuse ke aur kinare — id delete
// karke reuse (editor), rule openDoor/closeDoor dangling id,
// import/share decode se duplicate id, undo/redo se id wapas,
// entity cap ke paas id, switch/key se jude darwaze ka id reuse.
// Wave 35-38 ke ghost/resurrect fix ke upar ye editor/import
// raaste ki jaanch hai.
//
// Ek asal bug mila aur fix hua:
// editor ka nextEntityId suffix ko Number() se padhta tha.
// Import/share se aayi schema-valid id jaise `door-1e+21` ya
// `door-9007199254740991` par n itna bada ho jata tha ki
// `n += 1` float mein badalta hi nahi tha — naya darwaza
// rakhte hi editor hamesha ke liye atak jata tha (infinite
// loop, timeout se saabit). 128-char lambi id par agla number
// schema cap se bahar bhi ja sakta tha. Fix src/editor.js
// nextEntityId mein hai: suffix sirf shudh ank ho to BigInt
// mein gino, candidate cap se lamba ho to sabse chhota khaali
// number lo. Aam raasta waisa hi: sabse bade suffix se ek
// aage, sabse bada id delete karke naya rakho to wahi id
// reuse, beech wala hole reuse nahi.
// Poori jaanch: docs/DOOR-ID-REUSE-WAVE39.md.
// Real phone: UNTESTED (Node numbers only).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSim, stepSim, simHash } from '../src/sim.js';
import { createRuleEngine } from '../src/rules.js';
import {
  createEditor, placeEntity, removeEntity, undo, redo,
} from '../src/editor.js';
import { validateGame, MAX_ENTITIES, MAX_ENTITY_ID_CHARS } from '../src/schema.js';
import { importGameJSON } from '../src/transfer.js';
import { encodeShareLink, decodeShareHash } from '../src/share.js';

const TS = 32;
const NONE = {};
const RIGHT = { right: true };

function makeGame(entities, extra = {}) {
  const width = 28, height = 8, floorY = 7;
  const solid = new Array(width * height).fill(0);
  for (let x = 0; x < width; x++) solid[floorY * width + x] = 1;
  return {
    version: 1,
    name: 'door-id-reuse-fixture',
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
    ...extra,
  };
}

const start = (x = 1, y = 6) => ({ id: 'start-1', type: 'start', x, y });
const goal = (x = 24, y = 6) => ({ id: 'goal-1', type: 'goal', x, y });
const door = (id, x, y = 6, props) =>
  props ? { id, type: 'door', x, y, props } : { id, type: 'door', x, y };

function run(state, input, ticks) {
  for (let i = 0; i < ticks; i++) stepSim(state, input);
}
function runUntil(state, input, predicate, maxTicks = 600) {
  for (let i = 0; i < maxTicks && !predicate(state); i++) stepSim(state, input);
  assert.ok(predicate(state), 'runUntil predicate maxTicks mein nahi mila');
}
function assertValidUnique(game) {
  const check = validateGame(game);
  assert.equal(check.ok, true, `game valid: ${JSON.stringify(check.errors)}`);
  const ids = game.entities.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length, 'koi duplicate id nahi');
}

// --- Asal bug: badi/scientific suffix par editor atak jata tha ------

test('BUG: import ki door-1e+21 id par naya darwaza rakho — atakna nahi, door-1/door-2', () => {
  // Ye id schema-valid hai (non-empty, <=128 chars, unique) aur
  // import se seedha aa sakti hai. Pehle placeEntity yahin
  // infinite loop mein phansta tha: Number('1e+21') par n += 1
  // float mein badalta hi nahi tha aur candidate hamesha taken
  // rehta tha.
  const game = makeGame([start(), door('door-1e+21', 8), goal()]);
  const imported = importGameJSON(JSON.stringify(game));
  assert.equal(imported.ok, true, 'scientific id import valid hai');
  const editor = createEditor(imported.game);
  assert.equal(placeEntity(editor, 'door', 12, 6).id, 'door-1');
  assert.equal(placeEntity(editor, 'door', 14, 6).id, 'door-2');
  assertValidUnique(editor.game);
});

test('BUG kinara: 2^53 kinare ki suffix — 992 ke baad 993, atakna nahi', () => {
  const editor = createEditor(
    makeGame([start(), door('door-9007199254740991', 8), goal()])
  );
  assert.equal(placeEntity(editor, 'door', 12, 6).id, 'door-9007199254740992');
  // Pehle yahi dusra place atak jata tha (n += 1 no-op).
  assert.equal(placeEntity(editor, 'door', 14, 6).id, 'door-9007199254740993');
  assertValidUnique(editor.game);
});

test('BUG kinara: 128-char lambi id — agla id cap ke andar fallback, share decode se bhi', () => {
  const hugeId = `door-${'9'.repeat(123)}`;
  assert.equal(hugeId.length, MAX_ENTITY_ID_CHARS);
  const game = makeGame([start(), door(hugeId, 8), goal()]);
  assert.equal(validateGame(game).ok, true, '128-char id valid hai');

  const editor = createEditor(game);
  const placed = placeEntity(editor, 'door', 12, 6);
  assert.equal(placed.id, 'door-1', 'cap se lamba candidate nahi, khaali number');
  assert.ok(placed.id.length <= MAX_ENTITY_ID_CHARS);
  assertValidUnique(editor.game);

  // door-1 pehle se ho to fallback door-2 deta hai.
  const editor2 = createEditor(makeGame([start(), door(hugeId, 8), door('door-1', 10), goal()]));
  assert.equal(placeEntity(editor2, 'door', 12, 6).id, 'door-2');
  assertValidUnique(editor2.game);

  // Wahi game share link se decode karke rakho — wahi raasta.
  const encoded = encodeShareLink(game);
  assert.equal(encoded.ok, true);
  const decoded = decodeShareHash(encoded.hash);
  assert.equal(decoded.ok, true);
  assert.ok(decoded.game.entities.some((e) => e.id === hugeId), 'decode mein id waisi hi');
  const editor3 = createEditor(decoded.game);
  assert.equal(placeEntity(editor3, 'door', 12, 6).id, 'door-1');
  assertValidUnique(editor3.game);
});

test('suffix kinare: door-007 se door-8, door-0 se door-1, gair-ank suffix gine nahi', () => {
  const cases = [
    [['door-007'], 'door-8'], // leading zero: purana vyavhaar waisa hi
    [['door-0'], 'door-1'],
    [['door-2', 'door-10'], 'door-11'], // numeric, lexical nahi
    [['door-abc'], 'door-1'],
    [['door- 5'], 'door-1'], // Number() pehle 5 gin leta tha
    [['door-+5'], 'door-1'],
    [['door-5.0'], 'door-1'],
    [['coin-99'], 'door-1'], // dusri type ka suffix asar nahi karta
  ];
  for (const [ids, expected] of cases) {
    const entities = [start(), goal(), ...ids.map((id, i) =>
      id.startsWith('coin')
        ? { id, type: 'coin', x: 5 + i, y: 6 }
        : door(id, 5 + i))];
    const editor = createEditor(makeGame(entities));
    assert.equal(placeEntity(editor, 'door', 12, 6).id, expected, ids.join(','));
    assertValidUnique(editor.game);
  }
});

// --- Id delete karke reuse (editor) ---------------------------------

test('delete+reuse: sabse bada id reuse, beech wala hole reuse nahi, sab hatao to door-1', () => {
  const editor = createEditor(makeGame([start(), goal()]));
  assert.equal(placeEntity(editor, 'door', 5, 6).id, 'door-1');
  assert.equal(placeEntity(editor, 'door', 6, 6).id, 'door-2');
  assert.equal(removeEntity(editor, 'door-1'), true);
  assert.equal(placeEntity(editor, 'door', 7, 6).id, 'door-3', 'hole (door-1) reuse nahi');
  assert.equal(removeEntity(editor, 'door-3'), true);
  assert.equal(placeEntity(editor, 'door', 8, 6).id, 'door-3', 'sabse bada id reuse');
  assert.equal(removeEntity(editor, 'door-2'), true);
  assert.equal(removeEntity(editor, 'door-3'), true);
  // Dusri type rakhne se door id nahi banti; door phir door-1.
  assert.equal(placeEntity(editor, 'coin', 9, 6).id, 'coin-1');
  assert.equal(placeEntity(editor, 'door', 10, 6).id, 'door-1');
  assertValidUnique(editor.game);
});

test('switch se juda darwaza delete+reuse: ghost press kuch nahi, naya darwaza switch se khulta hai', () => {
  // Honest pin: id reuse par dangling switch target naye
  // darwaze se jud jata hai (pehchan id se hai). Delete ke
  // baad, re-place se pehle, switch ghost hai aur kuch nahi
  // kholta (Wave 37/38 wala raasta).
  const editor = createEditor(makeGame([start(), goal()]));
  assert.equal(placeEntity(editor, 'door', 8, 6).id, 'door-1');
  placeEntity(editor, 'switch', 3, 6, { targetId: 'door-1' });
  assert.equal(removeEntity(editor, 'door-1'), true);

  const ghostSim = createSim(editor.game);
  runUntil(ghostSim, RIGHT, (st) => st.won);
  assert.equal(ghostSim.openedDoors.size, 0, 'dangling switch ne ghost nahi khola');

  assert.equal(placeEntity(editor, 'door', 12, 6).id, 'door-1', 'wahi id reuse');
  const s = createSim(editor.game);
  runUntil(s, RIGHT, (st) => st.openedDoors.has('door-1'));
  runUntil(s, RIGHT, (st) => st.won);
  assertValidUnique(editor.game);
});

test('rule dangling id: delete ke baad openDoor/closeDoor ghost, reuse par rule naye darwaze par', () => {
  const rules = [
    { id: 'r-open', when: { event: 'switchPressed' }, then: { action: 'openDoor', doorId: 'door-1' } },
    { id: 'r-close', when: { event: 'coinCollected', count: 1 }, then: { action: 'closeDoor', doorId: 'door-1' } },
  ];
  const editor = createEditor(makeGame([start(), goal()], { rules }));
  assert.equal(placeEntity(editor, 'door', 8, 6).id, 'door-1');
  assert.equal(removeEntity(editor, 'door-1'), true);
  assert.equal(validateGame(editor.game).ok, true, 'dangling rule schema se nikal jata hai');

  const ghost = createSim(editor.game);
  const control = createSim(editor.game);
  const engine = createRuleEngine(rules);
  engine.fire('switchPressed', {}, ghost);
  engine.fire('coinCollected', { count: 1 }, ghost);
  run(ghost, RIGHT, 120);
  run(control, RIGHT, 120);
  assert.equal(ghost.openedDoors.size, 0, 'ghost openDoor ne kuch nahi khola');
  assert.equal(ghost._pendingDoorCloses.size, 0, 'ghost closeDoor ne pending nahi banaya');
  assert.equal(simHash(ghost), simHash(control), 'ghost rule hash control jaisa');

  // Wahi id reuse: rule ab naye darwaze ko kholta/band karta hai.
  assert.equal(placeEntity(editor, 'door', 12, 6).id, 'door-1');
  const s = createSim(editor.game);
  createRuleEngine([rules[0]]).fire('switchPressed', {}, s);
  assert.ok(s.openedDoors.has('door-1'), 'reuse par openDoor naye darwaze par laga');
  createRuleEngine([rules[1]]).fire('coinCollected', { count: 1 }, s);
  assert.equal(s.openedDoors.size, 0, 'closeDoor ne wahi darwaza band kiya');
  run(s, RIGHT, 400);
  assert.equal(s.player.x + s.player.w, 12 * TS, 'band darwaza block karta hai');
  assert.equal(s.won, false);
});

test('chaabi id reuse: gold chaabi hata, nayi chaabi key-1 — gold darwaza nahi khulta', () => {
  const editor = createEditor(makeGame([start(), goal()]));
  assert.equal(placeEntity(editor, 'key', 3, 6, { keyId: 'gold' }).id, 'key-1');
  assert.equal(placeEntity(editor, 'door', 8, 6, { keyId: 'gold' }).id, 'door-1');
  assert.equal(removeEntity(editor, 'key-1'), true);
  assert.equal(placeEntity(editor, 'key', 3, 6).id, 'key-1', 'chaabi id reuse, props nahi aaye');

  const s = createSim(editor.game);
  run(s, RIGHT, 400);
  assert.ok(s.keys.has('key-1'), 'bina props chaabi apni id deti hai');
  assert.equal(s.keys.has('gold'), false, 'purani gold pehchan reuse se wapas nahi aayi');
  assert.equal(s.player.x + s.player.w, 8 * TS, 'gold darwaza band block');
  assert.equal(s.won, false);

  // Darwaze ka keyId hi 'key-1' ho to reuse wali chaabi use kholti
  // hai — pehchan id se hai, ye pin hai, feature ka daava nahi.
  const editor2 = createEditor(makeGame([
    start(),
    { id: 'key-1', type: 'key', x: 3, y: 6 },
    door('door-1', 8, 6, { keyId: 'key-1' }),
    goal(),
  ]));
  const s2 = createSim(editor2.game);
  runUntil(s2, RIGHT, (st) => st.won);
});

// --- Undo/redo se id wapas -------------------------------------------

test('undo/redo: place-undo-place wahi id, redo saaf; remove-place reuse ka poora chakkar', () => {
  const editor = createEditor(makeGame([start(), goal()]));
  assert.equal(placeEntity(editor, 'door', 5, 6).id, 'door-1');
  assert.equal(undo(editor), true);
  assert.equal(editor.game.entities.some((e) => e.type === 'door'), false);
  assert.equal(placeEntity(editor, 'door', 9, 6).id, 'door-1', 'undo ke baad wahi id reuse');
  assert.equal(redo(editor), false, 'naya action redo saaf karta hai');
  assertValidUnique(editor.game);

  // remove -> reuse place -> undo (naya gaya) -> undo (purana
  // wapas, apni jagah/props ke saath) -> redo -> redo.
  const ed2 = createEditor(makeGame([start(), goal()]));
  placeEntity(ed2, 'door', 5, 6, { keyId: 'gold' });
  assert.equal(removeEntity(ed2, 'door-1'), true);
  assert.equal(placeEntity(ed2, 'door', 12, 6).id, 'door-1');
  assertValidUnique(ed2.game);

  assert.equal(undo(ed2), true);
  assert.equal(ed2.game.entities.some((e) => e.id === 'door-1'), false, 'naya darwaza undo se gaya');
  assert.equal(undo(ed2), true);
  const restored = ed2.game.entities.find((e) => e.id === 'door-1');
  assert.equal(restored.x, 5, 'purana darwaza apni jagah wapas');
  assert.deepEqual(restored.props, { keyId: 'gold' }, 'props bhi wapas');
  assertValidUnique(ed2.game);

  assert.equal(redo(ed2), true);
  assert.equal(ed2.game.entities.some((e) => e.id === 'door-1'), false, 'redo se phir hata');
  assert.equal(redo(ed2), true);
  const replaced = ed2.game.entities.find((e) => e.id === 'door-1');
  assert.equal(replaced.x, 12, 'redo se naya darwaza wapas, duplicate nahi');
  assert.equal(ed2.game.entities.filter((e) => e.id === 'door-1').length, 1);
  assertValidUnique(ed2.game);
});

test('undo/redo: start badlo to start-1 reuse, undo purana start, redo naya', () => {
  const editor = createEditor(makeGame([start(1), goal()]));
  const moved = placeEntity(editor, 'start', 6, 6);
  assert.equal(moved.id, 'start-1', 'purana start hata, id reuse');
  assert.equal(editor.game.entities.filter((e) => e.type === 'start').length, 1);
  assert.equal(undo(editor), true);
  assert.equal(editor.game.entities.find((e) => e.type === 'start').x, 1);
  assert.equal(redo(editor), true);
  assert.equal(editor.game.entities.find((e) => e.type === 'start').x, 6);
  assertValidUnique(editor.game);
});

// --- Import/share decode se duplicate id ------------------------------

test('import duplicate id: darwaza-darwaza aur darwaza-coin dono reject, game null', () => {
  for (const entities of [
    [start(), door('door-1', 8), door('door-1', 8), goal()], // stacked duplicate
    [start(), door('door-1', 8), door('door-1', 12), goal()], // alag cell duplicate
    [start(), door('door-1', 8), { id: 'door-1', type: 'coin', x: 5, y: 6 }, goal()],
  ]) {
    const imported = importGameJSON(JSON.stringify(makeGame(entities)));
    assert.equal(imported.ok, false);
    assert.equal(imported.game, null);
    assert.ok(imported.errors.some((e) => e.code === 'DUPLICATE_ID'));
    const encoded = encodeShareLink(makeGame(entities));
    assert.equal(encoded.ok, false, 'duplicate wala game share bhi nahi banta');
    assert.ok(encoded.errors.some((e) => e.code === 'DUPLICATE_ID'));
  }
});

test('share roundtrip: id waisi hi, decode ke baad naya darwaza takrata nahi', () => {
  const game = makeGame([start(), door('door-1', 8), door('door-2', 12), goal()]);
  const encoded = encodeShareLink(game);
  assert.equal(encoded.ok, true);
  const decoded = decodeShareHash(encoded.hash);
  assert.equal(decoded.ok, true);
  assert.deepEqual(
    decoded.game.entities.map((e) => e.id),
    game.entities.map((e) => e.id)
  );
  const editor = createEditor(decoded.game);
  assert.equal(placeEntity(editor, 'door', 16, 6).id, 'door-3');
  assertValidUnique(editor.game);
});

// --- Entity cap ke paas id ---------------------------------------------

test('cap par: place mana, darwaza hata kar rakho to wahi id reuse aur game valid', () => {
  const entities = [start(), goal(), door('door-1', 8)];
  for (let i = 1; entities.length < MAX_ENTITIES; i++) {
    entities.push({ id: `coin-${i}`, type: 'coin', x: i % 28, y: 6 });
  }
  assert.equal(entities.length, MAX_ENTITIES);
  const editor = createEditor(makeGame(entities));
  assert.equal(placeEntity(editor, 'door', 12, 6), null, 'cap par naya darwaza mana');
  assert.equal(editor.game.entities.length, MAX_ENTITIES, 'mana hone par kuch badla nahi');

  assert.equal(removeEntity(editor, 'door-1'), true);
  assert.equal(placeEntity(editor, 'door', 12, 6).id, 'door-1', 'cap ke paas bhi wahi reuse');
  assert.equal(editor.game.entities.length, MAX_ENTITIES);
  assertValidUnique(editor.game);

  // Cap par start badalna phir bhi hota hai (purana hat-ta hai).
  const moved = placeEntity(editor, 'start', 2, 6);
  assert.equal(moved.id, 'start-1');
  assert.equal(editor.game.entities.length, MAX_ENTITIES);
  assertValidUnique(editor.game);
});

test('cap ke paas huge id: coin hata kar darwaza rakho, fallback id valid aur unique', () => {
  const hugeId = `door-${'9'.repeat(123)}`;
  const entities = [start(), goal(), door(hugeId, 8)];
  for (let i = 1; entities.length < MAX_ENTITIES; i++) {
    entities.push({ id: `coin-${i}`, type: 'coin', x: i % 28, y: 6 });
  }
  const editor = createEditor(makeGame(entities));
  assert.equal(placeEntity(editor, 'door', 12, 6), null, 'cap par mana');
  assert.equal(removeEntity(editor, 'coin-1'), true);
  const placed = placeEntity(editor, 'door', 12, 6);
  assert.equal(placed.id, 'door-1');
  assert.ok(placed.id.length <= MAX_ENTITY_ID_CHARS);
  assertValidUnique(editor.game);
});

// --- simHash sthirta -----------------------------------------------------

test('simHash: delete karke wahi cell re-place — game aur hash control jaisa, darwaza band', () => {
  const editor = createEditor(makeGame([start(), goal()]));
  placeEntity(editor, 'door', 8, 6);
  const original = JSON.parse(JSON.stringify(editor.game));
  assert.equal(removeEntity(editor, 'door-1'), true);
  assert.equal(placeEntity(editor, 'door', 8, 6).id, 'door-1');
  assert.deepEqual(editor.game, original, 'reuse se game bilkul waisa hi');

  const s = createSim(editor.game);
  const control = createSim(original);
  run(s, RIGHT, 300);
  run(control, RIGHT, 300);
  assert.equal(s.openedDoors.size, 0, 're-place darwaza band hai');
  assert.equal(s.player.x + s.player.w, 8 * TS, 'band block');
  assert.equal(simHash(s), simHash(control), 'hash control jaisa');
});

test('doc naap ke saath hai, UNTESTED aur zero saaf likha hai', () => {
  const doc = readFileSync(
    new URL('../docs/DOOR-ID-REUSE-WAVE39.md', import.meta.url),
    'utf8'
  );
  assert.match(doc, /Task 256/);
  assert.match(doc, /UNTESTED/);
  assert.match(doc, /[Uu]sers 0/);
  assert.match(doc, /₹0/);
});
