// Task 301 (Wave 48): export (JSON/HTML) par signboard
// kata/saaf/drop warning export karne wale ko dikhe, teeno
// bhasha mein. Pehle dono export warnings phenk dete the —
// JSON par koi status hi nahi, HTML par sirf size report —
// purana stored lamba sandesh file mein chup-chaap kat jaata
// tha (Wave 47 doc ki seema). Aam raaste par kata hota hi
// nahi: editor 120 par, import/share 280 par pehle hi kaat
// dete hain; kata sirf purane/handmade stored board par hota
// hai — woh sach bhi yahan pin hai. Warning editor ke sthir
// role=status notice mein hai, export file ke andar nahi.
// Real phone/screen-reader UNTESTED — Node + source wiring
// pin hai. Users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exportGameJSON } from '../src/transfer.js';
import { buildExportHtml, EXPORT_REQUIRED_MODULES } from '../src/exporter.js';
import { formatSignboardExportNotice } from '../src/error-messages.js';
import {
  MAX_SIGNBOARD_CHARS, MAX_SIGNBOARD_TEXT_CHARS, setSignboardText,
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
function runtimeSources() {
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = read(`src/${name}.js`);
  }
  return { css: read('styles.css'), jsModules };
}
const boardWarnings = (warnings) =>
  warnings.filter((w) => /\.props\.(text|textHi|textEn)$/.test(w.path));

test('301 HTML export kata board: teeno bhasha, ekvachan, 280 seema sach', () => {
  const game = gameWithBoards([{ text: 'a'.repeat(300) }]);
  const out = buildExportHtml(game, runtimeSources(), { lang: 'hi' });
  assert.equal(out.ok, true);
  assert.deepEqual(boardWarnings(out.warnings).map((w) => w.code),
    ['TRUNCATED']);
  assert.match(formatSignboardExportNotice(out.warnings, 'hi'),
    /^⚠️ 1 बोर्ड का संदेश बहुत लंबा था — निकली फ़ाइल में 280 अक्षर की सीमा पर काटकर गया है, आख़िरी हिस्सा फ़ाइल में नहीं है।$/);
  assert.match(formatSignboardExportNotice(out.warnings, 'en'),
    /^⚠️ 1 board's message was too long — in the exported file it was cut at the 280-character limit, so the end is not in the file\.$/);
  assert.match(formatSignboardExportNotice(out.warnings, 'hinglish'),
    /^⚠️ 1 board ka sandesh bahut lamba tha — nikli file me 280 akshar ki seema par kaatkar gaya hai, aakhiri hissa file me nahi hai\.$/);
  // Seema asal cap hai; kitna kata (20) ye sankhya invent nahi.
  assert.equal(MAX_SIGNBOARD_CHARS, 280);
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.doesNotMatch(formatSignboardExportNotice(out.warnings, lang),
      /\b20\b/);
  }
  // Galat lang = Hindi (Hindi-first).
  assert.equal(formatSignboardExportNotice(out.warnings, 'xx'),
    formatSignboardExportNotice(out.warnings, 'hi'));
  // File ke andar kata board hai, warning text nahi ghusa;
  // editor ka game bhi nahi badla (kata sirf file mein hai).
  assert.ok(out.html.includes('a'.repeat(280)));
  assert.ok(!out.html.includes('a'.repeat(281)));
  assert.ok(!out.html.includes('निकली फ़ाइल में 280 अक्षर'));
  assert.equal(game.entities[1].props.text.length, 300);
});

