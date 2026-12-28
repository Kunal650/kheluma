// Wave 27 Task 198 tests: pilot tracker -> score sheet jod
// (src/pilot-time-tracker.js scoreSheetRow/scoreSheetCsv +
// pilot-time-tracker.html copy button). Design: tracker ek CSV row
// deta hai (header + row) jo scorecard table ke kram mein hai;
// pilot-score-sheet.html static/paper hi rehti hai taaki purane
// creator ka localStorage data nayi sheet par chupke se na bhar
// jaaye. Jo tracker nahi jaanta (device, share/remix, wapas, paid,
// notes) wo khaali "haath se bharo" hai — andaza nahi, aur "nahi
// pata" kabhi "na" nahi banta. Asli tap/copy/print insaan ka kaam
// hai (UNTESTED); ye tests wahi pin karte hain jo Node imaandari
// se check kar sakta hai.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  GATE_LIMIT_MS,
  SCORE_SHEET_COLUMNS,
  emptySession,
  setCreatorCode,
  startSession,
  stopSession,
  markMilestone,
  addHelp,
  scoreSheetRow,
  scoreSheetCsv,
} from '../src/pilot-time-tracker.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const trackerHtml = read('pilot-time-tracker.html');
const sheetHtml = read('pilot-score-sheet.html');
const DEVANAGARI = /[\u0900-\u097F]/;
const T0 = 1_800_000_000_000; // fixed ghadi, asli session nahi
const MIN = 60 * 1000;

// Column index naam se, taaki kram badle to test sach bole.
const col = (name) => {
  const i = SCORE_SHEET_COLUMNS.indexOf(name);
  assert.ok(i >= 0, `column maujood: ${name}`);
  return i;
};
const cell = (row, name) => row[col(name)];

function started(code = 'C-07') {
  let s = setCreatorCode(emptySession(), code).session;
  s = startSession(s, T0).session;
  return s;
}

// Chhota RFC 4180 parser: CSV ko wapas cells mein padhkar round-trip
// pin karo (comma/quote wale note ke saath bhi).
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else field += ch;
  }
  row.push(field);
  rows.push(row);
  return rows;
}

test('columns: scorecard kram pehle, Hindi header, haath-se wale saaf labelled', () => {
  assert.ok(Object.isFrozen(SCORE_SHEET_COLUMNS));
  // docs/PILOT-SCORECARD.md table ka kram: Creator, Device, Started,
  // Published, Minutes, Unaided, Assists, Shared, Returned, Paid, Notes.
  assert.deepEqual(SCORE_SHEET_COLUMNS.slice(0, 11), [
    'Creator code',
    'Device (फ़ोन/PC) — हाथ से भरो',
    'शुरू तारीख़',
    'Publish हुआ?',
    'Publish तक मिनट',
    'बिना मदद publish?',
    'मदद (कितनी बार, क्या)',
    'Share/remix हुआ? — हाथ से भरो',
    'वापस आया (दूसरा session)? — हाथ से भरो',
    'Paid commitment (approved path)? — हाथ से भरो',
    'Notes (दिक्कत कहाँ आई) — हाथ से भरो',
  ]);
  for (const name of SCORE_SHEET_COLUMNS.slice(1)) {
    assert.match(name, DEVANAGARI, `Hindi header: ${name}`);
  }
  // Sheet wale hi shabd: share/remix, wapas, paid approved path.
  for (const s of ['Share / remix', 'वापस आया', 'Paid commitment', 'approved payment path']) {
    assert.ok(sheetHtml.includes(s), `score sheet par bhi hai: ${s}`);
  }
});

