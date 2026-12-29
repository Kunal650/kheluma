// Wave 54-55 retrospective (docs/RETROSPECTIVE-WAVE54-55.md).
// Run: node --test test/retrospective-wave54-55.test.mjs
//
// Docs only. These checks pin the per-wave summary, the honest
// 0/10 gate, deferred 104/106/107, the UNTESTED list (real phone,
// screen reader, speaker, QR scan, print, download/file-picker,
// clipboard), the real fixes (Wave 54: export shrink 2,632 B pin
// nahi badha, degraded cache css/createSfx/kata-source zehreela,
// share encoded markdown-escape/9-lipi/QP/keycap, input blur
// pagehide/modifier/lostpointercapture; Wave 55: export CSS prune
// 12,689 B, degraded sfx partial/crash/toota-module, share lipi
// 66 Nd ank-block, input shortcut right pointerup/IME Process/
// getter/focus-hold, docs sweep mutation proof 7/7, shell total
// 866.2 KiB headroom 53.8 cap nahi badhaya, export pin 106 KiB
// nahi badha largest 93,729), and pilot-serving next steps; they
// reject invented Captain650 sign-off (pending/awaited is the
// truth) and fake users/income/upload/outreach/sale claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/RETROSPECTIVE-WAVE54-55.md', import.meta.url);
const read = () => readFileSync(docUrl, 'utf8');

test('retrospective exists with descriptor, honest board, verified numbers', () => {
  assert.ok(existsSync(docUrl), 'docs/RETROSPECTIVE-WAVE54-55.md missing');
  const doc = read();
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
  assert.ok(doc.includes('Cost ₹0'));
  assert.ok(doc.includes('337/100,000'));
  assert.ok(doc.includes('327 → 337'));
  assert.ok(doc.includes('Tasks 331–340'));
  // Ledger rows: 340 rows, 337 PASS, 3 DEFERRED.
  assert.ok(doc.includes('340'));
  // Merge records: shuruaat 2934, Wave 54 ant 2984, Wave 55 ant 3026.
  assert.ok(doc.includes('2934'));
  assert.ok(doc.includes('2984'));
  assert.ok(doc.includes('3026'));
  // Maker, never play-and-earn; pricing unchanged, nothing for sale.
  assert.ok(/play-and-earn/.test(doc));
  assert.ok(/kuch bhi sale par nahi/.test(doc));
  assert.ok(doc.includes('₹199–499'));
  assert.ok(doc.includes('₹999'));
  assert.ok(/subscription nahi/.test(doc));
});

test('per-wave summary covers Waves 54-55 with 5 PASS each', () => {
  const doc = read();
  for (const row of [
    /\| 54 \|.*\| 331–335 \| 5 \|/,
    /\| 55 \|.*\| 336–340 \| 5 \|/,
  ]) {
    assert.ok(row.test(doc), `missing wave row matching ${row}`);
  }
  for (const name of [
    'export-shrink-wave54.test.mjs',
    'EXPORT-SHRINK-WAVE54.md',
    'export-degraded-cache-wave54.test.mjs',
    'EXPORT-DEGRADED-CACHE-WAVE54.md',
    'share-encoded-wave54.test.mjs',
    'SHARE-ENCODED-WAVE54.md',
    'input-blur-wave54.test.mjs',
    'INPUT-BLUR-WAVE54.md',
    'RETROSPECTIVE-WAVE52-53.md',
    'export-shrink-wave55.test.mjs',
    'EXPORT-SHRINK-WAVE55.md',
    'export-degraded-sfx-wave55.test.mjs',
    'EXPORT-DEGRADED-SFX-WAVE55.md',
    'share-lipi-wave55.test.mjs',
    'SHARE-LIPI-WAVE55.md',
    'input-shortcut-wave55.test.mjs',
    'INPUT-SHORTCUT-WAVE55.md',
    'DOCS-STALE-SWEEP-WAVE55.md',
  ]) {
    assert.ok(doc.includes(name), `missing deliverable ${name}`);
  }
  assert.ok(doc.includes('327 → 332'));
  assert.ok(doc.includes('332 → 337'));
});

