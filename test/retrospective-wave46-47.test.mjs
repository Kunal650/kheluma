// Wave 46-47 retrospective (docs/RETROSPECTIVE-WAVE46-47.md).
// Run: node --test test/retrospective-wave46-47.test.mjs
//
// Docs only. These checks pin the per-wave summary, the honest
// 0/10 gate, deferred 104/106/107, the UNTESTED list (real phone,
// screen reader, speaker, QR scan, print, download/file-picker,
// clipboard), the real fixes (Wave 46: signboard stored 280 cap,
// share-link khule app mein nahi khulta tha, print script escape
// 7 chhed, NaN seema dt=Infinity hang jhootha PASS; Wave 47:
// share landing 3 bug kata link kabhi nahi khulta, sim dt seema
// 1 tick der hash pin barkarar, print CDATA element stack,
// signboard warning user tak nahi pahunchti thi, docs sweep stale
// header, shell total 864.2 KiB headroom 55.8 cap unchanged,
// export pin 103 -> 104 -> 106 KiB consciously), and
// pilot-serving next steps; they reject invented Captain650
// sign-off (pending/awaited is the truth) and fake
// users/income/upload/outreach/sale claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/RETROSPECTIVE-WAVE46-47.md', import.meta.url);
const read = () => readFileSync(docUrl, 'utf8');

test('retrospective exists with descriptor, honest board, verified numbers', () => {
  assert.ok(existsSync(docUrl), 'docs/RETROSPECTIVE-WAVE46-47.md missing');
  const doc = read();
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
  assert.ok(doc.includes('Cost ₹0'));
  assert.ok(doc.includes('297/100,000'));
  assert.ok(doc.includes('287 → 297'));
  assert.ok(doc.includes('Tasks 291–300'));
  // Ledger rows: 300 rows, 297 PASS, 3 DEFERRED.
  assert.ok(doc.includes('300'));
  // Merge records: shuruaat 2537, Wave 46 ant 2597, Wave 47 ant 2642.
  assert.ok(doc.includes('2537'));
  assert.ok(doc.includes('2597'));
  assert.ok(doc.includes('2642'));
  // Commits: Wave 46 74e0acf, Wave 47 709b108.
  assert.ok(doc.includes('74e0acf'));
  assert.ok(doc.includes('709b108'));
  // Maker, never play-and-earn; pricing unchanged, nothing for sale.
  assert.ok(/play-and-earn/.test(doc));
  assert.ok(/kuch bhi sale par nahi/.test(doc));
  assert.ok(doc.includes('₹199–499'));
  assert.ok(doc.includes('₹999'));
  assert.ok(/subscription nahi/.test(doc));
});

test('per-wave summary covers Waves 46-47 with 5 PASS each', () => {
  const doc = read();
  for (const row of [
    /\| 46 \|.*\| 291–295 \| 5 \|/,
    /\| 47 \|.*\| 296–300 \| 5 \|/,
  ]) {
    assert.ok(row.test(doc), `missing wave row matching ${row}`);
  }
  for (const name of [
    'signboard-stored-wave46.test.mjs',
    'SIGNBOARD-STORED-WAVE46.md',
    'play-mode-load-wave46.test.mjs',
    'PLAY-MODE-LOAD-WAVE46.md',
    'print-script-escape-wave46.test.mjs',
    'PRINT-SCRIPT-ESCAPE-WAVE46.md',
    'nan-seema-wave46.test.mjs',
    'NAN-SEEMA-WAVE46.md',
    'RETROSPECTIVE-WAVE44-45.md',
    'share-landing-wave47.test.mjs',
    'SHARE-LANDING-WAVE47.md',
    'sim-dt-seema-wave47.test.mjs',
    'SIM-DT-SEEMA-WAVE47.md',
    'print-cdata-wave47.test.mjs',
    'PRINT-CDATA-WAVE47.md',
    'signboard-warning-wave47.test.mjs',
    'SIGNBOARD-WARNING-WAVE47.md',
    'DOCS-STALE-SWEEP-WAVE47.md',
  ]) {
    assert.ok(doc.includes(name), `missing deliverable ${name}`);
  }
  assert.ok(doc.includes('287 → 292'));
  assert.ok(doc.includes('292 → 297'));
});