test('pass session ki row: code, samay, haan, aur haath-se khaane khaali', () => {
  let s = started('C-07');
  s = markMilestone(s, 'firstTile', T0 + 2 * MIN).session;
  s = markMilestone(s, 'firstPlaytest', T0 + 9 * MIN).session;
  s = markMilestone(s, 'publish', T0 + 18 * MIN).session;
  s = stopSession(s, T0 + 20 * MIN).session;
  const row = scoreSheetRow(s, T0 + 25 * MIN);
  assert.equal(row.length, SCORE_SHEET_COLUMNS.length);
  assert.equal(cell(row, 'Creator code'), 'C-07');
  assert.match(cell(row, 'शुरू तारीख़'), /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(cell(row, 'Publish हुआ?'), 'हाँ');
  assert.equal(cell(row, 'Publish तक मिनट'), '18.00');
  assert.equal(cell(row, 'बिना मदद publish?'), 'हाँ');
  assert.equal(cell(row, 'मदद (कितनी बार, क्या)'), '0 बार');
  assert.match(cell(row, 'Session शुरू (घड़ी)'), /^\d{2}:\d{2}:\d{2}$/);
  assert.match(cell(row, 'Publish समय (घड़ी)'), /^\d{2}:\d{2}:\d{2}$/);
  assert.equal(cell(row, 'शुरू से publish तक (mm:ss)'), '18:00');
  assert.equal(cell(row, '30 मिनट से कम में publish?'), 'हाँ');
  assert.equal(cell(row, 'Publish से पहले मदद (बार)'), '0');
  assert.equal(cell(row, 'कुल मदद (बार)'), '0');
  assert.equal(cell(row, 'पहला tile (mm:ss)'), '02:00');
  assert.equal(cell(row, 'पहला playtest (mm:ss)'), '09:00');
  assert.equal(cell(row, 'Gate-2 पास?'), 'हाँ');
  assert.equal(cell(row, 'Tracker हालत'), 'ख़त्म');
  // Jo tracker nahi jaanta wo khaali hai — andaza kabhi nahi.
  for (const name of SCORE_SHEET_COLUMNS.filter((c) => c.includes('हाथ से भरो'))) {
    assert.equal(cell(row, name), '', `haath-se khaana khaali: ${name}`);
  }
});

test('madad + der se publish: na sach bolta hai, note row mein dikhta hai', () => {
  let s = started('C-03');
  s = addHelp(s, T0 + 5 * MIN, 'tile, phir "share" button dikhaya').session;
  s = markMilestone(s, 'publish', T0 + 31 * MIN).session;
  s = stopSession(s, T0 + 33 * MIN).session;
  const row = scoreSheetRow(s, T0 + 34 * MIN);
  assert.equal(cell(row, 'Publish हुआ?'), 'हाँ');
  assert.equal(cell(row, 'Publish तक मिनट'), '31.00');
  assert.equal(cell(row, 'बिना मदद publish?'), 'ना');
  assert.equal(cell(row, '30 मिनट से कम में publish?'), 'ना');
  assert.equal(cell(row, 'Gate-2 पास?'), 'ना');
  assert.equal(cell(row, 'Publish से पहले मदद (बार)'), '1');
  assert.equal(cell(row, 'कुल मदद (बार)'), '1');
  assert.equal(
    cell(row, 'मदद (कितनी बार, क्या)'),
    '1 बार — 05:00 पर tile, phir "share" button dikhaya'
  );
  assert.equal(cell(row, 'पहला tile (mm:ss)'), 'नहीं हुआ');
});

test('publish ke baad ki madad: bina-madad haan rehta hai, kul ginti dikhti hai', () => {
  let s = started('C-04');
  s = markMilestone(s, 'publish', T0 + 15 * MIN).session;
  s = addHelp(s, T0 + 16 * MIN, 'remix samjhaya').session;
  s = stopSession(s, T0 + 17 * MIN).session;
  const row = scoreSheetRow(s, T0 + 18 * MIN);
  assert.equal(cell(row, 'बिना मदद publish?'), 'हाँ');
  assert.equal(cell(row, 'Gate-2 पास?'), 'हाँ');
  assert.equal(cell(row, 'Publish से पहले मदद (बार)'), '0');
  assert.equal(cell(row, 'कुल मदद (बार)'), '1');
  assert.match(cell(row, 'मदद (कितनी बार, क्या)'), /remix samjhaya/);
});

test('minute rounding sach: 29:59.9 par 29.99, thik 30:00 par na', () => {
  let s = started('C-01');
  s = markMilestone(s, 'publish', T0 + GATE_LIMIT_MS - 100).session;
  let row = scoreSheetRow(s, T0 + GATE_LIMIT_MS);
  assert.equal(cell(row, 'Publish तक मिनट'), '29.99', '30.00 kabhi jhooth nahi');
  assert.equal(cell(row, '30 मिनट से कम में publish?'), 'हाँ');
  assert.equal(cell(row, 'Gate-2 पास?'), 'हाँ');

  s = started('C-02');
  s = markMilestone(s, 'publish', T0 + GATE_LIMIT_MS).session;
  row = scoreSheetRow(s, T0 + GATE_LIMIT_MS + MIN);
  assert.equal(cell(row, 'Publish तक मिनट'), '30.00');
  assert.equal(cell(row, '30 मिनट से कम में publish?'), 'ना');
  assert.equal(cell(row, 'Gate-2 पास?'), 'ना');
});

test('chal raha session, publish baaki: "abhi tay nahi", na kabhi nahi', () => {
  let s = started('C-05');
  s = markMilestone(s, 'firstTile', T0 + 3 * MIN).session;
  const row = scoreSheetRow(s, T0 + 10 * MIN);
  assert.equal(cell(row, 'Publish हुआ?'), 'अभी तय नहीं');
  assert.equal(cell(row, 'Publish तक मिनट'), '');
  assert.equal(cell(row, 'बिना मदद publish?'), 'अभी तय नहीं');
  assert.equal(cell(row, '30 मिनट से कम में publish?'), 'अभी तय नहीं');
  assert.equal(cell(row, 'Gate-2 पास?'), 'अभी तय नहीं');
  assert.equal(cell(row, 'Publish समय (घड़ी)'), '');
  assert.equal(cell(row, 'पहला tile (mm:ss)'), '03:00');
  assert.equal(cell(row, 'पहला playtest (mm:ss)'), 'नहीं हुआ');
  assert.match(cell(row, 'Tracker हालत'), /चल रहा है/);
  assert.match(cell(row, 'Tracker हालत'), /अंतिम नहीं/);
});

test('bina publish khatm: publish na, gate-2 na, wajah saaf', () => {
  let s = started('C-06');
  s = addHelp(s, T0 + 4 * MIN).session;
  s = stopSession(s, T0 + 30 * MIN).session;
  const row = scoreSheetRow(s, T0 + 31 * MIN);
  assert.equal(cell(row, 'Publish हुआ?'), 'ना');
  assert.equal(cell(row, 'Publish तक मिनट'), '');
  assert.equal(cell(row, 'बिना मदद publish?'), 'publish नहीं हुआ');
  assert.equal(cell(row, '30 मिनट से कम में publish?'), 'ना (publish नहीं हुआ)');
  assert.equal(cell(row, 'Gate-2 पास?'), 'ना');
  assert.equal(cell(row, 'Publish से पहले मदद (बार)'), '1');
  assert.equal(cell(row, 'मदद (कितनी बार, क्या)'), '1 बार — 04:00 पर (note नहीं)');
  assert.equal(cell(row, 'Tracker हालत'), 'ख़त्म');
});

test('shuru hi nahi hua: row khaali, koi fake haan/na nahi', () => {
  const s = setCreatorCode(emptySession(), 'C-09').session;
  const row = scoreSheetRow(s, T0);
  assert.equal(cell(row, 'Creator code'), 'C-09');
  for (const name of SCORE_SHEET_COLUMNS.slice(1, -1)) {
    assert.equal(cell(row, name), '', `khaali: ${name}`);
  }
  assert.equal(cell(row, 'Tracker हालत'), 'शुरू नहीं हुआ');
  assert.deepEqual(scoreSheetRow(null, T0)[0], '');
  assert.equal(cell(scoreSheetRow('junk', T0), 'Tracker हालत'), 'शुरू नहीं हुआ');
});

test('CSV: header + ek row, comma/quote wala note round-trip hota hai', () => {
  let s = started('C-08');
  s = addHelp(s, T0 + 5 * MIN, 'tile, phir "share" button').session;
  s = markMilestone(s, 'publish', T0 + 12 * MIN).session;
  s = stopSession(s, T0 + 13 * MIN).session;
  const csv = scoreSheetCsv(s, T0 + 14 * MIN);
  const parsed = parseCsv(csv);
  assert.equal(parsed.length, 2, 'sirf header + row');
  assert.deepEqual(parsed[0], [...SCORE_SHEET_COLUMNS]);
  assert.deepEqual(parsed[1], scoreSheetRow(s, T0 + 14 * MIN));
  assert.ok(csv.includes('""share""'), 'andar ka quote dugna');
  assert.doesNotMatch(csv, /@|\+91/, 'row mein contact nahi');
});

test('tracker page: row preview + copy button, Hindi note, khaali row roki jaati hai', () => {
  for (const s of [
    'Score sheet / scorecard',
    'पहली line header, दूसरी line इस creator की row',
    'Score sheet row copy करो (CSV)',
    'हाथ से भरो',
    'tracker अंदाज़ा नहीं लगाता',
    '“नहीं पता” को “ना” नहीं बनाता',
    'row अभी अंतिम नहीं है',
    'पहले session शुरू करो — खाली row copy नहीं होगी।',
    'session अभी चल रहा है, row अंतिम नहीं है',
    'हाथ से भरने वाले ख़ाने भरो',
  ]) {
    assert.ok(trackerHtml.includes(s), `page text: ${s}`);
  }
  assert.ok(trackerHtml.includes('id="scoresheet-row"'), 'row textarea');
  assert.ok(trackerHtml.includes('id="copy-row-btn"'), 'copy row button');
  assert.match(trackerHtml, /scoreSheetCsv\(session, Date\.now\(\)\)/);
  assert.match(trackerHtml, /navigator\.clipboard\.writeText/);
});

test('zero external + data local: copy ke alawa kuch bahar nahi jaata', () => {
  assert.doesNotMatch(trackerHtml, /https?:\/\//i, 'no external URL');
  assert.doesNotMatch(trackerHtml, /\b(?:src|href)\s*=/i, 'no src/href');
  assert.doesNotMatch(trackerHtml, /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/);
  assert.ok(trackerHtml.includes('कहीं भेजा नहीं जाता'), 'data local, stated');
  // Score sheet page static/paper hi hai: localStorage se prefill
  // nahi hota, taaki purane creator ka data nayi sheet par na aaye.
  assert.doesNotMatch(sheetHtml, /localStorage/, 'score sheet prefill nahi hoti');
  assert.doesNotMatch(sheetHtml, /\b(?:src|href)\s*=/i, 'score sheet bhi zero external');
});

test('inline copy drift nahi + inline row asal mein banti hai (offline)', () => {
  const m = trackerHtml.match(
    /\/\/ === inline pilot-time-tracker logic \(src\/pilot-time-tracker\.js ki copy\) ===\n([\s\S]*?)\n\/\/ === inline pilot-time-tracker logic khatm ===/
  );
  assert.ok(m, 'inline copy markers present');
  const src = read('src/pilot-time-tracker.js').replace(/^export /gm, '').trim();
  assert.equal(m[1].trim(), src, 'inline copy drifted — re-inline karo');
  const make = new Function(
    m[1] +
      '\nreturn { emptySession, setCreatorCode, startSession, markMilestone, scoreSheetCsv };'
  );
  const inline = make();
  let s = inline.setCreatorCode(inline.emptySession(), 'C-10').session;
  s = inline.startSession(s, T0).session;
  s = inline.markMilestone(s, 'publish', T0 + 10 * MIN).session;
  const parsed = parseCsv(inline.scoreSheetCsv(s, T0 + 11 * MIN));
  assert.equal(parsed[1][0], 'C-10');
  assert.equal(parsed[1][3], 'हाँ');
});

test('offline precache: tracker page + logic sw.js mein hain', () => {
  const sw = read('sw.js');
  assert.ok(sw.includes("'./pilot-time-tracker.html'"), 'page precached');
  assert.ok(sw.includes("'./src/pilot-time-tracker.js'"), 'logic precached');
  assert.ok(sw.includes("'./pilot-score-sheet.html'"), 'score sheet precached');
});
