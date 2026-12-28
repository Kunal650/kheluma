// Wave 7 Task 84: NOVICE-AUDIT F10 — मिटाओ tool touch se entity bhi hataye.
// Pure logic (src/erase-entity.js): faisla yahan, mutation editor.js se.
// Run: node --test test/wave7-erase-entity.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  ERASE_LABELS,
  PROTECTED_ENTITY_TYPES,
  entityAt,
  protectedReason,
  eraseAt,
  eraseLabel,
} from '../src/erase-entity.js';
import { createEditor, removeEntityAt, eraseTile, undo } from '../src/editor.js';

function makeGame(entities = []) {
  const empty = () => new Array(10 * 8).fill(0);
  return {
    version: 1,
    name: 'परीक्षण',
    tileSize: 32,
    width: 10,
    height: 8,
    layers: { background: empty(), solid: empty(), foreground: empty() },
    entities,
  };
}

const START = { id: 'start-1', type: 'start', x: 1, y: 6 };
const GOAL = { id: 'goal-1', type: 'goal', x: 8, y: 6 };
const COIN = { id: 'coin-1', type: 'coin', x: 3, y: 6 };

test('entityAt: tile wali entity milti hai, khaali tile par null', () => {
  const game = makeGame([START, COIN, GOAL]);
  assert.deepEqual(entityAt(game, 3, 6), COIN);
  assert.equal(entityAt(game, 4, 6), null);
  assert.equal(entityAt(game, 3, 5), null);
});

test('entityAt: ek tile par kai hon to sabse upar wali (baad mein rakhi) milti hai', () => {
  const board = { id: 'signboard-1', type: 'signboard', x: 3, y: 6, props: { text: 'नमस्ते' } };
  const game = makeGame([COIN, board]);
  assert.deepEqual(entityAt(game, 3, 6), board);
});

test('entityAt: copy milti hai — copy badalne se game nahi badalta', () => {
  const board = { id: 'signboard-1', type: 'signboard', x: 3, y: 6, props: { text: 'नमस्ते' } };
  const game = makeGame([board]);
  const got = entityAt(game, 3, 6);
  got.x = 9;
  got.props.text = 'badla';
  assert.equal(game.entities[0].x, 3);
  assert.equal(game.entities[0].props.text, 'नमस्ते');
});

test('eraseAt: entity hai to pehle entity hategi, game mutate nahi hota', () => {
  const game = makeGame([START, COIN, GOAL]);
  const before = JSON.stringify(game);
  const result = eraseAt(game, 3, 6);
  assert.equal(result.removed, 'entity');
  assert.deepEqual(result.entity, COIN);
  assert.equal(JSON.stringify(game), before, 'pure function game ko nahi chhuta');
});

test('eraseAt: stacked entity mein sirf upar wali ka faisla hota hai', () => {
  const enemy = { id: 'enemy-1', type: 'enemy', x: 3, y: 6 };
  const game = makeGame([START, COIN, enemy, GOAL]);
  const result = eraseAt(game, 3, 6);
  assert.equal(result.removed, 'entity');
  assert.equal(result.entity.id, 'enemy-1');
});

test('eraseAt: khaali tile par tile wala raasta (coordinator eraseTile chalaye)', () => {
  const game = makeGame([START, GOAL]);
  assert.deepEqual(eraseAt(game, 5, 6), { removed: 'tile' });
  assert.deepEqual(eraseAt(game, 0, 0), { removed: 'tile' });
});

test('suraksha: aakhri start (spawn) nahi hat sakta, wajah ke saath', () => {
  const game = makeGame([START, COIN, GOAL]);
  const result = eraseAt(game, 1, 6);
  assert.equal(result.removed, null);
  assert.equal(result.blocked, true);
  assert.equal(result.reason, 'last-start');
  assert.deepEqual(result.entity, START);
  assert.equal(protectedReason(game, START), 'last-start');
});

test('suraksha: aakhri goal nahi hat sakta, wajah ke saath', () => {
  const game = makeGame([START, GOAL]);
  const result = eraseAt(game, 8, 6);
  assert.equal(result.removed, null);
  assert.equal(result.blocked, true);
  assert.equal(result.reason, 'last-goal');
  assert.equal(protectedReason(game, GOAL), 'last-goal');
});

test('suraksha: extra start/goal hat sakta hai (aakhri copy hi roki jaati hai)', () => {
  const start2 = { id: 'start-2', type: 'start', x: 2, y: 6 };
  const goal2 = { id: 'goal-2', type: 'goal', x: 7, y: 6 };
  const game = makeGame([START, start2, GOAL, goal2]);
  assert.equal(eraseAt(game, 2, 6).removed, 'entity');
  assert.equal(eraseAt(game, 7, 6).removed, 'entity');
  assert.equal(protectedReason(game, COIN), null);
});

