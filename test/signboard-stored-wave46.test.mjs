// Wave 46 Task 291: signboard stored text ke aur kinare.
// Wave 45 Task 286 ne display 280 + likhne wala 120 clamp
// grapheme-safe kiya, par stored raasta khula tha: import/
// share se aaya board text generic 1000-char slice par rukta
// tha (aadha ZWJ family, akela lone surrogate stored), lone
// surrogate beech mein display/likhne par bhi bachta tha, aur
// non-string sandesh (42/object) stored junk bankar round-trip
// karta tha. Fix: sanitizeGame (import/share/export/remix ka
// saanjha raasta) stored signboard ko display cap 280 par
// cleanSignboardText se saaf karta hai, non-string hataata hai;
// generic 1000-kat grapheme-safe; lone surrogate har jagah
// hatein. Validator jaan-boojh kar naram raha (purana stored
// save corrupt na bane) — neeche pin hai.
// Real phone: UNTESTED (Node numbers only).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEmptyGame, validateGame } from '../src/schema.js';
import { gameHash } from '../src/editor.js';
import {
  importGameJSON, exportGameJSON, sanitizeGame,
} from '../src/transfer.js';
import { encodeShareLink, decodeShareHash } from '../src/share.js';
import { buildExportHtml, EXPORT_REQUIRED_MODULES } from '../src/exporter.js';
import { createProjectStore } from '../src/storage.js';
import {
  cleanSignboardText, sanitizeSignboardText, validateSignboardText,
  setSignboardText, editSignboardText, getSignboardText,
  createTextCard, signboardCardHTML, stripLoneSurrogates,
} from '../src/signboard.js';

const FAMILY = '👨‍👩‍👧‍👦'; // 1 grapheme, 11 UTF-16 unit

function gameWith(props, type = 'signboard') {
  const g = createEmptyGame({ name: 'Test Game' });
  g.entities.push({ id: 'sign-1', type, x: 4, y: 9, props });
  return g;
}
const boardOf = (g) => g.entities.find((e) => e.id === 'sign-1');
const hasLone = (s) =>
  /[\uD800-\uDFFF]/.test(s.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ''));

test('291 import: overlong stored signboard 280 par grapheme-safe rukta hai', () => {
  const padOver = 'a'.repeat(281 - FAMILY.length); // family 280 mein fit nahi
  const g = gameWith({
    text: `${padOver}${FAMILY}bbbb`,
    textHi: 'क'.repeat(500),
    textEn: 'e'.repeat(500),
  });
  const r = importGameJSON(JSON.stringify(g));
  assert.equal(r.ok, true);
  const props = boardOf(r.game).props;
  assert.equal(props.text, padOver); // aadha family nahi, poora gira
  assert.equal(props.textHi, 'क'.repeat(280));
  assert.equal(props.textEn, 'e'.repeat(280));
  for (const k of ['text', 'textHi', 'textEn']) {
    assert.ok(
      r.warnings.some((w) => w.code === 'TRUNCATED' &&
        w.path === `entities[2].props.${k}`), `${k} TRUNCATED warning`);
  }
  // Saaf stored roop dobara export/import par waisa hi (hash same).
  const again = importGameJSON(exportGameJSON(r.game).text);
  assert.equal(again.ok, true);
  assert.deepEqual(again.warnings, []);
  assert.equal(gameHash(again.game), gameHash(r.game));
  // 280 ke andar wala purana textHi kata nahi (display irada).
  const legacy = importGameJSON(JSON.stringify(
    gameWith({ textHi: 'क'.repeat(200), textEn: 'Go!' })));
  assert.equal(boardOf(legacy.game).props.textHi, 'क'.repeat(200));
  assert.deepEqual(legacy.warnings, []);
});

