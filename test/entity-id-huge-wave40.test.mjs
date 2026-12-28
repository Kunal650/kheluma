// Wave 40 Task 261: entity id huge/weird kinare, door se aage.
// Wave 39 mein door id huge (door-1e+21, 2^53, 128-char) par
// editor infinite loop fix hua tha (nextEntityId BigInt+cap
// fallback). Yahan baaki saare entity types (start/coin/key/
// checkpoint/goal/hazard/enemy/movingPlatform/signboard/switch)
// aur baaki raaste (import/share/remix/template/undo-redo/
// keyboard place/cap 2000/sim/validator/rules) par wahi kinare:
// huge ank, negative, leading zeros, unicode/emoji id,
// duplicate huge.
//
// Ek asal bug mila aur fix hua (src/rules.js): entity-reference
// rule param (doorId/switchId/checkpointId) 64-char pattern par
// rukta tha, jabki entity id cap 128 hai aur editor import ki
// lambi suffix ke baad 65..128-char id khud mint karta hai.
// Editor ka banaya darwaza rule target ban hi nahi sakta tha:
// picker (ruleTargetChoices) khaali, defaultRuleParams {},
// coerce/validate BAD_PARAM, game+rule invalid, share encode
// fail, aur import us rule ko chupke se drop kar deta tha
// (INVALID_RULE_DROPPED). Fix: entity-ref param ka pattern
// 128 tak (charset waisa hi, ../etc ab bhi BAD_PARAM); rule ki
// apni id 64 hi rehti hai. Emoji/unicode entity id rule param
// mein ab bhi nahi chalti — ye honest limit doc mein pin hai;
// switch props targetId se wahi darwaza sim mein khulta hai.
// Poori jaanch: docs/ENTITY-ID-HUGE-WAVE40.md.
// Real phone: UNTESTED (Node numbers only).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSim, stepSim, simHash } from '../src/sim.js';
import {
  validateRules, ruleTargetChoices, defaultRuleParams,
  coerceRuleParams, createRuleEngine,
} from '../src/rules.js';
import {
  createEditor, placeEntity, removeEntity, undo, redo, gameHash,
} from '../src/editor.js';
import {
  validateGame, ENTITY_TYPES, MAX_ENTITIES, MAX_ENTITY_ID_CHARS,
} from '../src/schema.js';
import { importGameJSON, exportGameJSON } from '../src/transfer.js';
import { encodeShareLink, decodeShareHash, remixCopy } from '../src/share.js';
import { TEMPLATES, templateCopy } from '../src/templates.js';
import { startRemix } from '../src/remix.js';
import { landingRemix } from '../src/landing.js';
import {
  createEditorKeysState, handleEditorKey, ENTITY_CHOICES,
} from '../src/editor-keys.js';
import { validateLevel } from '../src/validator.js';
import { createTextCard, signboardCardHTML } from '../src/signboard.js';
import { eraseAt } from '../src/erase-entity.js';

const RIGHT = { right: true };

