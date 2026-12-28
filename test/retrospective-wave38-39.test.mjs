// Wave 38-39 retrospective (docs/RETROSPECTIVE-WAVE38-39.md).
// Run: node --test test/retrospective-wave38-39.test.mjs
//
// Docs only. These checks pin the per-wave summary, the honest
// 0/10 gate, deferred 104/106/107, the UNTESTED list (real phone,
// screen reader, speaker, QR scan, print, download/file-picker),
// the real fixes (Wave 38: door resurrect stale opened id, 5 card
// lang bugs, print cascade certainty chhed, Hindi ank countForm;
// Wave 39: door id reuse infinite loop, 6 page lang bugs, print
// @layer 5 chhed, count form 3 jagah, docs sweep 7 fix, shell
// total 868.7 KiB khula flag), and pilot-serving next steps; they
// reject invented Captain650 sign-off (pending/awaited is the
// truth) and fake users/income/upload/outreach/sale claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/RETROSPECTIVE-WAVE38-39.md', import.meta.url);
const read = () => readFileSync(docUrl, 'utf8');

test('retrospective exists with descriptor, honest board, verified numbers', () => {
  assert.ok(existsSync(docUrl), 'docs/RETROSPECTIVE-WAVE38-39.md missing');
  const doc = read();
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
  assert.ok(doc.includes('Cost ₹0'));
  assert.ok(doc.includes('257/100,000'));
  assert.ok(doc.includes('247 → 257'));
  assert.ok(doc.includes('Tasks 251–260'));
  // Ledger rows: 260 rows, 257 PASS, 3 DEFERRED.
  assert.ok(doc.includes('260'));
  // Merge records: shuruaat 2092, Wave 38 ant 2154, Wave 39 ant 2212.
  assert.ok(doc.includes('2092'));
  assert.ok(doc.includes('2154'));
  assert.ok(doc.includes('2212'));
  // Maker, never play-and-earn; pricing unchanged, nothing for sale.
  assert.ok(/play-and-earn/.test(doc));
  assert.ok(/kuch bhi sale par nahi/.test(doc));
  assert.ok(doc.includes('₹199–499'));
  assert.ok(doc.includes('₹999'));
  assert.ok(/subscription nahi/.test(doc));
});

test('per-wave summary covers Waves 38-39 with 5 PASS each', () => {
  const doc = read();
  for (const row of [
    /\| 38 \|.*\| 251–255 \| 5 \|/,
    /\| 39 \|.*\| 256–260 \| 5 \|/,
  ]) {
    assert.ok(row.test(doc), `missing wave row matching ${row}`);
  }
  for (const name of [
    'door-resurrect-wave38.test.mjs',
    'DOOR-RESURRECT-WAVE38.md',
    'card-lang-attribute-wave38.test.mjs',
    'CARD-LANG-ATTRIBUTE-WAVE38.md',
    'print-cascade-wave38.test.mjs',
    'PRINT-CASCADE-WAVE38.md',
    'hindi-ank-copy-wave38.test.mjs',
    'HINDI-ANK-COPY-WAVE38.md',
    'RETROSPECTIVE-WAVE36-37.md',
    'door-id-reuse-wave39.test.mjs',
    'DOOR-ID-REUSE-WAVE39.md',
    'lang-attribute-pages-wave39.test.mjs',
    'LANG-ATTRIBUTE-PAGES-WAVE39.md',
    'print-layer-wave39.test.mjs',
    'PRINT-LAYER-WAVE39.md',
    'count-form-wave39.test.mjs',
    'COUNT-FORM-WAVE39.md',
    'DOCS-STALE-SWEEP-WAVE39.md',
  ]) {
    assert.ok(doc.includes(name), `missing deliverable ${name}`);
  }
  assert.ok(doc.includes('247 → 252'));
  assert.ok(doc.includes('252 → 257'));
});

