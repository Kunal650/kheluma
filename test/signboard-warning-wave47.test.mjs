// Task 299 (Wave 47): signboard kata/saaf warning user tak
// pahunche, teeno bhasha mein, imaandaar gin-ti ke saath.
// Pehle: import/share warnings sirf andar ke English code the
// (app sirf rules notice dikhata tha), editor mein kata sandesh
// chup-chaap save hota tha, aur sirf kinare ki jagah hatne par
// bhi TRUNCATED bolta tha. Real phone/screen-reader UNTESTED —
// yahan Node + source wiring pin hai. Users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { importGameJSON } from '../src/transfer.js';
import { encodeShareLink } from '../src/share.js';
import { formatSignboardImportNotice } from '../src/error-messages.js';
import {
  MAX_SIGNBOARD_CHARS, MAX_SIGNBOARD_TEXT_CHARS,
  setSignboardText, editSignboardText, signboardWriteWarning,
  SIGNBOARD_EDIT_LABELS,
} from '../src/signboard.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

function gameWithBoards(boards) {
  return {
    version: 1, name: 'g', tileSize: 32, width: 4, height: 4,
    layers: {
      background: Array(16).fill(0), solid: Array(16).fill(0),
      foreground: Array(16).fill(0),
    },
    entities: [
      { id: 's1', type: 'start', x: 0, y: 0, props: {} },
      ...boards.map((props, i) => ({
        id: `b${i}`, type: 'signboard', x: 1, y: i, props,
      })),
    ],
    settings: {}, rules: [],
  };
}
const importBoards = (boards) =>
  importGameJSON(JSON.stringify(gameWithBoards(boards)));

test('299 import kata board: teeno bhasha, ekvachan, 280 seema sach', () => {
  const r = importBoards([{ text: 'a'.repeat(300) }]);
  assert.equal(r.ok, true);
  assert.match(formatSignboardImportNotice(r.warnings, 'hi'),
    /^⚠️ 1 बोर्ड का संदेश बहुत लंबा था — 280 अक्षर की सीमा/);
  assert.match(formatSignboardImportNotice(r.warnings, 'en'),
    /^⚠️ 1 board's message was too long — it was cut at the 280-character limit/);
  assert.match(formatSignboardImportNotice(r.warnings, 'hinglish'),
    /^⚠️ 1 board ka sandesh bahut lamba tha — 280 akshar ki seema/);
  // Seema asal cap hai, kitna kata ye sankhya invent nahi hoti.
  assert.equal(MAX_SIGNBOARD_CHARS, 280);
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.doesNotMatch(formatSignboardImportNotice(r.warnings, lang), /\b20\b/);
  }
  // Galat lang = Hindi (Hindi-first).
  assert.equal(formatSignboardImportNotice(r.warnings, 'xx'),
    formatSignboardImportNotice(r.warnings, 'hi'));
});