function makeGame(entities, extra = {}) {
  const width = 28, height = 8, floorY = 7;
  const solid = new Array(width * height).fill(0);
  for (let x = 0; x < width; x++) solid[floorY * width + x] = 1;
  return {
    version: 1,
    name: 'entity-id-huge-fixture',
    tileSize: 32,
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

const start = (id = 'start-1', x = 1) => ({ id, type: 'start', x, y: 6 });
const goal = (id = 'goal-1') => ({ id, type: 'goal', x: 24, y: 6 });
const ent = (id, type, x = 8, props) =>
  props ? { id, type, x, y: 6, props } : { id, type, x, y: 6 };
// Maujuda entity ke saath valid game: start/goal apni jagah.
function gameWith(id, type, extra = {}) {
  const base = type === 'start' ? [goal()]
    : type === 'goal' ? [start()]
    : [start(), goal()];
  return makeGame([...base, ent(id, type)], extra);
}
function assertValidUnique(game) {
  const check = validateGame(game);
  assert.equal(check.ok, true, `game valid: ${JSON.stringify(check.errors)}`);
  const ids = game.entities.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length, 'koi duplicate id nahi');
  for (const id of ids) assert.ok(id.length <= MAX_ENTITY_ID_CHARS, id);
}
function runUntil(state, predicate, maxTicks = 900) {
  for (let i = 0; i < maxTicks && !predicate(state); i++) stepSim(state, RIGHT);
  assert.ok(predicate(state), 'runUntil predicate maxTicks mein nahi mila');
}

// --- Har type: scientific/negative/leading-zero/unicode suffix ------

test('har type: 1e+21/negative/leading-zero/unicode-digit/emoji suffix par atakna nahi', () => {
  // suffix -> pehla naya number (start khaas hai: naya start
  // purane ko hatata hai, isliye hamesha start-1).
  const cases = [
    ['1e+21', 1], ['-5', 1], ['0007', 8], ['0', 1],
    ['५', 1], ['٥', 1], ['５', 1], ['🪙', 1],
    [' 5', 1], ['+5', 1], ['5.0', 1], ['0x10', 1],
    ['Infinity', 1], ['NaN', 1], ['1_000', 1],
  ];
  for (const type of ENTITY_TYPES) {
    for (const [suffix, first] of cases) {
      const editor = createEditor(gameWith(`${type}-${suffix}`, type));
      const p1 = placeEntity(editor, type, 12, 6);
      const p2 = placeEntity(editor, type, 14, 6);
      if (type === 'start') {
        assert.equal(p1.id, 'start-1', `${type}-${suffix}`);
        assert.equal(p2.id, 'start-1', 'har naya start purane ko hatata hai');
        assert.equal(
          editor.game.entities.filter((e) => e.type === 'start').length, 1);
      } else {
        assert.equal(p1.id, `${type}-${first}`, `${type}-${suffix}`);
        assert.equal(p2.id, `${type}-${first + 1}`, `${type}-${suffix} dusra`);
      }
      assertValidUnique(editor.game);
    }
  }
});

test('har type: 2^53 kinara BigInt se aage badhta hai, start cross-type prefix se', () => {
  for (const type of ENTITY_TYPES) {
    if (type === 'start') continue; // neeche alag se
    const editor = createEditor(gameWith(`${type}-9007199254740991`, type));
    assert.equal(placeEntity(editor, type, 12, 6).id, `${type}-9007199254740992`, type);
    assert.equal(placeEntity(editor, type, 14, 6).id, `${type}-9007199254740993`, type);
    assertValidUnique(editor.game);
  }
  // Start apna huge id khud hatata hai -> start-1; lekin coin
  // ke paas start-<huge> id ho to naya start uske aage mint hota
  // hai (prefix gin-ti hai, type nahi — Wave 39 wala vyavhaar).
  const ed1 = createEditor(gameWith('start-9007199254740991', 'start'));
  assert.equal(placeEntity(ed1, 'start', 12, 6).id, 'start-1');
  const ed2 = createEditor(makeGame([
    start(), goal(), ent('start-9007199254740991', 'coin'),
  ]));
  assert.equal(placeEntity(ed2, 'start', 12, 6).id, 'start-9007199254740992');
  assertValidUnique(ed2.game);
  // Ulta bhi: coin ke paas door-<huge> ho to darwaza uske aage.
  const ed3 = createEditor(makeGame([
    start(), goal(), ent('door-9007199254740991', 'coin'),
  ]));
  assert.equal(placeEntity(ed3, 'door', 12, 6).id, 'door-9007199254740992');
  assert.equal(placeEntity(ed3, 'coin', 13, 6).id, 'coin-1');
  assertValidUnique(ed3.game);
});

test('har type: 128-char id import/share/remix se exact, naya fallback type-1', () => {
  for (const type of ENTITY_TYPES) {
    const hugeId = `${type}-${'9'.repeat(MAX_ENTITY_ID_CHARS - type.length - 1)}`;
    assert.equal(hugeId.length, MAX_ENTITY_ID_CHARS, type);
    const game = gameWith(hugeId, type);
    assert.equal(validateGame(game).ok, true, type);

    const imported = importGameJSON(JSON.stringify(game));
    assert.equal(imported.ok, true, `${type} import`);
    assert.ok(imported.game.entities.some((e) => e.id === hugeId));

    const encoded = encodeShareLink(game);
    assert.equal(encoded.ok, true, `${type} share encode`);
    const decoded = decodeShareHash(encoded.hash);
    assert.equal(decoded.ok, true, `${type} share decode`);
    assert.ok(decoded.game.entities.some((e) => e.id === hugeId));

    const remixed = remixCopy(decoded.game);
    assert.ok(remixed.entities.some((e) => e.id === hugeId), `${type} remixCopy`);
    assertValidUnique(remixed);

    const editor = createEditor(remixed);
    assert.equal(placeEntity(editor, type, 12, 6).id, `${type}-1`, type);
    assertValidUnique(editor.game);
  }
  // Landing remix raasta bhi huge id exact rakhta hai.
  const hugeCoin = `coin-${'9'.repeat(123)}`;
  const enc = encodeShareLink(gameWith(hugeCoin, 'coin'));
  const landed = landingRemix(enc.hash);
  assert.equal(landed.ok, true);
  assert.ok(landed.game.entities.some((e) => e.id === hugeCoin));
  const editor = createEditor(landed.game);
  assert.equal(placeEntity(editor, 'coin', 12, 6).id, 'coin-1');
  assertValidUnique(editor.game);
});

test('cap kinara: 127-char all-9 se 128, 128-char 1+zeros se +1, leading-zero 128 se chhota', () => {
  const cases = [
    [`coin-${'9'.repeat(122)}`, `coin-1${'0'.repeat(122)}`], // 127 -> 128
    [`coin-1${'0'.repeat(122)}`, `coin-1${'0'.repeat(121)}1`], // 128, wahi lambai
    [`coin-${'0'.repeat(122)}7`, 'coin-8'], // 128-char, value 7
    [`coin-${'0'.repeat(123)}`, 'coin-1'], // value 0
    [`movingPlatform-${'9'.repeat(112)}`, `movingPlatform-1${'0'.repeat(112)}`],
  ];
  for (const [id, expected] of cases) {
    const type = id.slice(0, id.indexOf('-'));
    const editor = createEditor(gameWith(id, type));
    const placed = placeEntity(editor, type, 12, 6);
    assert.equal(placed.id, expected, id.slice(0, 24));
    assert.ok(placed.id.length <= MAX_ENTITY_ID_CHARS);
    assertValidUnique(editor.game);
  }
  // Leading-zero parivaar: coin-1/01/001/0001 chaaro alag id,
  // duplicate nahi; agla coin-2.
  const ed = createEditor(makeGame([
    start(), goal(),
    ent('coin-1', 'coin', 3), ent('coin-01', 'coin', 4),
    ent('coin-001', 'coin', 5), ent('coin-0001', 'coin', 6),
  ]));
  assertValidUnique(ed.game);
  assert.equal(placeEntity(ed, 'coin', 12, 6).id, 'coin-2');
  // Fallback ke chhote number dusri type ke paas hon to aage.
  const hugeCoin = `coin-${'9'.repeat(123)}`;
  const ed2 = createEditor(makeGame([
    start(), goal(), ent(hugeCoin, 'coin'),
    ent('coin-1', 'door', 9), ent('coin-2', 'enemy', 10),
  ]));
  assert.equal(placeEntity(ed2, 'coin', 12, 6).id, 'coin-3');
  assertValidUnique(ed2.game);
});

// --- Duplicate huge / unicode-emoji id --------------------------------

test('duplicate huge: import/share reject DUPLICATE_ID, remixCopy dup ko valid nahi banata', () => {
  const huge = `coin-${'9'.repeat(123)}`;
  for (const entities of [
    [start(), goal(), ent(huge, 'coin'), ent(huge, 'coin', 9)],
    [start(), goal(), ent(huge, 'coin'), ent(huge, 'enemy', 9)],
    [start(), goal(), ent('coin-🪙', 'coin'), ent('coin-🪙', 'key', 9)],
  ]) {
    const game = makeGame(entities);
    const imported = importGameJSON(JSON.stringify(game));
    assert.equal(imported.ok, false);
    assert.equal(imported.game, null);
    assert.ok(imported.errors.some((e) => e.code === 'DUPLICATE_ID'));
    const encoded = encodeShareLink(game);
    assert.equal(encoded.ok, false);
    assert.ok(encoded.errors.some((e) => e.code === 'DUPLICATE_ID'));
    // remixCopy validate nahi karta (caller decode pehle karta
    // hai) — dup waisa hi rehta hai, valid hone ka jhootha
    // daava nahi; share encode phir bhi reject karta hai.
    const remixed = remixCopy(game);
    assert.equal(validateGame(remixed).ok, false);
    assert.equal(encodeShareLink(remixed).ok, false);
  }
});

test('unicode/emoji/weird id: import/share exact roundtrip, agla id saaf', () => {
  const ids = [
    'coin-🪙', '🪙🪙', 'coin-५', 'coin-٥', 'coin-５',
    'coin-\u200b1', 'coin-\u202e1', 'coin-\u00e9', 'coin-e\u0301',
    'signboard-"><script>alert(1)</script>', 'coin-</script>',
    '__proto__', 'constructor', 'coin-1 ', ' coin-1', 'COIN-1',
  ];
  for (const id of ids) {
    const game = makeGame([start(), goal(), ent(id, 'coin')]);
    assert.equal(validateGame(game).ok, true, JSON.stringify(id));
    const imported = importGameJSON(JSON.stringify(game));
    assert.equal(imported.ok, true, JSON.stringify(id));
    assert.equal(imported.game.entities[2].id, id, 'import exact');
    const decoded = decodeShareHash(encodeShareLink(game).hash);
    assert.equal(decoded.ok, true, JSON.stringify(id));
    assert.equal(decoded.game.entities[2].id, id, 'share exact');
    const editor = createEditor(game);
    assert.equal(placeEntity(editor, 'coin', 12, 6).id, 'coin-1', JSON.stringify(id));
    assertValidUnique(editor.game);
  }
  // Emoji lambai UTF-16 units mein: 64 emoji = 128 valid,
  // 65 = 130 BAD_ENTITY_ID (import bhi reject).
  for (const [n, ok] of [[64, true], [65, false]]) {
    const game = makeGame([start(), goal(), ent('🪙'.repeat(n), 'coin')]);
    assert.equal(validateGame(game).ok, ok, `${n} emoji`);
    if (!ok) {
      assert.ok(validateGame(game).errors.some((e) => e.code === 'BAD_ENTITY_ID'));
      assert.equal(importGameJSON(JSON.stringify(game)).ok, false);
      assert.equal(encodeShareLink(game).ok, false);
    }
  }
  // Composed/decomposed aur zero-width wale coin-1 se alag hain:
  // teeno collect hote hain, score 3.
  const game = makeGame([
    start(), goal(),
    ent('coin-\u00e9', 'coin', 3), ent('coin-e\u0301', 'coin', 4),
    ent('coin-\u200b1', 'coin', 5), ent('__proto__', 'coin', 6),
  ]);
  const s = createSim(game);
  runUntil(s, (st) => st.won);
  assert.equal(s.score, 4);
  assert.equal(s.collected.size, 4);
  // Signboard weird id HTML mein escaped, markup nahi banta.
  const card = createTextCard({
    id: 'signboard-"><script>alert(1)</script>', type: 'signboard',
    x: 3, y: 6, props: { text: 'hi' },
  });
  const html = signboardCardHTML(card, 'en');
  assert.ok(!html.includes('<script>'), html);
  assert.ok(html.includes('&quot;&gt;&lt;script&gt;'), html);
  // Erase raasta emoji id wali entity ko exact pehchanta hai.
  assert.equal(eraseAt(gameWith('enemy-🪙', 'enemy'), 8, 6).entity.id, 'enemy-🪙');
});

// --- Keyboard / template / undo-redo raaste ----------------------------

test('keyboard place: har choice huge maujuda id par saaf id deta hai', () => {
  for (let i = 0; i < ENTITY_CHOICES.length; i++) {
    const state = createEditorKeysState({
      width: 28, height: 8, x: 12, y: 6, entityIndex: i,
    });
    const { intent } = handleEditorKey(state, { key: 'Enter', shiftKey: true });
    assert.equal(intent.type, 'placeEntity');
    const type = intent.entityType;
    const editor = createEditor(gameWith(`${type}-1e+21`, type));
    const placed = placeEntity(
      editor, intent.entityType, intent.x, intent.y, intent.entityProps);
    assert.equal(placed.id, `${type}-1`, `choice ${i} ${type}`);
    if (intent.entityProps) assert.deepEqual(placed.props, intent.entityProps);
    assertValidUnique(editor.game);
  }
});

test('template/remix: har template copy valid, har type place valid-unique', () => {
  for (const tpl of TEMPLATES) {
    for (const game of [templateCopy(tpl.id), startRemix(tpl.id)]) {
      assertValidUnique(game);
      const editor = createEditor(game);
      for (const type of ENTITY_TYPES) {
        const placed = placeEntity(editor, type, 1, 1);
        assert.ok(placed, `${tpl.id} ${type}`);
        assert.ok(placed.id.length <= MAX_ENTITY_ID_CHARS);
      }
      assertValidUnique(editor.game);
    }
  }
});

test('undo/redo huge: fallback place, huge remove, huge start badlav — exact wapas', () => {
  const hugeEnemy = `enemy-${'9'.repeat(122)}`;
  const editor = createEditor(gameWith(hugeEnemy, 'enemy'));
  assert.equal(placeEntity(editor, 'enemy', 12, 6).id, 'enemy-1');
  assert.equal(undo(editor), true);
  assert.deepEqual(editor.game.entities.map((e) => e.id),
    ['start-1', 'goal-1', hugeEnemy]);
  assert.equal(redo(editor), true);
  assertValidUnique(editor.game);
  assert.equal(removeEntity(editor, hugeEnemy), true);
  assert.equal(undo(editor), true);
  assert.ok(editor.game.entities.some((e) => e.id === hugeEnemy), 'huge exact wapas');
  assertValidUnique(editor.game);

  const hugeStart = `start-${'9'.repeat(122)}`;
  const ed2 = createEditor(gameWith(hugeStart, 'start'));
  assert.equal(placeEntity(ed2, 'start', 5, 6).id, 'start-1');
  assert.equal(undo(ed2), true);
  assert.equal(ed2.game.entities.find((e) => e.type === 'start').id, hugeStart);
  assert.equal(redo(ed2), true);
  assert.equal(ed2.game.entities.find((e) => e.type === 'start').x, 5);
  assertValidUnique(ed2.game);
});

// --- Cap 2000 ke saath huge ---------------------------------------------

test('cap 2000: huge id har type ke saath place mana, hatao to fallback, share/export roundtrip', () => {
  const entities = [start(), goal()];
  for (const type of ENTITY_TYPES.filter((t) => t !== 'start')) {
    entities.push(ent(
      `${type}-${'9'.repeat(MAX_ENTITY_ID_CHARS - type.length - 1)}`, type));
  }
  for (let i = 1; entities.length < MAX_ENTITIES; i++) {
    entities.push(ent(`coin-${i}`, 'coin', i % 28));
  }
  assert.equal(entities.length, MAX_ENTITIES);
  const game = makeGame(entities);
  assertValidUnique(game);

  const editor = createEditor(game);
  for (const type of ENTITY_TYPES.filter((t) => t !== 'start')) {
    assert.equal(placeEntity(editor, type, 12, 6), null, `cap par ${type} mana`);
  }
  assert.equal(editor.game.entities.length, MAX_ENTITIES, 'mana par kuch badla nahi');
  // Cap par start badlav hota hai (purana hat-ta hai).
  assert.equal(placeEntity(editor, 'start', 2, 6).id, 'start-1');
  assert.equal(editor.game.entities.length, MAX_ENTITIES);
  // Ek coin hatao: huge enemy ke bawjood fallback enemy-1.
  assert.equal(removeEntity(editor, 'coin-1'), true);
  assert.equal(placeEntity(editor, 'enemy', 12, 6).id, 'enemy-1');
  assertValidUnique(editor.game);

  // Cap par share + export/import roundtrip: id exact, hash waisa.
  const encoded = encodeShareLink(game);
  assert.equal(encoded.ok, true);
  const decoded = decodeShareHash(encoded.hash);
  assert.equal(decoded.ok, true);
  assert.equal(decoded.game.entities.length, MAX_ENTITIES);
  assert.deepEqual(decoded.game.entities.map((e) => e.id),
    game.entities.map((e) => e.id));
  const exported = exportGameJSON(game);
  assert.equal(exported.ok, true);
  const reimported = importGameJSON(exported.text);
  assert.equal(reimported.ok, true);
  assert.equal(gameHash(reimported.game), gameHash(game));
});

// --- Sim/validator huge+unicode -----------------------------------------

test('sim/validator: huge+unicode id wali poori game jeet-ti hai, hash control jaisa', () => {
  const keyId = 'k'.repeat(MAX_ENTITY_ID_CHARS);
  const game = makeGame([
    start(), goal(),
    ent('coin-🪙', 'coin', 3),
    ent(`key-${'9'.repeat(124)}`, 'key', 4, { keyId }),
    ent('checkpoint-1e+21', 'checkpoint', 5),
    ent('signboard-"><b>', 'signboard', 6, { text: 'hi' }),
    ent('switch--5', 'switch', 7, { targetId: 'door-🪙' }),
    ent('door-🪙', 'door', 10),
    { id: 'movingPlatform-1e+21', type: 'movingPlatform', x: 15, y: 4 },
    ent(`enemy-${'9'.repeat(122)}`, 'enemy', 26, { speed: 0 }),
    ent(`hazard-${'9'.repeat(121)}`, 'hazard', 27),
  ]);
  assertValidUnique(game);
  const level = validateLevel(game);
  assert.equal(level.ok, true, JSON.stringify(level.errors));

  const run = () => {
    const s = createSim(game);
    runUntil(s, (st) => st.won);
    return s;
  };
  const s = run();
  const control = run();
  assert.equal(s.score, 1);
  assert.ok(s.keys.has(keyId), '128-char keyId mila');
  assert.ok(s.openedDoors.has('door-🪙'), 'switch ne emoji darwaza khola');
  assert.equal(s.checkpointId, 'checkpoint-1e+21');
  assert.equal(simHash(s), simHash(control), 'hash control jaisa (pin barkarar)');
});

// --- Asal bug: rule entity-reference 64 par rukta tha --------------------

test('BUG: editor-mint 65+ char darwaza rule target banta hai, share/import rule rakhta hai', () => {
  // Import ki 65-char door id ke baad editor 66-char id mint
  // karta hai. Pehle ruleTargetChoices khaali, validate/coerce
  // BAD_PARAM, game+rule invalid, share fail, import rule drop.
  const longDoor = `door-${'9'.repeat(60)}`;
  assert.equal(longDoor.length, 65);
  const imported = importGameJSON(JSON.stringify(gameWith(longDoor, 'door')));
  assert.equal(imported.ok, true);
  const editor = createEditor(imported.game);
  const minted = placeEntity(editor, 'door', 12, 6);
  assert.equal(minted.id, `door-1${'0'.repeat(60)}`);
  assert.equal(minted.id.length, 66);

  const choices = ruleTargetChoices('door', { entities: editor.game.entities });
  assert.deepEqual(choices.map((c) => c.value), [longDoor, minted.id]);
  assert.deepEqual(
    defaultRuleParams('then', 'openDoor', { entities: editor.game.entities }),
    { doorId: longDoor });
  const coerced = coerceRuleParams(
    'then', 'openDoor', { doorId: minted.id }, { entities: editor.game.entities });
  assert.equal(coerced.ok, true, JSON.stringify(coerced.errors));
  assert.deepEqual(coerced.params, { doorId: minted.id });

  const rule = {
    id: 'r1', when: { event: 'switchPressed' },
    then: { action: 'openDoor', doorId: minted.id },
  };
  assert.equal(validateRules([rule]).ok, true);
  const withRule = { ...editor.game, rules: [rule] };
  assertValidUnique(withRule);

  const encoded = encodeShareLink(withRule);
  assert.equal(encoded.ok, true, 'share ab fail nahi');
  const decoded = decodeShareHash(encoded.hash);
  assert.equal(decoded.ok, true);
  assert.deepEqual(decoded.game.rules, [rule], 'share decode mein rule exact');

  const reimported = importGameJSON(JSON.stringify(withRule));
  assert.equal(reimported.ok, true);
  assert.deepEqual(reimported.game.rules, [rule], 'import rule drop nahi karta');
  assert.ok(!reimported.warnings.some((w) => w.code === 'INVALID_RULE_DROPPED'));

  const s = createSim(withRule);
  createRuleEngine([rule]).fire('switchPressed', {}, s);
  assert.ok(s.openedDoors.has(minted.id), 'rule ne mint darwaza khola');

  // 128-char door/switch/checkpoint reference bhi chalta hai.
  for (const [event, param, type] of [
    ['doorOpened', 'doorId', 'door'],
    ['switchPressed', 'switchId', 'switch'],
    ['checkpointReached', 'checkpointId', 'checkpoint'],
  ]) {
    const ref = `${type}-${'9'.repeat(MAX_ENTITY_ID_CHARS - type.length - 1)}`;
    assert.equal(ref.length, MAX_ENTITY_ID_CHARS);
    const r = { id: 'r1', when: { event, [param]: ref }, then: { action: 'addLife', n: 1 } };
    assert.equal(validateRules([r]).ok, true, `${param} 128`);
    assert.deepEqual(
      ruleTargetChoices(type, { entities: [ent(ref, type)] }).map((c) => c.value),
      [ref]);
  }
});

test('rule kinare barkarar: 129-char/../etc/emoji doorId BAD_PARAM, rule id 65 BAD_ID', () => {
  const bad = (doorId) => validateRules([{
    id: 'r1', when: { event: 'switchPressed' },
    then: { action: 'openDoor', doorId },
  }]);
  for (const doorId of [`door-${'9'.repeat(124)}`, '../etc', 'door-🪙', 'door- 1']) {
    const check = bad(doorId);
    assert.equal(check.ok, false, doorId.slice(0, 24));
    assert.ok(check.errors.some((e) => e.code === 'BAD_PARAM'));
  }
  // Rule ki apni id cap 64 hi hai — fix sirf entity-reference ka hai.
  const longRuleId = validateRules([{
    id: 'r'.repeat(65), when: { event: 'switchPressed' },
    then: { action: 'addLife', n: 1 },
  }]);
  assert.equal(longRuleId.ok, false);
  assert.ok(longRuleId.errors.some((e) => e.code === 'BAD_ID'));
  assert.equal(validateRules([{
    id: 'r'.repeat(64), when: { event: 'switchPressed' },
    then: { action: 'addLife', n: 1 },
  }]).ok, true);
});

test('doc naap ke saath hai, UNTESTED aur zero saaf likha hai', () => {
  const doc = readFileSync(
    new URL('../docs/ENTITY-ID-HUGE-WAVE40.md', import.meta.url),
    'utf8'
  );
  assert.match(doc, /Task 261/);
  assert.match(doc, /UNTESTED/);
  assert.match(doc, /[Uu]sers 0/);
  assert.match(doc, /₹0/);
});
