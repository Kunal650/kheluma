// Task 255: Wave 36-37 retrospective
// (docs/RETROSPECTIVE-WAVE36-37.md).
// Run: node --test test/retrospective-wave36-37.test.mjs
//
// Docs only. These checks pin the per-wave summary, the honest
// 0/10 gate, deferred 104/106/107, the UNTESTED list (real phone,
// screen reader, speaker, QR scan, print, download/file-picker),
// the real fixes (Wave 36: khula card bhasha re-render, 3 door
// stacked bugs, print guard auto-discovery mutation proof,
// warning count invent band; Wave 37: 2 card bhasha kinare bugs,
// door ghost openDoor fix, print guard CSS parser/cascade chhed,
// warning Hindi copy bug nahi mila, docs sweep 8 fix, shell total
// 864.6 KiB khula flag), and pilot-serving next steps; they reject
// invented Captain650 sign-off (pending/awaited is the truth) and
// fake users/income/upload/outreach/sale claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/RETROSPECTIVE-WAVE36-37.md', import.meta.url);
const read = () => readFileSync(docUrl, 'utf8');

test('retrospective exists with descriptor, honest board, verified numbers', () => {
  assert.ok(existsSync(docUrl), 'docs/RETROSPECTIVE-WAVE36-37.md missing');
  const doc = read();
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
  assert.ok(doc.includes('Cost ₹0'));
  assert.ok(doc.includes('247/100,000'));
  assert.ok(doc.includes('237 → 247'));
  assert.ok(doc.includes('Tasks 241–250'));
  // Ledger rows: 250 rows, 247 PASS, 3 DEFERRED.
  assert.ok(doc.includes('250'));
  // Merge records: shuruaat 1972, Wave 36 ant 2031, Wave 37 ant 2092.
  assert.ok(doc.includes('1972'));
  assert.ok(doc.includes('2031'));
  assert.ok(doc.includes('2092'));
  assert.ok(doc.includes('90696d4'));
  assert.ok(doc.includes('ed79aab'));
  // Maker, never play-and-earn; pricing unchanged, nothing for sale.
  assert.ok(/play-and-earn/.test(doc));
  assert.ok(/kuch bhi sale par nahi/.test(doc));
  assert.ok(doc.includes('₹199–499'));
  assert.ok(doc.includes('₹999'));
  assert.ok(/subscription nahi/.test(doc));
});

test('per-wave summary covers Waves 36-37 with 5 PASS each', () => {
  const doc = read();
  for (const row of [
    /\| 36 \|.*\| 241–245 \| 5 \|/,
    /\| 37 \|.*\| 246–250 \| 5 \|/,
  ]) {
    assert.ok(row.test(doc), `missing wave row matching ${row}`);
  }
  for (const name of [
    'open-card-language.test.mjs',
    'OPEN-CARD-LANGUAGE-WAVE36.md',
    'door-stacked-more.test.mjs',
    'DOOR-STACKED-WAVE36.md',
    'print-contrast-guard.test.mjs',
    'PRINT-GUARD-NEW-PAGE-WAVE36.md',
    'rules-warning-count.test.mjs',
    'RULES-WARNING-COUNT-WAVE36.md',
    'RETROSPECTIVE-WAVE34-35.md',
    'open-card-language-more.test.mjs',
    'OPEN-CARD-LANGUAGE-WAVE37.md',
    'door-ghost-more.test.mjs',
    'DOOR-GHOST-WAVE37.md',
    'PRINT-GUARD-CSS-WAVE37.md',
    'rules-warning-hindi.test.mjs',
    'RULES-WARNING-HINDI-WAVE37.md',
    'docs-stale-sweep-wave37.test.mjs',
    'DOCS-STALE-SWEEP-WAVE37.md',
  ]) {
    assert.ok(doc.includes(name), `missing deliverable ${name}`);
  }
  assert.ok(doc.includes('237 → 242'));
  assert.ok(doc.includes('242 → 247'));
});

test('Wave 36 khula card bhasha re-render, content/state/focus bacha', () => {
  const doc = read();
  assert.ok(/## Bug kahani/.test(doc));
  assert.ok(/card purani bhasha\s+mein atka rehta tha/.test(doc));
  assert.ok(/11 tests\s+mein 9 fail/.test(doc));
  assert.ok(/content\/state\/focus bacha kar/.test(doc));
  assert.ok(/shunya write/.test(doc));
  assert.ok(/Real phone aur real screen reader UNTESTED hai/.test(doc));
});

test('Wave 36 door stacked 3 bugs aur print auto-discovery mutation proof', () => {
  const doc = read();
  assert.ok(/3 asal bug mile\s+aur fix hue/.test(doc));
  assert.ok(/ghost darwaza purani jagah block karta/.test(doc));
  assert.ok(/closeDoor pehle se band darwaza khol deta tha/.test(doc));
  assert.ok(/khula resurrect ho\s+jaata tha/.test(doc));
  assert.ok(/hash pins barkarar/i.test(doc));
  // Print guard: nayi page khud pakadta hai, asal print nahi hua.
  assert.ok(/subfolder wali page guard ko dikhti hi nahi thi/.test(doc));
  assert.ok(/bahari CSS fail-closed/.test(doc));
  assert.ok(/Mutation proof/.test(doc));
  assert.ok(/asal print UNTESTED hai/.test(doc));
  // Warning count: sankhya invent band.
  assert.ok(/240 seeded cases/.test(doc));
  assert.ok(/sankhya tabhi boli\s+jaati hai jab saare counted warning ek hi count par sahmat/.test(doc));
  assert.ok(/number invent nahi hota/.test(doc));
});

test('Wave 37 card kinare 2 bugs aur door ghost openDoor fix', () => {
  const doc = read();
  assert.ok(/2 asal bug mile\s+aur fix hue/.test(doc));
  assert.ok(/English sandesh\s+deta tha Hindi button aur `lang="hi"`/.test(doc));
  assert.ok(/update banner ke button\s+bhasha badalne par dobara bante the, focus/i.test(doc));
  assert.ok(/1 asal bug mila aur fix\s+hua/.test(doc));
  assert.ok(/ghost kabhi saaf nahi hota tha/.test(doc));
  assert.ok(/har tick ghost prune hota hai/.test(doc));
  assert.ok(/bina chaabi\s+khula resurrect/.test(doc));
});

test('Wave 37 print CSS chhed, Hindi copy bug nahi, size khula flag', () => {
  const doc = read();
  assert.ok(/purana guard\s+dhokha khata tha/.test(doc));
  assert.ok(/Media query leak/.test(doc));
  assert.ok(/asal CSS parser\/cascade/.test(doc));
  assert.ok(/checked checkbox/.test(doc));
  assert.ok(/color-scheme: light/.test(doc));
  // Warning Hindi: bug nahi mila, copy nahi badli.
  assert.ok(/copy bug nahi\s+mila/.test(doc));
  assert.ok(/copy nahi badli gayi/.test(doc));
  // Docs sweep 8 fix, guard sakht; shell total badha — khula flag.
  assert.ok(/8 fix hue/.test(doc));
  assert.ok(/comma-form\s+test-count, bare-ledger form/.test(doc));
  assert.ok(/864\.6 KiB/.test(doc));
  assert.ok(/861\.5 KiB/.test(doc));
  assert.ok(/khula flag hai, band nahi/.test(doc));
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
  assert.ok(doc.includes('247/100,000 PASS (Waves 1–37, 3 DEFERRED not counted)'));
});