test('Wave 38 door resurrect stale opened id, bina chaabi khula', () => {
  const doc = read();
  assert.ok(/## Bug kahani/.test(doc));
  assert.ok(/1 asal bug mila aur fix\s+hua/.test(doc));
  assert.ok(/stale opened id saaf nahi karta tha/.test(doc));
  assert.ok(/bina chaabi khula\s+resurrect/.test(doc));
  assert.ok(/closeDoor yahi stale id pehle\s+se saaf karta tha/.test(doc));
  assert.ok(/hash pins barkarar/i.test(doc));
  assert.ok(/Real phone UNTESTED hai/.test(doc));
});

test('Wave 38 card lang 5 bugs aur print cascade certainty', () => {
  const doc = read();
  assert.ok(/5 asal bug mile\s+aur fix hue/.test(doc));
  assert.ok(/lang="hinglish"/.test(doc));
  assert.ok(/lang="hi-Latn"/.test(doc));
  assert.ok(/script gin kar lang chuna jaata hai/.test(doc));
  assert.ok(/Real\s+phone aur real screen reader UNTESTED hai/.test(doc));
  // Print cascade: shart-wala override shield nahi, asal print nahi hua.
  assert.ok(/shart-wale\s+override ko shield maan leta tha/.test(doc));
  assert.ok(/certainty hai/.test(doc));
  assert.ok(/mutation proof/.test(doc));
  assert.ok(/asal print UNTESTED hai/.test(doc));
  // Hindi ank copy: countForm, ank Latin pin.
  assert.ok(/count=1 par bahuvachan/.test(doc));
  assert.ok(/countForm/.test(doc));
  assert.ok(/Devanagari ank\s+kahin nahi/.test(doc));
});

test('Wave 39 door id reuse infinite loop aur page lang 6 bugs', () => {
  const doc = read();
  assert.ok(/door-1e\+21/.test(doc));
  assert.ok(/infinite loop mein atak jata tha/.test(doc));
  assert.ok(/BigInt mein gina jaata hai/.test(doc));
  assert.ok(/6 jagah asal\s+bug mile aur fix hue/.test(doc));
  assert.ok(/13 pages recursive auto-discover/.test(doc));
  assert.ok(/export HTML teeno bhasha/.test(doc));
});

test('Wave 39 print layer 5 chhed, count form 3 jagah, size khula flag', () => {
  const doc = read();
  assert.ok(/5 chhed synthetic saabit\s+hue aur band hue/.test(doc));
  assert.ok(/phantom layer bana leta tha/.test(doc));
  assert.ok(/asal page leak koi nahi mila/.test(doc));
  assert.ok(/fix invent nahi kiya gaya/.test(doc));
  // Count form: tutorial/verify/import ekvachan.
  assert.ok(/3 jagah asal copy\s+bug mile aur fix hue/.test(doc));
  assert.ok(doc.includes('1/3 पूरा हुआ'));
  assert.ok(/1 rule left out/.test(doc));
  // Docs sweep 7 fix, guard sakht; shell total badha — khula flag.
  assert.ok(/7 fix hue/.test(doc));
  assert.ok(/size\s+attribution, per-module disk-naap/.test(doc));
  assert.ok(/868\.7 KiB/.test(doc));
  assert.ok(/867\.2 KiB/.test(doc));
  assert.ok(/khula flag\s+hai, band nahi/.test(doc));
  assert.ok(/cap nahi badhaya/.test(doc));
});

test('deferred 104/106/107 stay deferred, 0 new deferred', () => {
  const doc = read();
  assert.ok(/Naye DEFERRED: 0/.test(doc));
  assert.ok(doc.includes('104 (multi-level)'));
  assert.ok(doc.includes('106 (power-up/double jump)'));
  assert.ok(doc.includes('107 (coin magnet/heart)'));
  assert.ok(/Ab bhi \*\*DEFERRED\*\*/.test(doc));
  assert.ok(/gate compliance hai, bhool nahi/.test(doc));
});

test('nothing uploaded, sent, or sold in this period', () => {
  const doc = read();
  assert.ok(/[Uu]pload pack ab bhi DRAFT hai/.test(doc));
  assert.ok(/koi naya outreach nahi bheja gaya/.test(doc));
  assert.ok(/koi payment path nahi khula/.test(doc));
  assert.ok(/cron nahi lagega/.test(doc));
  // No fake users or income claims anywhere.
  assert.ok(!/users [1-9]/i.test(doc));
  assert.ok(!/revenue ₹[1-9]/i.test(doc));
});

test('gate status is honestly 0/10 on every criterion', () => {
  const doc = read();
  assert.ok(/## Gate status/.test(doc));
  assert.ok(/NOT STARTED/.test(doc));
  assert.equal((doc.match(/\*\*0 \/ 10\*\*/g) || []).length, 5);
  assert.ok(/pilot replies abhi awaited/i.test(doc));
  assert.ok(/Reddit route band/.test(doc));
});

test('UNTESTED list: phone, screen reader, speaker, scan, print, download', () => {
  const doc = read();
  assert.ok(/## Honest limits/.test(doc));
  assert.ok(/\*\*Real phone abhi bhi UNTESTED hai\.\*\*/.test(doc));
  assert.ok(/\*\*Asal screen reader UNTESTED hai\.\*\*/.test(doc));
  assert.ok(/\*\*Asal speaker UNTESTED hai\.\*\*/.test(doc));
  assert.ok(/\*\*Asal QR scan UNTESTED hai\.\*\*/.test(doc));
  assert.ok(/\*\*Asal print UNTESTED hai\.\*\*/.test(doc));
  assert.ok(/\*\*Asal download\/file-picker UNTESTED hai\.\*\*/.test(doc));
  for (const pattern of [
    /airplane-mode PWA reload/,
    /IndexedDB/,
    /320px/,
    /pinch\/pan asal\s+ungliyon se/,
    /sticky play layout/,
    /native share/,
    /do-tab\s+warning/,
    /asal clipboard bhi UNTESTED/i,
    /asal heap/,
  ]) {
    assert.ok(pattern.test(doc), `missing UNTESTED item matching ${pattern}`);
  }
});

test('Captain650 compliance from evidence; sign-off pending, not invented', () => {
  const doc = read();
  assert.ok(/## Captain650 gate compliance/.test(doc));
  assert.ok(/Pilot-serving-only scope gate/.test(doc));
  assert.ok(/Pricing unchanged/.test(doc));
  assert.ok(/alag sign-off record nahi hai/.test(doc));
  assert.ok(/sign-off pending\/awaited\s+hai/.test(doc));
  assert.ok(/koi sign-off invent nahi kiya gaya/.test(doc));
  // 100,000 is a ledger of tasks, not agents at once.
  assert.ok(/ek\s+saath chalte 100,000 agents nahi/.test(doc));
});

test('next steps serve the pilot only', () => {
  const doc = read();
  assert.ok(/## Agla kadam — pilot proof/.test(doc));
  assert.ok(/\*\*Pilot replies ka intezaar\*\*/.test(doc));
  assert.ok(/real-phone check pehle session ke andar/.test(doc));
  assert.ok(/asal print/.test(doc));
  assert.ok(/Kunal pass gate ke baad/.test(doc));
  assert.ok(/gate ke baad ya\s+alag two-key faisle se/.test(doc));
  assert.ok(doc.includes('257/100,000 PASS (Waves 1–39, 3 DEFERRED not counted)'));
});
