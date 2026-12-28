// Task 215: Wave 28-29 retrospective
// (docs/RETROSPECTIVE-WAVE28-29.md).
// Run: node --test test/retrospective-wave28-29.test.mjs
//
// Docs only. These checks pin the per-wave summary, the honest
// 0/10 gate, deferred 104/106/107, the UNTESTED list (real phone,
// screen reader, speaker, QR scan, print, download/file-picker),
// the real bugs found and fixed (Wave 28: 6 touch incl. boot TDZ
// crash; Wave 29: aadha-restore, 3 drag, ~63 Hindi copy, perf
// export headroom flag), and pilot-serving next steps; they reject
// invented Captain650 sign-off (pending/awaited is the truth)
// and fake users/income/upload/outreach/sale claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/RETROSPECTIVE-WAVE28-29.md', import.meta.url);
const read = () => readFileSync(docUrl, 'utf8');

test('retrospective exists with descriptor, honest board, verified numbers', () => {
  assert.ok(existsSync(docUrl), 'docs/RETROSPECTIVE-WAVE28-29.md missing');
  const doc = read();
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
  assert.ok(doc.includes('Cost ₹0'));
  assert.ok(doc.includes('207/100,000'));
  assert.ok(doc.includes('197 → 207'));
  assert.ok(doc.includes('Tasks 201–210'));
  // Ledger rows: 210 rows, 207 PASS, 3 DEFERRED.
  assert.ok(doc.includes('210'));
  // Per-wave merge records: ledger/tests/commit, no invented numbers.
  assert.ok(doc.includes('1507'));
  assert.ok(doc.includes('0b48d19'));
  assert.ok(doc.includes('1600'));
  assert.ok(doc.includes('dd49cac'));
  // Maker, never play-and-earn; pricing unchanged, nothing for sale.
  assert.ok(/play-and-earn/.test(doc));
  assert.ok(/kuch bhi sale par nahi/.test(doc));
  assert.ok(doc.includes('₹199–499'));
  assert.ok(doc.includes('₹999'));
  assert.ok(/subscription nahi/.test(doc));
});

test('per-wave summary covers Waves 28-29 with 5 PASS each', () => {
  const doc = read();
  for (const row of [
    /\| 28 \|.*\| 201–205 \| 5 \|/,
    /\| 29 \|.*\| 206–210 \| 5 \|/,
  ]) {
    assert.ok(row.test(doc), `missing wave row matching ${row}`);
  }
  for (const name of [
    'print-qr.html',
    'pilot-backup.html',
    'src/pilot-backup.js',
    'TOUCH-AUDIT-WAVE28.md',
    'TEMPLATE-NAMES-WAVE28.md',
    'RETROSPECTIVE-WAVE25-27.md',
    'boot-crash-guard.test.mjs',
    'BOOT-CRASH-GUARD.md',
    'pilot-backup-restore.test.mjs',
    'editor-drag-gap.test.mjs',
    'hindi-copy-guard.test.mjs',
    'HINDI-COPY-AUDIT-WAVE29.md',
    'PERF-REMEASURE-WAVE29.md',
  ]) {
    assert.ok(doc.includes(name), `missing deliverable ${name}`);
  }
  assert.ok(doc.includes('197 → 202'));
  assert.ok(doc.includes('202 → 207'));
});

test('Wave 28 touch audit: 6 real bugs incl. boot TDZ crash, fixed', () => {
  const doc = read();
  assert.ok(/## Bug kahani/.test(doc));
  assert.ok(/6 asal bug mile\s+aur fix hue/.test(doc));
  assert.ok(/\*\*boot TDZ crash\*\*/.test(doc));
  assert.ok(/teesri ungli paint/.test(doc));
  assert.ok(/tez drag mein gap tileLine/.test(doc));
  assert.ok(/pointer atka/.test(doc));
  assert.ok(/48px\s+se chhote/.test(doc));
  // Print-qr host allowlist closes the previous leftover Low.
  assert.ok(/pichhla bacha\s+Low band hua/.test(doc));
  assert.ok(/subdomain\/userinfo\/homograph\/%2e/.test(doc));
});

test('Wave 29 boot guard: no boot bug found, mutation proof pins guard', () => {
  const doc = read();
  assert.ok(/koi asal boot bug\s+nahi mila/.test(doc));
  assert.ok(/sab 12 HTML pages/.test(doc));
  assert.ok(/mutation proof se\s+saabit hua ki guard asal crash pakadta hai/.test(doc));
  assert.ok(/asal\s+browser\/phone UNTESTED/.test(doc));
});

test('Wave 29 aadha-restore bug fixed with validate + rollback', () => {
  const doc = read();
  assert.ok(/aadha-restore\s+bug mila aur fix hua/.test(doc));
  assert.ok(/pehle validate hota hai, snapshot/.test(doc));
  assert.ok(/fail par rollback/.test(doc));
  assert.ok(/galat-type section reject/.test(doc));
  assert.ok(/timestamp smuggling band/.test(doc));
  assert.ok(/round-trip identical/.test(doc));
});

test('Wave 29 drag 3 bugs, Hindi copy ~63 fixes, perf headroom flag open', () => {
  const doc = read();
  assert.ok(/3 asal bug mile aur\s+fix hue/.test(doc));
  assert.ok(/Bada\/chhota level drag galat tile/.test(doc));
  assert.ok(/tileLineInBounds/.test(doc));
  assert.ok(/NaN coord par stray line/.test(doc));
  assert.ok(/~63 string fix/.test(doc));
  assert.ok(/koi timing\s+regression nahi/.test(doc));
  assert.ok(/door-cache fix/.test(doc));
  // Export headroom is an open flag, not a fix claim; gate not raised.
  assert.ok(/160 KiB gate\s+se sirf ~15 KiB headroom/.test(doc));
  assert.ok(/\*\*flag hai, fix nahi\*\*/.test(doc));
  assert.ok(/gate chupke se badhaya bhi nahi gaya/.test(doc));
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
    /pinch\/pan/,
    /sticky play layout/,
    /native share/,
    /do-tab\s+warning/,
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
  assert.ok(/real-phone check\s+pehle session ke andar/.test(doc));
  assert.ok(/asal print/.test(doc));
  assert.ok(/Kunal pass gate ke baad/.test(doc));
  assert.ok(/gate ke baad ya\s+alag two-key faisle se/.test(doc));
  assert.ok(doc.includes('207/100,000 PASS (Waves 1–29, 3 DEFERRED not counted)'));
});