test('291 lone surrogate: import/display/likhna/edit kahin stored nahi', () => {
  assert.equal(stripLoneSurrogates('a\uD83Db\uDC00c🎮'), 'abc🎮');
  assert.equal(stripLoneSurrogates('\uD83D\uD83D\uDE00'), '😀');
  assert.equal(cleanSignboardText('a\uD83Db\uDC00c'), 'abc');
  assert.equal(sanitizeSignboardText('a\uD83Db\uDC00c'), 'abc');
  // Sirf lone surrogate = khaali sandesh, ok nahi.
  const v = validateSignboardText('\uD83D\uD83D'); // do akele high
  assert.equal(v.ok, false);
  assert.equal(v.errors[0].code, 'SIGNBOARD_EMPTY');

  // JSON escape se aaya lone surrogate import par hate.
  const text = JSON.stringify(gameWith({ text: 'hi' }))
    .replace('"hi"', '"a\\ud83db\\udc00c\\ud83d"');
  const r = importGameJSON(text);
  assert.equal(r.ok, true);
  assert.equal(boardOf(r.game).props.text, 'abc');
  assert.ok(r.warnings.some((w) => w.code === 'STRING_CLEANED'));
  assert.ok(!hasLone(JSON.stringify(r.game)));

  // Edit par bhi stored saaf, card HTML mein toota akshar nahi.
  const g = gameWith({ textHi: 'पुराना', textEn: 'Old' });
  const res = editSignboardText(g, 4, 9, 'नया \uD83Dसंदेश');
  assert.equal(res.ok, true);
  assert.equal(boardOf(g).props.text, 'नया संदेश');
  assert.equal('textHi' in boardOf(g).props, false);
  const html = signboardCardHTML(
    createTextCard({ id: 'b', type: 'signboard', x: 0, y: 0,
      props: { text: 'a\uD83Db' } }), 'hi');
  assert.ok(html.includes('>ab<'), html);
  assert.ok(!hasLone(html));
});

test('291 import: non-string sandesh drop, control saaf, script text hi rehta hai', () => {
  const g = gameWith({
    text: 42,
    textHi: { nested: 'x' },
    textEn: 'a\u0000b </script><script>alert(1)</script>',
  });
  const r = importGameJSON(JSON.stringify(g));
  assert.equal(r.ok, true);
  const props = boardOf(r.game).props;
  assert.equal('text' in props, false);
  assert.equal('textHi' in props, false);
  assert.equal(props.textEn, 'ab </script><script>alert(1)</script>');
  assert.equal(
    r.warnings.filter((w) => w.code === 'DROPPED_VALUE').length, 2);
  // Render par escape — markup kabhi HTML nahi banta.
  const html = signboardCardHTML(createTextCard(boardOf(r.game), 'en'), 'en');
  assert.ok(!html.includes('<script>'), html);
  assert.ok(html.includes('&lt;/script&gt;'), html);
});

test('291 share-link round-trip: overlong/ZWJ/lone stored saaf banta hai', () => {
  const padOver = 'a'.repeat(281 - FAMILY.length);
  const g = gameWith({ text: `${padOver}${FAMILY}bbbb\uD83D` });
  const enc = encodeShareLink(g, 'https://example.com/kheluma/');
  assert.equal(enc.ok, true);
  assert.ok(enc.warnings.some((w) => w.code === 'TRUNCATED'));
  const dec = decodeShareHash(enc.hash);
  assert.equal(dec.ok, true);
  assert.equal(boardOf(dec.game).props.text, padOver);
  assert.ok(!hasLone(JSON.stringify(dec.game)));
  // Dusra round-trip bilkul waisa hi, koi warning nahi.
  const enc2 = encodeShareLink(dec.game, 'https://example.com/kheluma/');
  assert.deepEqual(enc2.warnings, []);
  const dec2 = decodeShareHash(enc2.hash);
  assert.deepEqual(boardOf(dec2.game).props, boardOf(dec.game).props);
});

test('291 export HTML/JSON: embedded signboard saaf, breakout nahi', () => {
  const g = gameWith({
    text: `${'a'.repeat(300)}</script><script>alert(1)</script>\uD83D`,
  });
  const json = exportGameJSON(g);
  assert.equal(json.ok, true);
  assert.ok(!json.text.includes('\\ud83d'), 'JSON mein lone escape nahi');
  assert.equal(boardOf(JSON.parse(json.text)).props.text, 'a'.repeat(280));

  const jsModules = {};
  for (const name of EXPORT_REQUIRED_MODULES) {
    jsModules[name] = readFileSync(
      new URL(`../src/${name}.js`, import.meta.url), 'utf8');
  }
  const out = buildExportHtml(g, { jsModules });
  assert.equal(out.ok, true, JSON.stringify(out.errors));
  assert.equal(out.externalRequests, 0);
  assert.ok(!out.html.includes('\\ud83d'), 'HTML mein lone escape nahi');
  assert.ok(!out.html.includes('a'.repeat(281)), 'overlong tail embedded nahi');
  assert.equal(out.html.match(/<script>/g).length, 1);
  assert.equal(out.html.match(/<\/script>/g).length, 1);
  assert.ok(out.warnings.some((w) => w.code === 'TRUNCATED'));
});

