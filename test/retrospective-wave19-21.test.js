// Wave 22 Task 175: Wave 19-21 retrospective
// (docs/RETROSPECTIVE-WAVE19-21.md).
// Run: node --test test/retrospective-wave19-21.test.js
//
// Docs only. These checks pin the per-wave summary, the honest
// 0/10 gate, deferred 104/106/107, the UNTESTED list (real phone,
// print, scan), the validate/undo perf wins, the shell headroom
// risk, and pilot-serving next steps; they reject invented
// Captain650 sign-off and fake users/income.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/RETROSPECTIVE-WAVE19-21.md', import.meta.url);
const read = () => readFileSync(docUrl, 'utf8');

test('retrospective exists with descriptor, honest board, verified numbers', () => {
  assert.ok(existsSync(docUrl), 'docs/RETROSPECTIVE-WAVE19-21.md missing');
  const doc = read();
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
  assert.ok(doc.includes('Cost ₹0'));
  assert.ok(doc.includes('167/100,000'));
  assert.ok(doc.includes('152 → 167'));
  assert.ok(doc.includes('Tasks 156–170'));
  // Ledger rows counted, not estimated: 170 rows, 167 PASS, 3 DEFERRED.
  assert.ok(doc.includes('170'));
  assert.ok(doc.includes('1091/1091'));
  assert.ok(doc.includes('9387c7a'));
  // Wave 20/21 test counts are not recorded; none invented.
  assert.ok(/record nahi/.test(doc));
  // Maker, never play-and-earn; pricing unchanged, nothing for sale.
  assert.ok(/play-and-earn/.test(doc));
  assert.ok(/kuch bhi sale par nahi/.test(doc));
  assert.ok(doc.includes('₹199–499'));
  assert.ok(doc.includes('₹999'));
  assert.ok(/subscription nahi/.test(doc));
});

test('per-wave summary covers Waves 19-21 with 5 PASS each', () => {
  const doc = read();
  for (const row of [
    /\| 19 \|.*\| 156–160 \| 5 \|/,
    /\| 20 \|.*\| 161–165 \| 5 \|/,
    /\| 21 \|.*\| 166–170 \| 5 \|/,
  ]) {
    assert.ok(row.test(doc), `missing wave row matching ${row}`);
  }
  for (const name of [
    'kheluma-demo-hindi.srt',
    'verify-poster-qr.mjs',
    'board-weekly-snapshot.mjs',
    'demo-thumbnail.png',
    'pilot-invite.html',
    'BIG-MAP-PERF.md',
    'PILOT-INVITE-PRINT-TEST-HINDI.md',
    'BOARD-SNAPSHOT-CRON-SETUP.md',
  ]) {
    assert.ok(doc.includes(name), `missing deliverable ${name}`);
  }
  // Cron was prepared three times, never installed; never claimed live.
  assert.ok((doc.match(/cron laga NAHI/g) || []).length >= 2);
  assert.ok(/cron schedule nahi lagaya/.test(doc));
});

test('perf wins: validate ~12x and diff undo, semantics unchanged', () => {
  const doc = read();
  assert.ok(/## Perf jeet/.test(doc));
  assert.ok(doc.includes('1995ms → 168ms'));
  assert.ok(doc.includes('~12x'));
  assert.ok(/byte-identical/.test(doc));
  assert.ok(/650 random levels/.test(doc));
  assert.ok(/0 mismatch/.test(doc));
  assert.ok(doc.includes('71.7KiB → ~50–105B'));
  assert.ok(doc.includes('~70MiB → ~52–102KiB'));
  assert.ok(/hash-exact/.test(doc));
  assert.ok(/collateral-revert nahi/.test(doc));
  // Node numbers, not a phone claim.
  assert.ok(/phone par daava nahi/.test(doc));
});

test('shell headroom risk: ~1.8 KiB left under the 920 KiB cap', () => {
  const doc = read();
  assert.ok(/## Shell headroom risk/.test(doc));
  assert.ok(doc.includes('940,252 / 942,080'));
  assert.ok(doc.includes('~1.8 KiB'));
  assert.ok(doc.includes('920 KiB'));
  // Cap must not be raised silently.
  assert.ok(/chupke se badhana/.test(doc));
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

test('gate status is honestly 0/10 on every criterion', () => {
  const doc = read();
  assert.ok(/## Gate status/.test(doc));
  assert.ok(/NOT STARTED/.test(doc));
  assert.equal((doc.match(/\*\*0 \/ 10\*\*/g) || []).length, 5);
  assert.ok(/pilot replies abhi awaited/i.test(doc));
  assert.ok(/Reddit — route band/.test(doc));
  // No fake users or income claims anywhere.
  assert.ok(!/users [1-9]/i.test(doc));
  assert.ok(!/revenue ₹[1-9]/i.test(doc));
});

test('UNTESTED list: real phone, print, scan stay untested', () => {
  const doc = read();
  assert.ok(/## Honest limits/.test(doc));
  assert.ok(/\*\*Real phone abhi bhi UNTESTED hai\.\*\*/.test(doc));
  assert.ok(/\*\*Asal print UNTESTED hai\.\*\*/.test(doc));
  assert.ok(/\*\*Asal QR scan UNTESTED hai\.\*\*/.test(doc));
  for (const pattern of [
    /airplane-mode PWA reload/,
    /IndexedDB/,
    /screen reader/,
    /320px/,
    /pinch\/pan/,
    /sticky play layout/,
    /native share/,
    /do-tab warning/,
  ]) {
    assert.ok(pattern.test(doc), `missing UNTESTED item matching ${pattern}`);
  }
});

test('Captain650 compliance from evidence; no invented sign-off', () => {
  const doc = read();
  assert.ok(/## Captain650 gate compliance/.test(doc));
  assert.ok(/Pilot-serving-only scope gate/.test(doc));
  assert.ok(/Pricing unchanged/.test(doc));
  assert.ok(/alag sign-off record nahi hai/.test(doc));
  assert.ok(/koi sign-off invent nahi kiya gaya/.test(doc));
  // 100,000 is a ledger of tasks, not agents at once.
  assert.ok(/ek saath chalte 100,000 agents nahi/.test(doc));
});

test('next steps serve the pilot only', () => {
  const doc = read();
  assert.ok(/## Agla kadam — pilot proof/.test(doc));
  assert.ok(/real-phone check pehle session ke andar/.test(doc));
  assert.ok(/asal print/.test(doc));
  assert.ok(/shrink\/lazy-split pehle/.test(doc));
  assert.ok(/gate ke baad ya alag two-key faisle se/.test(doc));
  assert.ok(doc.includes('167/100,000 PASS (Waves 1–21, 3 DEFERRED not counted)'));
});