test('Wave 54 export shrink pin nahi badha, degraded cache zehreela', () => {
  const doc = read();
  assert.ok(/## Bug kahani/.test(doc));
  assert.ok(/pin nahi badha,\s+shrink se jagah bani/.test(doc));
  assert.ok(/2,632 B/.test(doc));
  assert.ok(/103,060 B/.test(doc));
  assert.ok(/105,147 B/.test(doc));
  assert.ok(/zehreela\s+roop degraded gina hi nahi jaata tha/.test(doc));
  assert.ok(/self-heal kabhi\s+nahi hota tha/.test(doc));
  assert.ok(/Real phone aur real screen reader UNTESTED\s+hai/.test(doc));
});

test('Wave 54 share encoded doosra game chhupa, input blur atka', () => {
  const doc = read();
  assert.ok(/Markdown-escaped link chup editor\s+tha/.test(doc));
  assert.ok(/9 Bharatiya lipi \+ Urdu ank ginati se bahar/.test(doc));
  assert.ok(/kata\/badla link kabhi nahi\s+khulta — CRC pin barkarar hai/.test(doc));
  // Input blur: pagehide atka, modifier shortcut, lostpointercapture.
  assert.ok(/Pagehide \(bfcache\/nav\) par\s+daba atka/.test(doc));
  assert.ok(/Ctrl\/Meta\/Alt \+ game key/.test(doc));
  assert.ok(/`lostpointercapture` par daba atka/.test(doc));
  assert.ok(/normal hash barkarar\s+hai/.test(doc));
});

test('Wave 55 CSS prune shrink, degraded sfx mari file', () => {
  const doc = read();
  assert.ok(/editor\s+CSS player file mein ja rahi thi/.test(doc));
  assert.ok(/12,689 B/.test(doc));
  assert.ok(/91,570 B/.test(doc));
  assert.ok(/93,729 B/.test(doc));
  assert.ok(/pin 106 KiB nahi badhaya gaya/.test(doc));
  // Degraded sfx: partial object, play-time crash, toota module.
  assert.ok(/toota sfx\s+mari file banata tha/.test(doc));
  assert.ok(/play-time crash frame loop maar deta tha/.test(doc));
  assert.ok(/awaaz\s+best-effort, khel kabhi na ruke/.test(doc));
  assert.ok(/asal speaker par awaaz bhi\s+UNTESTED hai/.test(doc));
});

test('Wave 55 share lipi ank-block, input shortcut, size sach', () => {
  const doc = read();
  assert.ok(/bache hue ank-block\s+ginati se bahar the/.test(doc));
  assert.ok(/sab 66 Unicode Nd ank-block ek hi niyam par hain/.test(doc));
  assert.ok(/kata\/badla link kabhi nahi khulta — CRC pin barkarar\s+hai/.test(doc));
  // Input shortcut: right pointerup, IME Process, getter, focus-hold.
  assert.ok(/right pointerup\s+primary daba kaat deta tha/.test(doc));
  assert.ok(/IME\s+`Process`\/229 confirm par kood lagata tha/.test(doc));
  assert.ok(/touch button\s+focus mein Space\/Enter band control tha/.test(doc));
  // Docs sweep mutation proof; shell cap nahi badhaya, pin nahi badha.
  assert.ok(/mutation proof 7\/7/.test(doc));
  assert.ok(/866\.2 KiB/.test(doc));
  assert.ok(/53\.8 KiB/.test(doc));
  assert.ok(/cap nahi badhaya/.test(doc));
  assert.ok(/[Ee]xport pin is baar bhi nahi badha/.test(doc));
  assert.ok(/pin 106 KiB dono waves\s+mein wahi raha/.test(doc));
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
  assert.ok(/video kahin upload nahi/.test(doc));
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
  assert.ok(doc.includes('337/100,000 PASS (Waves 1–55, 3 DEFERRED not counted)'));
});