test('291 save/load + rename: saaf stored waisa hi, purana save corrupt nahi', async () => {
  const store = createProjectStore({ indexedDB: null });
  const imported = importGameJSON(JSON.stringify(
    gameWith({ text: 'क'.repeat(500) }))).game;
  const saved = await store.saveProject(imported);
  let loaded = await store.loadProject(saved.id);
  assert.equal(boardOf(loaded).props.text, 'क'.repeat(280));
  await store.renameProject(saved.id, 'Naya Naam');
  loaded = await store.loadProject(saved.id);
  assert.equal(loaded.name, 'Naya Naam');
  assert.equal(boardOf(loaded).props.text, 'क'.repeat(280),
    'rename board ko nahi chhuta');

  // Fix se pehle stored overlong/lone wala save: load par
  // corrupt nahi banta (validator naram), edit par 120 clamp.
  const old = gameWith({ text: `a\uD83Db${'x'.repeat(500)}` });
  const savedOld = await store.saveProject(old);
  const loadedOld = await store.loadProject(savedOld.id);
  assert.equal(boardOf(loadedOld).props.text.length, 503);
  const res = editSignboardText(loadedOld, 4, 9,
    getSignboardText(boardOf(loadedOld)));
  assert.equal(res.ok, true);
  assert.ok(boardOf(loadedOld).props.text.length <= 120);
  assert.ok(!hasLone(boardOf(loadedOld).props.text));
});

test('291 validator naram, sanitizer canonical; generic 1000-kat grapheme-safe', () => {
  // Validator signboard props par sakht nahi: purana stored
  // save (overlong/non-string/lone) corrupt na bane. Safai
  // sanitizeGame ki zimmedari hai, jo har aane wale raaste par hai.
  for (const props of [
    { text: 'a'.repeat(5000) }, { text: 42 }, { text: 'a\uD83Db' },
  ]) {
    assert.equal(validateGame(gameWith(props)).ok, true, JSON.stringify(props));
  }
  const { game: clean } = sanitizeGame(gameWith({ text: 'a'.repeat(5000) }));
  assert.equal(boardOf(clean).props.text.length, 280);

  // Signboard se bahar ki lambi string: 1000 cap wahi, par
  // kaat grapheme-safe (pehle slice aadha family chhodta tha).
  const pad = 'a'.repeat(1000 - FAMILY.length + 1); // family fit nahi
  const g = gameWith({ note: `${pad}${FAMILY}bbbb\uD83D` }, 'coin');
  const r = importGameJSON(JSON.stringify(g));
  assert.equal(r.ok, true);
  assert.equal(boardOf(r.game).props.note, pad);
  assert.ok(!hasLone(boardOf(r.game).props.note));
});

test('291 edit/set stored clamp: ZWJ kinara 120 par poora gire/bache', () => {
  const entity = { id: 'b', type: 'signboard', x: 0, y: 0,
    props: { textHi: 'पुराना', textEn: 'Old' } };
  const padOver = 'a'.repeat(121 - FAMILY.length);
  const res = setSignboardText(entity, `${padOver}${FAMILY}bbbb`);
  assert.deepEqual(res, { ok: true, text: padOver, truncated: true, cleaned: false, errors: [] }); // Task 299 shape
  assert.equal(entity.props.text, padOver);
  const padExact = 'a'.repeat(120 - FAMILY.length);
  setSignboardText(entity, `${padExact}${FAMILY}bbbb`);
  assert.equal(entity.props.text, padExact + FAMILY);
  assert.equal(getSignboardText(entity), padExact + FAMILY);
});