test('299 bahuvachan + ek board do key/do warning = board ek hi', () => {
  const two = importBoards([
    { text: 'a'.repeat(300) }, { text: 'b'.repeat(5000) },
  ]);
  assert.match(formatSignboardImportNotice(two.warnings, 'hi'),
    /^⚠️ 2 बोर्डों के संदेश बहुत लंबे थे/);
  assert.match(formatSignboardImportNotice(two.warnings, 'en'),
    /^⚠️ 2 boards' messages were too long/);
  assert.match(formatSignboardImportNotice(two.warnings, 'hinglish'),
    /^⚠️ 2 boardon ke sandesh bahut lambe the/);
  // Ek board: text+textHi dono katein, aur 5000 par generic
  // 1000-kat + 280-kat do TRUNCATED aayein — gin-ti phir bhi 1.
  const one = importBoards([{
    text: 'a'.repeat(5000), textHi: 'b'.repeat(300),
  }]);
  assert.ok(one.warnings.filter((w) => w.code === 'TRUNCATED').length >= 3);
  assert.match(formatSignboardImportNotice(one.warnings, 'hi'), /^⚠️ 1 बोर्ड/);
});

test('299 saaf/drop warning alag sach bole, kata na bole', () => {
  const cleaned = importBoards([{ text: 'a\u0001b' }]);
  assert.match(formatSignboardImportNotice(cleaned.warnings, 'hi'),
    /1 बोर्ड का संदेश साफ़ करके रखा गया है/);
  assert.doesNotMatch(formatSignboardImportNotice(cleaned.warnings, 'hi'), /काट/);
  assert.match(formatSignboardImportNotice(cleaned.warnings, 'en'), /cleaned/);
  assert.match(formatSignboardImportNotice(cleaned.warnings, 'hinglish'), /saaf karke/);
  const dropped = importBoards([{ text: 42 }]);
  assert.match(formatSignboardImportNotice(dropped.warnings, 'hi'),
    /1 बोर्ड का संदेश शब्दों में नहीं था/);
  assert.match(formatSignboardImportNotice(dropped.warnings, 'en'), /was not text/);
  assert.match(formatSignboardImportNotice(dropped.warnings, 'hinglish'),
    /shabdon me nahi tha/);
  // Teeno kind ek saath: teeno baatein, ek hi ⚠️ aage.
  const mixed = importBoards([
    { text: 'a'.repeat(300) }, { text: 'x\u0001y' }, { text: 42 },
  ]);
  const notice = formatSignboardImportNotice(mixed.warnings, 'hi');
  assert.match(notice, /काटकर/);
  assert.match(notice, /साफ़ करके/);
  assert.match(notice, /शब्दों में नहीं था/);
  assert.equal((notice.match(/⚠️/g) || []).length, 1);
});

test('299 classification imaandaar: sirf jagah/control hate to kata nahi', () => {
  // Pehle raw lambai >280 dekhkar TRUNCATED bolta tha.
  for (const text of ['a'.repeat(280) + ' ', '\u0001'.repeat(290) + 'hi']) {
    const r = importBoards([{ text }]);
    const w = r.warnings.filter((x) => x.path.endsWith('props.text'));
    assert.deepEqual(w.map((x) => x.code), ['STRING_CLEANED'], text.length);
    assert.doesNotMatch(formatSignboardImportNotice(r.warnings, 'hi'), /काट/);
  }
  const real = importBoards([{ text: 'a'.repeat(281) }]);
  assert.deepEqual(
    real.warnings.map((x) => x.code), ['TRUNCATED']);
});

test('299 gin-ti pakki na ho to sankhya invent nahi; hostile par null', () => {
  const cut = [
    { code: 'TRUNCATED', path: 'entities[1].props.text', message: 'x' },
    { code: 'WARNINGS_TRUNCATED', path: '', message: 'x' },
  ];
  assert.match(formatSignboardImportNotice(cut, 'hi'), /^⚠️ कुछ बोर्डों के संदेश/);
  assert.doesNotMatch(formatSignboardImportNotice(cut, 'hi'), /\d+ बोर्ड/);
  assert.match(formatSignboardImportNotice(cut, 'en'), /^⚠️ Some boards'/);
  assert.match(formatSignboardImportNotice(cut, 'hinglish'), /^⚠️ Kuch boardon ke/);
  // Doosri jagah ke warning signboard nahi bante.
  assert.equal(formatSignboardImportNotice([
    { code: 'TRUNCATED', path: 'rules', message: 'x' },
    { code: 'TRUNCATED', path: 'entities[1].props.value', message: 'x' },
    { code: 'STRING_CLEANED', path: 'name', message: 'x' },
  ], 'hi'), null);
  for (const bad of [null, undefined, 'x', 42, [null, 'x', {}, { code: 1 }]]) {
    assert.equal(formatSignboardImportNotice(bad, 'hi'), null);
  }
  assert.equal(formatSignboardImportNotice([], 'hi'), null);
  const clean = importBoards([{ text: 'छोटा संदेश' }]);
  assert.equal(formatSignboardImportNotice(clean.warnings, 'hi'), null);
});

test('299 share link bante waqt kata board bhejne wale ko dikhe', () => {
  // Purana stored lamba sandesh encode par katta hai; warnings
  // wahi hain jo app status mein jodta hai (wiring neeche pin).
  const link = encodeShareLink(
    gameWithBoards([{ text: 'a'.repeat(300) }]), 'https://example.test/');
  assert.equal(link.ok, true);
  assert.match(formatSignboardImportNotice(link.warnings, 'hi'), /^⚠️ 1 बोर्ड/);
});

test('299 editor likhna: kata/saaf sach result mein, warning teeno bhasha', () => {
  const board = { id: 'b', type: 'signboard', x: 0, y: 0, props: {} };
  const long = setSignboardText(board, 'x'.repeat(200));
  assert.equal(long.truncated, true);
  assert.equal(long.cleaned, false);
  assert.equal(board.props.text.length, MAX_SIGNBOARD_TEXT_CHARS);
  assert.match(signboardWriteWarning(long, 'hi'), /120 अक्षर की सीमा पर काटकर/);
  assert.match(signboardWriteWarning(long, 'en'), /120-character limit/);
  assert.match(signboardWriteWarning(long, 'hinglish'), /120 akshar ki seema/);
  assert.equal(MAX_SIGNBOARD_TEXT_CHARS, 120);

  const cleaned = setSignboardText(board, '<b>hi</b> there');
  assert.deepEqual([cleaned.truncated, cleaned.cleaned], [false, true]);
  assert.match(signboardWriteWarning(cleaned, 'hi'), /साफ़ करके रखा गया है/);

  const both = setSignboardText(board, '<' + 'y'.repeat(200));
  assert.deepEqual([both.truncated, both.cleaned], [true, true]);
  const bothWarning = signboardWriteWarning(both, 'hi');
  assert.match(bothWarning, /काटकर/);
  assert.match(bothWarning, /साफ़ करके/);

  // Sirf jagah theek hui to warning nahi (shor nahi).
  const spaced = setSignboardText(board, '  hi   there  ');
  assert.deepEqual([spaced.truncated, spaced.cleaned], [false, false]);
  assert.equal(signboardWriteWarning(spaced, 'hi'), null);

  // Sirf nishaan likhe: board khaali raha, wahi sach bole.
  const empty = setSignboardText(board, '<>');
  assert.equal(empty.text, '');
  assert.match(signboardWriteWarning(empty, 'hi'), /बोर्ड खाली रहा/);
  assert.match(signboardWriteWarning(empty, 'en'), /stayed blank/);
  assert.match(signboardWriteWarning(empty, 'hinglish'), /khaali raha/);

  // Edit raasta bhi wahi sach lautaaye; hostile result par null.
  const game = gameWithBoards([{ text: 'purana' }]);
  assert.equal(editSignboardText(game, 1, 0, 'z'.repeat(200)).truncated, true);
  for (const bad of [null, undefined, 'x', {}, { truncated: 'yes' }]) {
    assert.equal(signboardWriteWarning(bad, 'hi'), null);
  }
  // Label teeno bhasha mein maujood, khaali nahi.
  for (const lang of ['hi', 'en', 'hinglish']) {
    for (const key of ['truncated', 'cleaned', 'cleanedEmpty']) {
      assert.ok(SIGNBOARD_EDIT_LABELS[lang][key]?.length > 10, `${lang}.${key}`);
    }
  }
});

test('299 wiring: import/share/editor warning asal mein dikhe, aria-live', () => {
  const app = read('src/app.js');
  // Import: rules ke saath signboard notice bhi pendingStatus mein.
  assert.match(app, /formatSignboardImportNotice\(result\.warnings, lang\)/);
  // Share link khulna: landing warnings sthir notice mein.
  assert.match(app, /shareSignboardWarnings = landing\.warnings/);
  assert.match(app, /renderShareSignboardWarning\(\)/);
  // Share bhejna: encode warnings status mein.
  assert.match(app, /formatSignboardImportNotice\(link\.warnings, lang\)/);
  // Editor: naya board + edit dono warning dikhayein.
  assert.equal((app.match(/signboardWriteWarning\(/g) || []).length, 2);
  // Warning paragraph role=status (aria-live ghoshna), aur
  // status line khud bhi aria-live polite hai (import/editor).
  assert.match(app, /setAttribute\?\.\('role', 'status'\)/);
  assert.match(read('index.html'),
    /<p id="status" role="status" aria-live="polite">/);
});
