// Wave 7 Task 87: rakhe hue board ka sandesh baad mein badalna —
// findSignboardAt / editSignboardText / SIGNBOARD_EDIT_LABELS.
// Pure logic, no DOM. Sabse zaroori jaanch: edit game.entities wali
// asal (live) entity par hota hai, copy par nahi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  findSignboardAt,
  editSignboardText,
  SIGNBOARD_EDIT_LABELS,
  getSignboardText,
  createTextCard,
  MAX_SIGNBOARD_TEXT_CHARS,
} from '../src/signboard.js';

const board = (id, x, y, props) => ({ id, type: 'signboard', x, y, props });
const gameWith = (entities) => ({ version: 1, width: 16, height: 10, entities });

// ------------------------------------------------------------ labels

test('SIGNBOARD_EDIT_LABELS: hi/en/hinglish, ek jaise key, button/hint/done', () => {
  // Task 299: truncated/cleaned/cleanedEmpty warning label jude.
  const keys = ['prompt', 'button', 'hint', 'done', 'cleared', 'notFound',
    'truncated', 'cleaned', 'cleanedEmpty'];
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.deepEqual(Object.keys(SIGNBOARD_EDIT_LABELS[lang]).sort(), [...keys].sort(), lang);
    for (const key of keys.slice(1)) {
      assert.equal(typeof SIGNBOARD_EDIT_LABELS[lang][key], 'string', `${lang}.${key}`);
      assert.ok(SIGNBOARD_EDIT_LABELS[lang][key].length > 0, `${lang}.${key}`);
    }
    assert.equal(typeof SIGNBOARD_EDIT_LABELS[lang].prompt, 'function', `${lang}.prompt`);
  }
  assert.equal(SIGNBOARD_EDIT_LABELS.hi.button, 'बोर्ड का संदेश बदलो');
  assert.ok(SIGNBOARD_EDIT_LABELS.hi.done.includes('हो गया'));
  assert.ok(SIGNBOARD_EDIT_LABELS.hinglish.done.includes('Ho gaya'));
});

test('edit prompt mein purana sandesh dikhta hai, khaali board par khaali wali line', () => {
  const hi = SIGNBOARD_EDIT_LABELS.hi.prompt('आगे ख़तरा है!');
  assert.ok(hi.includes('बोर्ड का संदेश बदलो'));
  assert.ok(hi.includes('आगे ख़तरा है!'));
  assert.ok(hi.includes('मिट जाएगा'));
  assert.ok(SIGNBOARD_EDIT_LABELS.en.prompt('Careful!').includes('Careful!'));
  assert.ok(SIGNBOARD_EDIT_LABELS.hinglish.prompt('Aage khatra hai!').includes('Aage khatra hai!'));

  for (const empty of ['', '   ', null, undefined, 42]) {
    const p = SIGNBOARD_EDIT_LABELS.hi.prompt(empty);
    assert.ok(p.includes('खाली है'), JSON.stringify(empty));
    assert.ok(!p.includes('“”'), 'khaali quotes nahi dikhne chahiye');
  }
  // Hostile purana text prompt ko bigaad nahi sakta (control saaf, cap).
  const hostile = SIGNBOARD_EDIT_LABELS.hi.prompt('\u0000\u001B[31m' + 'अ'.repeat(500));
  assert.ok(!hostile.includes('\u0000'));
  assert.ok(hostile.length < 400);
});

// ------------------------------------------------------------ find

test('findSignboardAt: board milta hai, live entity hi milti hai (copy nahi)', () => {
  const game = gameWith([
    { id: 'start-1', type: 'start', x: 1, y: 8 },
    board('signboard-1', 3, 8, { text: 'नमस्ते' }),
  ]);
  const found = findSignboardAt(game, 3, 8);
  assert.equal(found, game.entities[1], 'identity: wahi object, copy nahi');
  found.props.text = 'badla hua';
  assert.equal(game.entities[1].props.text, 'badla hua', 'live par likha game mein gaya');
});