test('301 JSON export kata: bahuvachan + ek board do key = board ek hi', () => {
  const two = exportGameJSON(gameWithBoards([
    { text: 'a'.repeat(300) }, { text: 'b'.repeat(5000) },
  ]));
  assert.equal(two.ok, true);
  assert.match(formatSignboardExportNotice(two.warnings, 'hi'),
    /^⚠️ 2 बोर्डों के संदेश बहुत लंबे थे — निकली फ़ाइल में 280 अक्षर/);
  assert.match(formatSignboardExportNotice(two.warnings, 'en'),
    /^⚠️ 2 boards' messages were too long/);
  assert.match(formatSignboardExportNotice(two.warnings, 'hinglish'),
    /^⚠️ 2 boardon ke sandesh bahut lambe the/);
  // Ek board: text+textHi dono katein aur 5000 par generic
  // 1000-kat + 280-kat do TRUNCATED aayein — gin-ti phir bhi 1.
  const one = exportGameJSON(gameWithBoards([{
    text: 'a'.repeat(5000), textHi: 'b'.repeat(300),
  }]));
  assert.ok(one.warnings.filter((w) => w.code === 'TRUNCATED').length >= 3);
  assert.match(formatSignboardExportNotice(one.warnings, 'hi'), /^⚠️ 1 बोर्ड/);
  // File ke andar warning nahi, kata board hai.
  assert.ok(!two.text.includes('निकली फ़ाइल'));
  assert.equal(JSON.parse(two.text).entities[1].props.text.length, 280);
});

test('301 saaf/drop warning alag sach bole, kata na bole', () => {
  const cleaned = exportGameJSON(gameWithBoards([{ text: 'a\u0001b' }]));
  assert.match(formatSignboardExportNotice(cleaned.warnings, 'hi'),
    /1 बोर्ड का संदेश साफ़ करके फ़ाइल में गया है/);
  assert.doesNotMatch(formatSignboardExportNotice(cleaned.warnings, 'hi'),
    /काट/);
  assert.match(formatSignboardExportNotice(cleaned.warnings, 'en'),
    /cleaned for the exported file/);
  assert.match(formatSignboardExportNotice(cleaned.warnings, 'hinglish'),
    /saaf karke file me gaya hai/);
  const dropped = exportGameJSON(gameWithBoards([{ text: 42 }]));
  assert.match(formatSignboardExportNotice(dropped.warnings, 'hi'),
    /1 बोर्ड का संदेश शब्दों में नहीं था — वह हिस्सा फ़ाइल में नहीं गया/);
  assert.match(formatSignboardExportNotice(dropped.warnings, 'en'),
    /was not text — that part is not in the exported file/);
  assert.match(formatSignboardExportNotice(dropped.warnings, 'hinglish'),
    /shabdon me nahi tha — woh hissa file me nahi gaya/);
  // Sirf kinare ki jagah hati to kata nahi, saaf bola jaaye.
  const spaced = exportGameJSON(
    gameWithBoards([{ text: 'a'.repeat(280) + ' ' }]));
  assert.deepEqual(boardWarnings(spaced.warnings).map((w) => w.code),
    ['STRING_CLEANED']);
  assert.doesNotMatch(formatSignboardExportNotice(spaced.warnings, 'hi'),
    /काट/);
  // Teeno kind ek saath: teeno baatein, ek hi ⚠️ aage.
  const mixed = exportGameJSON(gameWithBoards([
    { text: 'a'.repeat(300) }, { text: 'x\u0001y' }, { text: 42 },
  ]));
  const notice = formatSignboardExportNotice(mixed.warnings, 'hi');
  assert.match(notice, /काटकर गया है/);
  assert.match(notice, /साफ़ करके फ़ाइल में गया है/);
  assert.match(notice, /शब्दों में नहीं था/);
  assert.equal((notice.match(/⚠️/g) || []).length, 1);
});

test('301 aam raasta saaf pin: editor/import cap ke baad export par kata nahi', () => {
  // Editor mein 200 likho to stored 120 rehta hai (warning
  // wahi mil jaati hai, Task 299) — export par kuch nahi katta.
  const board = { id: 'b', type: 'signboard', x: 0, y: 0, props: {} };
  setSignboardText(board, 'x'.repeat(200));
  assert.equal(board.props.text.length, MAX_SIGNBOARD_TEXT_CHARS);
  const game = gameWithBoards([board.props]);
  assert.deepEqual(boardWarnings(exportGameJSON(game).warnings), []);
  assert.equal(
    formatSignboardExportNotice(exportGameJSON(game).warnings, 'hi'), null);
  const html = buildExportHtml(game, runtimeSources(), {});
  assert.equal(html.ok, true);
  assert.equal(formatSignboardExportNotice(html.warnings, 'hi'), null);
  // Theek 280 aur chhota board bhi bina warning jaaye.
  for (const text of ['a'.repeat(280), 'छोटा संदेश']) {
    const out = exportGameJSON(gameWithBoards([{ text }]));
    assert.equal(formatSignboardExportNotice(out.warnings, 'hi'), null);
  }
});

test('301 gin-ti pakki na ho to sankhya invent nahi; hostile/other par null', () => {
  const cut = [
    { code: 'TRUNCATED', path: 'entities[1].props.text', message: 'x' },
    { code: 'WARNINGS_TRUNCATED', path: '', message: 'x' },
  ];
  assert.match(formatSignboardExportNotice(cut, 'hi'),
    /^⚠️ कुछ बोर्डों के संदेश बहुत लंबे थे/);
  assert.doesNotMatch(formatSignboardExportNotice(cut, 'hi'), /\d+ बोर्ड/);
  assert.match(formatSignboardExportNotice(cut, 'en'), /^⚠️ Some boards'/);
  assert.match(formatSignboardExportNotice(cut, 'hinglish'),
    /^⚠️ Kuch boardon ke/);
  // Doosri jagah ke export warning signboard nahi bante.
  assert.equal(formatSignboardExportNotice([
    { code: 'TRUNCATED', path: 'rules', message: 'x' },
    { code: 'EXPORT_OVER_CAP', path: '', message: 'x' },
    { code: 'EXTERNAL_URL_TEXT', path: 'css', message: 'x' },
    { code: 'STRING_CLEANED', path: 'name', message: 'x' },
  ], 'hi'), null);
  for (const bad of [null, undefined, 'x', 42, [null, 'x', {}, { code: 1 }]]) {
    assert.equal(formatSignboardExportNotice(bad, 'hi'), null);
  }
  assert.equal(formatSignboardExportNotice([], 'hi'), null);
});

test('301 fail export par file nahi — warning dikhana jhooth hoga', () => {
  // Galat game: dono export fail, warnings khaali.
  const bad = gameWithBoards([{ text: 'a'.repeat(300) }]);
  bad.entities = bad.entities.slice(1); // start gaya
  const json = exportGameJSON(bad);
  assert.equal(json.ok, false);
  assert.equal(formatSignboardExportNotice(json.warnings, 'hi'), null);
  const html = buildExportHtml(bad, runtimeSources(), {});
  assert.equal(html.ok, false);
  assert.equal(formatSignboardExportNotice(html.warnings, 'hi'), null);
  // Runtime na mile to warnings mein kata board hai, lekin
  // file bani nahi — app sirf safal export par notice dikhaye
  // (wiring neeche pin hai).
  const noRuntime = buildExportHtml(
    gameWithBoards([{ text: 'a'.repeat(300) }]),
    { css: '', jsModules: {} }, {});
  assert.equal(noRuntime.ok, false);
  assert.ok(boardWarnings(noRuntime.warnings).length > 0);
});

test('301 wiring: dono export notice dikhayein, sthir aria-live raasta', () => {
  const app = read('src/app.js');
  // Formatter app mein aaya, dono safal export use karein.
  assert.match(app, /formatSignboardExportNotice/);
  assert.equal(
    (app.match(/noteExportSignboardWarnings\(out\.warnings\)/g) || []).length,
    2);
  // Fail/catch par purani warning saaf (file bani nahi).
  assert.ok(
    (app.match(/noteExportSignboardWarnings\(null\)/g) || []).length >= 3);
  // Naya game adopt ho to purani export warning na rahe;
  // bhasha badle to notice nayi bhasha mein phir bane.
  assert.match(app, /exportSignboardWarnings = null; \/\/ Task 301/);
  assert.ok(
    (app.match(/renderExportSignboardNotice\(\)/g) || []).length >= 3);
  // Notice sthir role=status paragraph hai — draw()/HUD use
  // nahi chhuta, isliye play ke har frame mein ghayab nahi hota.
  assert.match(read('index.html'),
    /<p id="export-notice" class="share-notice" role="status" aria-live="polite" hidden><\/p>/);
  const drawBody = app.slice(app.indexOf('function draw()'),
    app.indexOf('function zoomBounds()'));
  assert.ok(!drawBody.includes('export-notice'));
  // Warning export file ke andar ghusane ka raasta nahi:
  // exporter formatter ko jaanta hi nahi.
  assert.ok(!read('src/exporter.js').includes('SignboardExportNotice'));
  assert.ok(!read('src/transfer.js').includes('SignboardExportNotice'));
});
