// Task 235: Wave 32-33 retrospective
// (docs/RETROSPECTIVE-WAVE32-33.md).
// Run: node --test test/retrospective-wave32-33.test.mjs
//
// Docs only. These checks pin the per-wave summary, the honest
// 0/10 gate, deferred 104/106/107, the UNTESTED list (real phone,
// screen reader, speaker, QR scan, print, download/file-picker),
// the real fixes (Wave 32: 3 pinch kinare bugs, export haar copy
// jhooth, memory leak caps MAX_ENTITIES=2000/MAX_RULES=100;
// Wave 33: jhootha "रखा" screen-reader fix, aria-live 601 se 2,
// galat "चाबी लो" fix, 3 rules cap bugs, docs sweep, shell
// headroom 53.3 KiB khula flag), and pilot-serving next steps;
// they reject invented Captain650 sign-off (pending/awaited is
// the truth), invented mid-wave merge numbers, and fake
// users/income/upload/outreach/sale claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/RETROSPECTIVE-WAVE32-33.md', import.meta.url);
const read = () => readFileSync(docUrl, 'utf8');

test('retrospective exists with descriptor, honest board, verified numbers', () => {
  assert.ok(existsSync(docUrl), 'docs/RETROSPECTIVE-WAVE32-33.md missing');
  const doc = read();
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
  assert.ok(doc.includes('Cost ₹0'));
  assert.ok(doc.includes('227/100,000'));
  assert.ok(doc.includes('217 → 227'));
  assert.ok(doc.includes('Tasks 221–230'));
  // Ledger rows: 230 rows, 227 PASS, 3 DEFERRED.
  assert.ok(doc.includes('230'));
  // Merge records: shuruaat 1680, ant 1795; beech ka Wave 32
  // merge number uplabdh nahi — invent nahi kiya gaya.
  assert.ok(doc.includes('1680'));
  assert.ok(doc.includes('1795'));
  assert.ok(/koi beech ka number invent nahi kiya gaya/.test(doc));
  // Maker, never play-and-earn; pricing unchanged, nothing for sale.
  assert.ok(/play-and-earn/.test(doc));
  assert.ok(/kuch bhi sale par nahi/.test(doc));
  assert.ok(doc.includes('₹199–499'));
  assert.ok(doc.includes('₹999'));
  assert.ok(/subscription nahi/.test(doc));
});

test('per-wave summary covers Waves 32-33 with 5 PASS each', () => {
  const doc = read();
  for (const row of [
    /\| 32 \|.*\| 221–225 \| 5 \|/,
    /\| 33 \|.*\| 226–230 \| 5 \|/,
  ]) {
    assert.ok(row.test(doc), `missing wave row matching ${row}`);
  }
  for (const name of [
    'pinch-pan-edge.test.mjs',
    'PINCH-PAN-EDGE-WAVE32.md',
    'export-win-lose-copy.test.mjs',
    'pilot-phone-checklist.html',
    'editor-memory-leak.test.mjs',
    'EDITOR-MEMORY-LEAK-AUDIT.md',
    'RETROSPECTIVE-WAVE30-31.md',
    'entities-cap-copy.test.mjs',
    'ENTITIES-CAP-COPY-WAVE33.md',
    'export-door-more.test.mjs',
    'EXPORT-DOOR-WAVE33.md',
    'PILOT-CHECKLIST-PRINT-TEST-HINDI.md',
    'editor-rules-cap.test.mjs',
    'EDITOR-RULES-CAP-WAVE33.md',
  ]) {
    assert.ok(doc.includes(name), `missing deliverable ${name}`);
  }
  assert.ok(doc.includes('217 → 222'));
  assert.ok(doc.includes('222 → 227'));
});

test('Wave 32 pinch kinare 3 bugs, teesri parat, real phone UNTESTED', () => {
  const doc = read();
  assert.ok(/## Bug kahani/.test(doc));
  assert.ok(/3 asal bug mile aur fix\s+hue/.test(doc));
  assert.ok(/ratio 0 snap-back/.test(doc));
  assert.ok(/canvas-internal px/.test(doc));
  assert.ok(/[Pp]an toggle beech-drag/.test(doc));
  assert.ok(/teesri parat/.test(doc));
  assert.ok(/Real phone par asal ungliyon se ab bhi UNTESTED/.test(doc));
});

test('Wave 32 export haar copy jhooth band, memory leak caps lage', () => {
  const doc = read();
  // Haar copy editor ki thi, export mein Edit button nahi.
  assert.ok(/haar copy editor ki thi/.test(doc));
  assert.ok(/export mein Edit button hai hi nahi/.test(doc));
  assert.ok(/koi prize\/cash daava nahi/.test(doc));
  // Caps gayab the, ab lage; bounded prove, heap UNTESTED.
  assert.ok(doc.includes('MAX_ENTITIES=2000'));
  assert.ok(doc.includes('MAX_RULES=100'));
  assert.ok(/undo\/listener\/timer\/RAF\/object-URL bounded/.test(doc));
  assert.ok(/real phone heap ab bhi UNTESTED/.test(doc));
  // Phone checklist print page taiyaar, asal print nahi hua.
  assert.ok(/ek-page A4 Hindi/.test(doc));
  assert.ok(/asal print\/phone UNTESTED/.test(doc));
});

test('Wave 33 jhootha rakha aur galat chaabi salah band', () => {
  const doc = read();
  assert.ok(/jhootha\s+"रखा"/.test(doc));
  assert.ok(/cap wajah\s+aakhri status/.test(doc));
  assert.ok(/1999\/2000\/2001/.test(doc));
  assert.ok(/601 writes se ghata kar 2/.test(doc));
  assert.ok(/galat "चाबी लो" salah/.test(doc));
  assert.ok(/asal raaste ka sandesh teeno bhasha/.test(doc));
});

test('Wave 33 rules cap 3 bugs, docs sweep, headroom khula flag', () => {
  const doc = read();
  assert.ok(/duplicate rule id se game\s+invalid/.test(doc));
  assert.ok(/nextRuleId/.test(doc));
  assert.ok(/kharab\/duplicate pehle chhoote/.test(doc));
  assert.ok(/tri-bhasha notice/.test(doc));
  // Docs sweep: ~14 stale, guard sakht, historical nahi chhue.
  assert.ok(/~14 stale current daave 10\s+files/.test(doc));
  assert.ok(/nonzero\s+users\/revenue daava mana/.test(doc));
  assert.ok(/size pins disk-naap se\s+bandhe/.test(doc));
  // Headroom ghata hai — khula flag, cap nahi badhaya.
  assert.ok(/headroom 53\.3 KiB/.test(doc));
  assert.ok(/61\.2 → 53\.3 KiB/.test(doc));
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
  assert.ok(doc.includes('227/100,000 PASS (Waves 1–33, 3 DEFERRED not counted)'));
});