test('findSignboardAt: sirf signboard type — sikka/start wali tile par null', () => {
  const game = gameWith([
    { id: 'coin-1', type: 'coin', x: 3, y: 8 },
    { id: 'start-1', type: 'start', x: 4, y: 8 },
    board('signboard-1', 5, 8, { text: 'यहाँ' }),
  ]);
  assert.equal(findSignboardAt(game, 3, 8), null);
  assert.equal(findSignboardAt(game, 4, 8), null);
  assert.equal(findSignboardAt(game, 0, 0), null, 'khaali tile');
  assert.equal(findSignboardAt(game, 5, 8).id, 'signboard-1');
});

test('findSignboardAt: board ke upar sikka ho tab bhi board milta hai; kai board hon to upar wala', () => {
  const game = gameWith([
    board('signboard-1', 3, 8, { text: 'pehla' }),
    board('signboard-2', 3, 8, { text: 'dusra' }),
    { id: 'coin-1', type: 'coin', x: 3, y: 8 },
  ]);
  assert.equal(findSignboardAt(game, 3, 8).id, 'signboard-2', 'sabse baad mein rakha board');
});

test('findSignboardAt: hostile game/coords par null, throw kabhi nahi', () => {
  const game = gameWith([board('signboard-1', 3, 8, { text: 'x' })]);
  for (const bad of [null, undefined, 42, 'game', {}, { entities: 'nope' }, { entities: null }]) {
    assert.equal(findSignboardAt(bad, 3, 8), null, JSON.stringify(bad));
  }
  for (const [tx, ty] of [[3.5, 8], ['3', 8], [NaN, 8], [null, 8], [3, undefined], [Infinity, 8], [-1, -1], [3, -1]]) {
    assert.equal(findSignboardAt(game, tx, ty), null, `${tx},${ty}`);
  }
  // Entities mein kachra entries hon tab bhi asal board milta hai.
  const messy = gameWith([null, 'board', 42, undefined, board('signboard-9', 2, 2, { text: 'mila' })]);
  assert.equal(findSignboardAt(messy, 2, 2).id, 'signboard-9');
  assert.equal(findSignboardAt(messy, 0, 0), null);
});

// ------------------------------------------------------------ edit

test('editSignboardText: sandesh badalta hai, live game mein dikhta hai', () => {
  const game = gameWith([board('signboard-1', 3, 8, { text: 'पुराना संदेश' })]);
  const copyBefore = structuredClone(game);
  const res = editSignboardText(game, 3, 8, '  नया संदेश!  ');
  assert.deepEqual(res, { ok: true, text: 'नया संदेश!', truncated: false, cleaned: false, errors: [] }); // Task 299
  assert.equal(game.entities[0].props.text, 'नया संदेश!');
  assert.equal(getSignboardText(game.entities[0]), 'नया संदेश!');
  assert.equal(createTextCard(game.entities[0], 'hi').text, 'नया संदेश!');
  assert.equal(copyBefore.entities[0].props.text, 'पुराना संदेश', 'purani copy nahi badli — edit live par hua');
});

test('editSignboardText: template board (textHi/textEn) badalne par ek hi sandesh rehta hai', () => {
  const game = gameWith([
    board('signboard-1', 3, 12, { textHi: 'कूदकर सिक्के लो!', textEn: 'Jump for coins!' }),
  ]);
  // Prompt ke liye purana sandesh yahin se milega.
  assert.ok(SIGNBOARD_EDIT_LABELS.hi.prompt(getSignboardText(game.entities[0])).includes('कूदकर सिक्के लो!'));
  const res = editSignboardText(game, 3, 12, 'मेरा अपना संदेश');
  assert.equal(res.ok, true);
  assert.deepEqual(game.entities[0].props, { text: 'मेरा अपना संदेश' });
  assert.equal(getSignboardText(game.entities[0], 'en'), 'मेरा अपना संदेश');
});

test('editSignboardText: cancel (null/undefined/non-string) purana sandesh safe rakhta hai', () => {
  for (const cancel of [null, undefined, 42, {}, ['x']]) {
    const game = gameWith([board('signboard-1', 3, 8, { text: 'रहने दो' })]);
    const res = editSignboardText(game, 3, 8, cancel);
    assert.equal(res.ok, false, JSON.stringify(cancel));
    assert.equal(res.text, 'रहने दो', 'purana sandesh jawab mein bhi safe');
    assert.equal(res.errors[0].code, 'SIGNBOARD_NOT_TEXT');
    assert.equal(game.entities[0].props.text, 'रहने दो', 'kuch nahi badla');
  }
});

