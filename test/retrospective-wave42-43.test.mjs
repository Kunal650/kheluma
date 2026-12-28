// Wave 42-43 retrospective (docs/RETROSPECTIVE-WAVE42-43.md).
// Run: node --test test/retrospective-wave42-43.test.mjs
//
// Docs only. These checks pin the per-wave summary, the honest
// 0/10 gate, deferred 104/106/107, the UNTESTED list (real phone,
// screen reader, speaker, QR scan, print, download/file-picker),
// the real fixes (Wave 42: preview dangling ref gira, lang aria
// 6 tarah ke bug, print encoding 9 chhed, count form remix
// "errors:"; Wave 43: preview showText/cap jhooth, aria select
// stale 4 bug, print charset 8 chhed, count form "0..-1", docs
// sweep supersede note, shell total 868.6 KiB khula flag), and
// pilot-serving next steps; they reject invented Captain650
// sign-off (pending/awaited is the truth) and fake
// users/income/upload/outreach/sale claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/RETROSPECTIVE-WAVE42-43.md', import.meta.url);
const read = () => readFileSync(docUrl, 'utf8');

test('retrospective exists with descriptor, honest board, verified numbers', () => {
  assert.ok(existsSync(docUrl), 'docs/RETROSPECTIVE-WAVE42-43.md missing');
  const doc = read();
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
  assert.ok(doc.includes('Cost ₹0'));
  assert.ok(doc.includes('277/100,000'));
  assert.ok(doc.includes('267 → 277'));
  assert.ok(doc.includes('Tasks 271–280'));
  // Ledger rows: 280 rows, 277 PASS, 3 DEFERRED.
  assert.ok(doc.includes('280'));
  // Merge records: shuruaat 2317, Wave 42 ant 2383, Wave 43 ant 2437.
  assert.ok(doc.includes('2317'));
  assert.ok(doc.includes('2383'));
  assert.ok(doc.includes('2437'));
  // Maker, never play-and-earn; pricing unchanged, nothing for sale.
  assert.ok(/play-and-earn/.test(doc));
  assert.ok(/kuch bhi sale par nahi/.test(doc));
  assert.ok(doc.includes('₹199–499'));
  assert.ok(doc.includes('₹999'));
  assert.ok(/subscription nahi/.test(doc));
});

test('per-wave summary covers Waves 42-43 with 5 PASS each', () => {
  const doc = read();
  for (const row of [
    /\| 42 \|.*\| 271–275 \| 5 \|/,
    /\| 43 \|.*\| 276–280 \| 5 \|/,
  ]) {
    assert.ok(row.test(doc), `missing wave row matching ${row}`);
  }
  for (const name of [
    'rule-dangling-wave42.test.mjs',
    'RULE-DANGLING-WAVE42.md',
    'lang-aria-wave42.test.mjs',
    'LANG-ARIA-WAVE42.md',
    'print-encoding-wave42.test.mjs',
    'PRINT-ENCODING-WAVE42.md',
    'count-form-wave42.test.mjs',
    'COUNT-FORM-WAVE42.md',
    'RETROSPECTIVE-WAVE40-41.md',
    'rule-preview-wave43.test.mjs',
    'RULE-PREVIEW-WAVE43.md',
    'aria-select-wave43.test.mjs',
    'ARIA-SELECT-WAVE43.md',
    'print-charset-wave43.test.mjs',
    'PRINT-CHARSET-WAVE43.md',
    'count-form-wave43.test.mjs',
    'COUNT-FORM-WAVE43.md',
    'DOCS-STALE-SWEEP-WAVE43.md',
  ]) {
    assert.ok(doc.includes(name), `missing deliverable ${name}`);
  }
  assert.ok(doc.includes('267 → 272'));
  assert.ok(doc.includes('272 → 277'));
});

test('Wave 42 preview dangling ref gira, double error', () => {
  const doc = read();
  assert.ok(/## Bug kahani/.test(doc));
  assert.ok(/3 asal bug mile aur fix\s+hue/.test(doc));
  assert.ok(/Preview dangling ref chupke se gira deta tha/.test(doc));
  assert.ok(/purane game ke dangling choice dikhaata tha/.test(doc));
  assert.ok(/double error \(`BAD_PARAM` \+ `UNKNOWN_TARGET`\)/.test(doc));
  assert.ok(/hash pins barkarar/.test(doc));
  assert.ok(/Real phone UNTESTED hai/.test(doc));
});

test('Wave 42 lang aria 6 tarah ke bug; print encoding 9 chhed', () => {
  const doc = read();
  assert.ok(/6 tarah ke asal bug mile\s+aur fix hue/.test(doc));
  assert.ok(/Jab\/Toh/.test(doc));
  assert.ok(/Export pin 102→103 KiB conscious/.test(doc));
  assert.ok(/Real phone aur real screen reader UNTESTED\s+hai/.test(doc));
  // Print encoding: prescan dhokha, asal print nahi hua.
  assert.ok(/9 chhed synthetic saabit\s+hue aur band hue/.test(doc));
  assert.ok(/x-user-defined/.test(doc));
  assert.ok(/[Aa]sal page leak koi nahi mila/.test(doc));
  assert.ok(/fix invent nahi kiya gaya/.test(doc));
  assert.ok(/asal print UNTESTED hai/.test(doc));
  // Count form: remix errors:, ank Latin pin.
  assert.ok(/1 nayi error par bhi\s+"errors:" bolta tha/.test(doc));
  assert.ok(/ank hamesha Latin pin hai/.test(doc));
});

test('Wave 43 preview jhooth, aria select stale 4 bug', () => {
  const doc = read();
  assert.ok(/4 asal bug mile aur fix\s+hue/.test(doc));
  assert.ok(/showText ka sandesh preview mein badal jaata tha/.test(doc));
  assert.ok(/Cap par preview jhooth\s+bolta tha/.test(doc));
  assert.ok(/emoji beech se kaat deta tha/.test(doc));
  assert.ok(/4 asal stale bug mile aur\s+fix hue/.test(doc));
  assert.ok(/select pehla size jhooth bolta tha/.test(doc));
});

test('Wave 43 print charset 8 chhed, count 0..-1, size khula flag', () => {
  const doc = read();
  assert.ok(/8 chhed synthetic saabit\s+hue aur band hue/.test(doc));
  assert.ok(/bogus charset/.test(doc));
  assert.ok(/adhoora meta/.test(doc));
  // Count form: khaali rules jhoothi range.
  assert.ok(/jhoothi range "0\.\.-1"/.test(doc));
  assert.ok(/"there are no rules" bolta hai/.test(doc));
  assert.ok(/2\+ roop\s+byte-barkarar/.test(doc));
  // Docs sweep supersede note; shell pin toota — khula flag.
  assert.ok(/supersede ho chuke the/.test(doc));
  assert.ok(/868\.6 KiB/.test(doc));
  assert.ok(/869\.6 KiB/.test(doc));
  assert.ok(/51\.4 KiB/.test(doc));
  assert.ok(/khula\s+flag hai, band nahi/.test(doc));
  assert.ok(/cap nahi badhaya gaya/.test(doc));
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
  assert.ok(doc.includes('277/100,000 PASS (Waves 1–43, 3 DEFERRED not counted)'));
});