test('suraksha: start ke neeche dabi entity/tile par nahi girte — blocked hi rehta hai', () => {
  const game = makeGame([COIN, { ...START, x: 3, y: 6 }, GOAL]);
  const result = eraseAt(game, 3, 6);
  assert.equal(result.removed, null);
  assert.equal(result.reason, 'last-start');
});

test('hostile input: throw nahi, null/{removed:null} milta hai', () => {
  const game = makeGame([START, COIN, GOAL]);
  for (const bad of [null, undefined, 42, 'game', [], {}]) {
    assert.equal(entityAt(bad, 3, 6), null);
    assert.deepEqual(eraseAt(bad, 3, 6), { removed: null });
  }
  assert.deepEqual(eraseAt({ entities: 'nahi' }, 3, 6), { removed: null });
  for (const [tx, ty] of [[NaN, 6], [3, NaN], [Infinity, 6], [3.5, 6], ['3', 6], [-1, 6], [3, -1], [null, null], [undefined, 6]]) {
    assert.equal(entityAt(game, tx, ty), null, `coords ${tx},${ty}`);
    assert.deepEqual(eraseAt(game, tx, ty), { removed: null }, `coords ${tx},${ty}`);
  }
  // Kachra entries game ko nahi todti; sahi entity phir bhi milti hai.
  const dirty = makeGame([null, 42, 'x', {}, COIN]);
  assert.deepEqual(entityAt(dirty, 3, 6), COIN);
  assert.equal(eraseAt(dirty, 3, 6).removed, 'entity');
  assert.equal(protectedReason(null, null), null);
  assert.equal(protectedReason(game, null), null);
});

test('ERASE_LABELS: hi/en/hinglish teeno mein saari lines hain', () => {
  assert.deepEqual([...PROTECTED_ENTITY_TYPES], ['start', 'goal']);
  for (const lang of ['hi', 'en', 'hinglish']) {
    for (const key of ['entityRemoved', 'tileErased', 'nothing', 'startBlocked', 'goalBlocked']) {
      assert.equal(typeof ERASE_LABELS[lang][key], 'string', `${lang}.${key}`);
      assert.ok(ERASE_LABELS[lang][key].length > 0, `${lang}.${key} khaali nahi`);
    }
  }
  assert.match(ERASE_LABELS.hi.startBlocked, /शुरुआत नहीं हटा सकते/);
  assert.match(ERASE_LABELS.hi.goalBlocked, /मंज़िल नहीं हटा सकते/);
});

test('eraseLabel: result ke hisaab se sahi line, ajnabee lang par Hindi', () => {
  assert.equal(eraseLabel({ removed: 'entity' }, 'hi'), ERASE_LABELS.hi.entityRemoved);
  assert.equal(eraseLabel({ removed: 'tile' }, 'en'), ERASE_LABELS.en.tileErased);
  assert.equal(
    eraseLabel({ removed: null, blocked: true, reason: 'last-start' }, 'hinglish'),
    ERASE_LABELS.hinglish.startBlocked,
  );
  assert.equal(
    eraseLabel({ removed: null, blocked: true, reason: 'last-goal' }, 'en'),
    ERASE_LABELS.en.goalBlocked,
  );
  assert.equal(eraseLabel({ removed: null }, 'hi'), ERASE_LABELS.hi.nothing);
  assert.equal(eraseLabel(null, 'xx'), ERASE_LABELS.hi.nothing);
  assert.equal(eraseLabel(undefined), ERASE_LABELS.hi.nothing);
});

test('undo integration: faisla editor se lagu ho to undo entity wapas laata hai', () => {
  // Coordinator ka sujhaya raasta: eraseAt -> removeEntityAt / eraseTile.
  const game = makeGame([START, COIN, GOAL]);
  game.layers.solid[7 * 10 + 5] = 1;
  const editor = createEditor(game);

  const hit = eraseAt(editor.game, 3, 6);
  assert.equal(hit.removed, 'entity');
  assert.equal(removeEntityAt(editor, 3, 6), true);
  assert.equal(editor.game.entities.some((e) => e.id === 'coin-1'), false);
  assert.equal(undo(editor), true);
  assert.equal(editor.game.entities.some((e) => e.id === 'coin-1'), true, 'undo se sikka wapas');

  const miss = eraseAt(editor.game, 5, 7);
  assert.equal(miss.removed, 'tile');
  assert.equal(eraseTile(editor, 'solid', 5, 7), true);
  assert.equal(editor.game.layers.solid[7 * 10 + 5], 0);
  assert.equal(undo(editor), true);
  assert.equal(editor.game.layers.solid[7 * 10 + 5], 1, 'undo se tile wapas');

  // Blocked tap par kuch lagu nahi hota, undo stack bhi nahi badhta.
  const depth = editor.undoStack.length;
  const blocked = eraseAt(editor.game, 1, 6);
  assert.equal(blocked.removed, null);
  assert.equal(editor.undoStack.length, depth);
});
