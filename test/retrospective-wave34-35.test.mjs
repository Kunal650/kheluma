// Task 245: Wave 34-35 retrospective
// (docs/RETROSPECTIVE-WAVE34-35.md).
// Run: node --test test/retrospective-wave34-35.test.mjs
//
// Docs only. These checks pin the per-wave summary, the honest
// 0/10 gate, deferred 104/106/107, the UNTESTED list (real phone,
// screen reader, speaker, QR scan, print, download/file-picker),
// the real fixes (Wave 34: 3 rules import bugs, editor HUD
// aria-live ~60 writes/s, checklist B&W print sim, entities cap
// playtest door index simHash identical; Wave 35: 3 door index
// bugs, 7 HUD live text bugs, print contrast guard 13 pages,
// rules warning jhootha daava hata, docs sweep 3→6 templates,
// shell headroom 53.3 KiB khula flag), and pilot-serving next
// steps; they reject invented Captain650 sign-off (pending/
// awaited is the truth) and fake users/income/upload/outreach/
// sale claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/RETROSPECTIVE-WAVE34-35.md', import.meta.url);
const read = () => readFileSync(docUrl, 'utf8');

test('retrospective exists with descriptor, honest board, verified numbers', () => {
  assert.ok(existsSync(docUrl), 'docs/RETROSPECTIVE-WAVE34-35.md missing');
  const doc = read();
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
  assert.ok(doc.includes('Cost ₹0'));
  assert.ok(doc.includes('237/100,000'));
  assert.ok(doc.includes('227 → 237'));
  assert.ok(doc.includes('Tasks 231–240'));
  // Ledger rows: 240 rows, 237 PASS, 3 DEFERRED.
  assert.ok(doc.includes('240'));
  // Merge records: shuruaat 1795, Wave 34 ant 1862, Wave 35 ant 1972.
  assert.ok(doc.includes('1795'));
  assert.ok(doc.includes('1862'));
  assert.ok(doc.includes('1972'));
  assert.ok(doc.includes('ee1da12'));
  assert.ok(doc.includes('1556ea5'));
  // Maker, never play-and-earn; pricing unchanged, nothing for sale.
  assert.ok(/play-and-earn/.test(doc));
  assert.ok(/kuch bhi sale par nahi/.test(doc));
  assert.ok(doc.includes('₹199–499'));
  assert.ok(doc.includes('₹999'));
  assert.ok(/subscription nahi/.test(doc));
});

test('per-wave summary covers Waves 34-35 with 5 PASS each', () => {
  const doc = read();
  for (const row of [
    /\| 34 \|.*\| 231–235 \| 5 \|/,
    /\| 35 \|.*\| 236–240 \| 5 \|/,
  ]) {
    assert.ok(row.test(doc), `missing wave row matching ${row}`);
  }
  for (const name of [
    'rules-import-edges.test.mjs',
    'RULES-IMPORT-EDGES.md',
    'hud-aria-live-editor.test.mjs',
    'HUD-ARIA-LIVE-EDITOR.md',
    'checklist-bw-print-sim.test.mjs',
    'CHECKLIST-BW-PRINT-SIM-HINDI.md',
    'entities-cap-playtest.test.mjs',
    'ENTITIES-CAP-PLAYTEST.md',
    'RETROSPECTIVE-WAVE32-33.md',
    'door-index-more.test.mjs',
    'DOOR-INDEX-WAVE35.md',
    'hud-live-text-more.test.mjs',
    'HUD-LIVE-TEXT-WAVE35.md',
    'print-contrast-guard.test.mjs',
    'PRINT-CONTRAST-GUARD-WAVE35.md',
    'rules-warning-copy.test.mjs',
    'RULES-WARNING-COPY-WAVE35.md',
    'docs-stale-sweep-wave35.test.mjs',
    'DOCS-STALE-SWEEP-WAVE35.md',
  ]) {
    assert.ok(doc.includes(name), `missing deliverable ${name}`);
  }
  assert.ok(doc.includes('227 → 232'));
  assert.ok(doc.includes('232 → 237'));
});

test('Wave 34 rules import 3 bugs, rule-loss warning cap ke baad bhi', () => {
  const doc = read();
  assert.ok(/## Bug kahani/.test(doc));
  assert.ok(/3 asal bug mile\s+aur fix hue/.test(doc));
  assert.ok(/chup-chaap chhoot jaate the/.test(doc));
  assert.ok(/warnings-cap ki baadh mein rule-loss warning/.test(doc));
  assert.ok(/pehla rule-loss warning cap ke baad bhi bachta hai/.test(doc));
  assert.ok(/Real phone UNTESTED hai/.test(doc));
});

test('Wave 34 editor HUD aria-live aur print sim, asal print UNTESTED', () => {
  const doc = read();
  // Editor HUD har frame likhta tha, ab sirf badlaav par.
  assert.ok(/~60 writes\/s/.test(doc));
  assert.ok(/ek hi setLiveText raasta/.test(doc));
  assert.ok(/sirf badlaav par write/.test(doc));
  assert.ok(/Asal screen reader UNTESTED hai/.test(doc));
  // Print sim taiyaar, asal print nahi hua.
  assert.ok(/border contrast\s+≥4\.5:1/.test(doc));
  assert.ok(/tick-box 16pt/.test(doc));
  assert.ok(/asal print ab bhi UNTESTED hai, kagaz par kuch chhapa nahi/.test(doc));
  // Entities cap playtest: gati badhi, vyavhaar identical.
  assert.ok(/999 enemy \+ 999 door/.test(doc));
  assert.ok(/simHash identical/.test(doc));
});

test('Wave 35 door index 3 bugs aur HUD live text 7 bugs, teesri parat', () => {
  const doc = read();
  assert.ok(/stacked 999 darwaze cell scan ~550ms\/tick/.test(doc));
  assert.ok(/~1\.3–2\.7ms\/tick/.test(doc));
  assert.ok(/closeDoor doorway pending-hold ko bypass/.test(doc));
  assert.ok(/Mid-sim door add\/remove index ko dikhta hi/.test(doc));
  assert.ok(/7 asal bug mile aur\s+fix hue/.test(doc));
  assert.ok(/space-only jeet\/haar text chup/.test(doc));
  assert.ok(/teesri parat hai live-text jaanch/.test(doc));
});

test('Wave 35 print guard, warning copy jhooth hata, headroom khula flag', () => {
  const doc = read();
  assert.ok(/sab 13 pages/.test(doc));
  assert.ok(/safed-on-rang/.test(doc));
  assert.ok(/jhootha daava\s+hata/.test(doc));
  assert.ok(/"baaki game theek hai"/.test(doc));
  assert.ok(/sankhya invent nahi ki jaati/.test(doc));
  // Docs sweep: CREATOR-GUIDE 3→6 templates, size disk-naap.
  assert.ok(/3 templates ka\s+daava jabki 6 hain/.test(doc));
  assert.ok(/size daave disk-naap/.test(doc));
  // Headroom atka hai — khula flag, cap nahi badhaya.
  assert.ok(/headroom 53\.3 KiB/.test(doc));
  assert.ok(/869\.2 KiB/.test(doc));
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
  assert.ok(doc.includes('237/100,000 PASS (Waves 1–35, 3 DEFERRED not counted)'));
});
