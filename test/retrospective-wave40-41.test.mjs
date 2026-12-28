// Wave 40-41 retrospective (docs/RETROSPECTIVE-WAVE40-41.md).
// Run: node --test test/retrospective-wave40-41.test.mjs
//
// Docs only. These checks pin the per-wave summary, the honest
// 0/10 gate, deferred 104/106/107, the UNTESTED list (real phone,
// screen reader, speaker, QR scan, print, download/file-picker),
// the real fixes (Wave 40: 65..128-char entity id rule target,
// lang guard 7 chhed + 2 bug, print escaped value/selector,
// count form 7 jagah; Wave 41: dangling when-ref "koi bhi",
// lang aria 4 tarah ke bug, print escape 8 chhed, count form CLI
// 3 jagah, docs sweep 9 fix, shell total 870.6 KiB khula flag),
// and pilot-serving next steps; they reject invented Captain650
// sign-off (pending/awaited is the truth) and fake
// users/income/upload/outreach/sale claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/RETROSPECTIVE-WAVE40-41.md', import.meta.url);
const read = () => readFileSync(docUrl, 'utf8');

test('retrospective exists with descriptor, honest board, verified numbers', () => {
  assert.ok(existsSync(docUrl), 'docs/RETROSPECTIVE-WAVE40-41.md missing');
  const doc = read();
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
  assert.ok(doc.includes('Cost ₹0'));
  assert.ok(doc.includes('267/100,000'));
  assert.ok(doc.includes('257 → 267'));
  assert.ok(doc.includes('Tasks 261–270'));
  // Ledger rows: 270 rows, 267 PASS, 3 DEFERRED.
  assert.ok(doc.includes('270'));
  // Merge records: shuruaat 2212, Wave 40 ant 2269, Wave 41 ant 2317.
  assert.ok(doc.includes('2212'));
  assert.ok(doc.includes('2269'));
  assert.ok(doc.includes('2317'));
  // Maker, never play-and-earn; pricing unchanged, nothing for sale.
  assert.ok(/play-and-earn/.test(doc));
  assert.ok(/kuch bhi sale par nahi/.test(doc));
  assert.ok(doc.includes('₹199–499'));
  assert.ok(doc.includes('₹999'));
  assert.ok(/subscription nahi/.test(doc));
});

test('per-wave summary covers Waves 40-41 with 5 PASS each', () => {
  const doc = read();
  for (const row of [
    /\| 40 \|.*\| 261–265 \| 5 \|/,
    /\| 41 \|.*\| 266–270 \| 5 \|/,
  ]) {
    assert.ok(row.test(doc), `missing wave row matching ${row}`);
  }
  for (const name of [
    'entity-id-huge-wave40.test.mjs',
    'ENTITY-ID-HUGE-WAVE40.md',
    'lang-guard-new-page-wave40.test.mjs',
    'LANG-GUARD-NEW-PAGE-WAVE40.md',
    'print-escaped-wave40.test.mjs',
    'PRINT-ESCAPED-WAVE40.md',
    'count-form-wave40.test.mjs',
    'COUNT-FORM-WAVE40.md',
    'RETROSPECTIVE-WAVE38-39.md',
    'rule-entity-ref-wave41.test.mjs',
    'RULE-ENTITY-REF-WAVE41.md',
    'lang-aria-wave41.test.mjs',
    'LANG-ARIA-WAVE41.md',
    'print-escape-wave41.test.mjs',
    'PRINT-ESCAPE-WAVE41.md',
    'count-form-cli-wave41.test.mjs',
    'COUNT-FORM-CLI-WAVE41.md',
    'DOCS-STALE-SWEEP-WAVE41.md',
  ]) {
    assert.ok(doc.includes(name), `missing deliverable ${name}`);
  }
  assert.ok(doc.includes('257 → 262'));
  assert.ok(doc.includes('262 → 267'));
});

test('Wave 40 entity id 65..128 rule target, chupke se drop', () => {
  const doc = read();
  assert.ok(/## Bug kahani/.test(doc));
  assert.ok(/1 asal bug mila aur fix\s+hua/.test(doc));
  assert.ok(/65\.\.128-char id khud mint karta/.test(doc));
  assert.ok(/64-char pattern par rukte the/.test(doc));
  assert.ok(/rule chupke se drop ho jaata tha/.test(doc));
  assert.ok(/hash pins\s+barkarar/.test(doc));
  assert.ok(/Real phone\s+UNTESTED hai/.test(doc));
});

test('Wave 40 lang guard 7 chhed, 2 bug; print escaped value', () => {
  const doc = read();
  assert.ok(/7 chhed mile aur band hue, 2 asal bug fix hue/.test(doc));
  assert.ok(/lang-guard-core\.mjs/.test(doc));
  assert.ok(/descriptor ka English span bhasha badalne par mit jaata tha/.test(doc));
  assert.ok(/Real phone aur real screen reader UNTESTED\s+hai/.test(doc));
  // Print escaped: poori-escaped value white, asal print nahi hua.
  assert.ok(/color:\\77\\68\\69\\74\\65/.test(doc));
  assert.ok(/asal page leak\s+koi nahi mila/.test(doc));
  assert.ok(/fix invent nahi kiya gaya/.test(doc));
  assert.ok(/asal print UNTESTED hai/.test(doc));
  // Count form: 7 jagah, ank Latin pin.
  assert.ok(/7 jagah asal copy\s+bug mile aur fix hue/.test(doc));
  assert.ok(/ank hamesha Latin pin hai/.test(doc));
});

test('Wave 41 dangling when-ref koi bhi, lang aria 4 tarah ke bug', () => {
  const doc = read();
  assert.ok(/dangling when-ref ka `UNKNOWN_TARGET`\s+error nigal jaata tha/.test(doc));
  assert.ok(/"koi bhi switch dabne par"/.test(doc));
  assert.ok(/dono side ke\s+errors laute hain/.test(doc));
  assert.ok(/4 tarah ke asal bug mile\s+aur fix hue/.test(doc));
  assert.ok(/13 aria-label\s+bhasha badalne par badalte hi nahi the/.test(doc));
});

test('Wave 41 print escape 8 chhed, count CLI 3 jagah, size khula flag', () => {
  const doc = read();
  assert.ok(/8 naye chhed synthetic\s+saabit hue aur band hue/.test(doc));
  assert.ok(/punctuation escape nakli shield/.test(doc));
  assert.ok(/UTF-16/.test(doc));
  // Count form CLI: blocks 1 asal poster par.
  assert.ok(/3 jagah asal copy bug\s+mile aur fix hue/.test(doc));
  assert.ok(/`blocks 1` bol raha tha/.test(doc));
  assert.ok(/2\+ roop byte-barkarar/.test(doc));
  // Docs sweep 9 fix, guard sakht; shell total badha — khula flag.
  assert.ok(/9 fix hue/.test(doc));
  assert.ok(/870\.6 KiB/.test(doc));
  assert.ok(/868\.7 KiB/.test(doc));
  assert.ok(/49\.4 KiB/.test(doc));
  assert.ok(/khula flag hai, band\s+nahi/.test(doc));
  assert.ok(/cap\s+nahi badhaya gaya/.test(doc));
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
  assert.ok(doc.includes('267/100,000 PASS (Waves 1–41, 3 DEFERRED not counted)'));
});