test('Wave 46 signboard stored 280 cap, share-link khule app mein nahi', () => {
  const doc = read();
  assert.ok(/## Bug kahani/.test(doc));
  assert.ok(/stored text 280 cap\s+par rukta hi nahi tha, fix hua/.test(doc));
  assert.ok(/lone surrogate stored ho jaata tha/.test(doc));
  assert.ok(/`STRING_CLEANED` warning/.test(doc));
  assert.ok(/share-link khule app\s+mein khulta hi nahi tha/.test(doc));
  assert.ok(/URL kuch aur bolta\s+tha, screen kuch aur/.test(doc));
  assert.ok(/undo\/redo play ke andar chupke se editor badalta/.test(doc));
  assert.ok(/Real phone UNTESTED hai/.test(doc));
});

test('Wave 46 print script escape 7 chhed, NaN seema hang jhootha PASS', () => {
  const doc = read();
  assert.ok(/7 chhed synthetic\s+saabit hue aur band hue/.test(doc));
  assert.ok(/shadowroot\/nested document/.test(doc));
  assert.ok(/[Aa]sal page leak koi nahi\s+ mila/.test(doc));
  assert.ok(/fix invent nahi kiya\s+gaya/.test(doc));
  assert.ok(/asal print UNTESTED/.test(doc));
  // NaN seema: dt=Infinity hang, wTiles hang, verify jhootha PASS.
  assert.ok(/`dt=Infinity` par infinite loop\s+\(hang\)/.test(doc));
  assert.ok(/`wTiles=1e9`/.test(doc));
  assert.ok(/overall PASS \(jhootha\)/.test(doc));
  assert.ok(/kharab seema default\/cap par\s+girti hai/.test(doc));
});

test('Wave 47 share landing 3 bug, kata link kabhi nahi khulta', () => {
  const doc = read();
  assert.ok(/3 asal bug mile aur fix\s+hue/.test(doc));
  assert.ok(/[Bb]oot par kharab link ka message aakhri draw mita/.test(doc));
  assert.ok(/copy-paste mein bigda sahi link/.test(doc));
  assert.ok(/CRC jaanch barkarar hai aur\s+kata link kabhi nahi khulta/.test(doc));
  assert.ok(/[Ss]ave-fail par unsaved kaam/.test(doc));
  assert.ok(/Real phone aur real\s+screen reader UNTESTED hai/.test(doc));
});

test('Wave 47 sim dt seema, print CDATA stack, signboard warning, size sach', () => {
  const doc = read();
  // Sim dt: kharab coord hang, timer 1 tick der, hash pin barkarar.
  assert.ok(/kharab coord hang karta\s+tha, timer 1 tick der se marta tha/.test(doc));
  assert.ok(/normal hash pin barkarar hai/.test(doc));
  // Print CDATA: namespace poore element stack se.
  assert.ok(/namespace ab poore\s+element stack se tay hota hai/.test(doc));
  assert.ok(/integration point par CDATA bogus comment hai/.test(doc));
  // Signboard warning: user tak nahi pahunchti thi, sankhya invent nahi.
  assert.ok(/warning user tak\s+pahunchti hi nahi thi/.test(doc));
  assert.ok(/kitna kata ye sankhya invent nahi hoti/.test(doc));
  // Docs sweep stale header; shell cap unchanged, export pin consciously.
  assert.ok(/stale 287\/2488 number/.test(doc));
  assert.ok(/864\.2 KiB/.test(doc));
  assert.ok(/55\.8 KiB/.test(doc));
  assert.ok(/cap 920 KiB dono waves\s+mein unchanged raha/.test(doc));
  assert.ok(/103 → 104 → 106 KiB/.test(doc));
  assert.ok(/[Ee]xport pin consciously badha, chupke se nahi/.test(doc));
  assert.ok(/105\.6 KiB/.test(doc));
});

test('deferred 104/106/107 stay deferred, 0 new deferred', () => {
  const doc = read();
  assert.ok(/Naye DEFERRED: 0/.test(doc));
  assert.ok(doc.includes('104 (multi-level)'));
  assert.ok(doc.includes('106 (power-up/double jump)'));
  assert.ok(doc.includes('107 (coin magnet/heart)'));
  assert.ok(/Ab bhi \*\*DEFERRED\*\*/.test(doc));
  assert.ok(/pilot proof se pehle nahi/.test(doc));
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
  assert.ok(doc.includes('297/100,000 PASS (Waves 1–47, 3 DEFERRED not counted)'));
});