test('editSignboardText: khaali text = sandesh mitao', () => {
  for (const empty of ['', '   ', '<>']) {
    const game = gameWith([board('signboard-1', 3, 8, { textHi: 'पुराना', textEn: 'Old' })]);
    const res = editSignboardText(game, 3, 8, empty);
    assert.equal(res.ok, true, JSON.stringify(empty)); assert.equal(res.text, ''); assert.equal(res.truncated, false); assert.equal(res.cleaned, empty === '<>', JSON.stringify(empty)); // Task 299: <> saaf hua
    assert.equal(getSignboardText(game.entities[0]), '');
    assert.equal(createTextCard(game.entities[0]), null, 'khaali board ka card nahi banta');
    // Board khud rehta hai, sirf sandesh gaya — dobara likh sakte ho.
    assert.equal(findSignboardAt(game, 3, 8).id, 'signboard-1');
    assert.equal(editSignboardText(game, 3, 8, 'phir se likha').ok, true);
    assert.equal(game.entities[0].props.text, 'phir se likha');
  }
});

test('editSignboardText: board na mile to Hindi error, kuch nahi badalta, throw nahi', () => {
  const game = gameWith([{ id: 'coin-1', type: 'coin', x: 3, y: 8 }]);
  const before = structuredClone(game);
  for (const [g, tx, ty] of [[game, 3, 8], [game, 0, 0], [null, 3, 8], [{}, 3, 8], [game, '3', 8], [game, -1, -1]]) {
    const res = editSignboardText(g, tx, ty, 'naya sandesh');
    assert.equal(res.ok, false);
    assert.equal(res.text, '');
    assert.equal(res.errors[0].code, 'SIGNBOARD_NOT_FOUND');
    assert.equal(res.errors[0].messageHi, SIGNBOARD_EDIT_LABELS.hi.notFound);
    assert.ok(res.errors[0].messageHi.includes('बोर्ड'));
    assert.ok(res.errors[0].messageEn && res.errors[0].messageHinglish);
  }
  assert.deepEqual(game, before, 'board na milne par game bilkul nahi badla');
});

test('editSignboardText: hostile text saaf hota hai — markup, control, 120 cap', () => {
  const game = gameWith([board('signboard-1', 3, 8, { text: 'purana' })]);
  const res = editSignboardText(game, 3, 8, '\u0000<script>alert(1)</script>\nआगे\tबढ़ो');
  assert.equal(res.ok, true);
  assert.ok(!res.text.includes('<') && !res.text.includes('>'));
  assert.ok(!res.text.includes('\u0000'));
  assert.equal(game.entities[0].props.text, res.text);

  const long = editSignboardText(game, 3, 8, 'अ'.repeat(300));
  assert.equal(long.text.length, MAX_SIGNBOARD_TEXT_CHARS);
  assert.equal(game.entities[0].props.text.length, 120);
});

test('editSignboardText: stacked board mein sirf upar wala badalta hai, sikka safe', () => {
  const game = gameWith([
    board('signboard-1', 3, 8, { text: 'neeche wala' }),
    board('signboard-2', 3, 8, { text: 'upar wala' }),
    { id: 'coin-1', type: 'coin', x: 3, y: 8 },
  ]);
  assert.equal(editSignboardText(game, 3, 8, 'badla hua').ok, true);
  assert.equal(game.entities[0].props.text, 'neeche wala', 'neeche wala board nahi chhua');
  assert.equal(game.entities[1].props.text, 'badla hua');
  assert.deepEqual(game.entities[2], { id: 'coin-1', type: 'coin', x: 3, y: 8 });
});

test('editSignboardText: props na ho ya kharab ho tab bhi likh deta hai', () => {
  for (const props of [undefined, null, 'kachra', [1, 2]]) {
    const game = gameWith([board('signboard-1', 3, 8, props)]);
    const res = editSignboardText(game, 3, 8, 'naya');
    assert.deepEqual(res, { ok: true, text: 'naya', truncated: false, cleaned: false, errors: [] }, JSON.stringify(props));
    assert.equal(game.entities[0].props.text, 'naya');
  }
});
