// Wave 25 Task 190: Wave 22-24 retrospective
// (docs/RETROSPECTIVE-WAVE22-24.md).
// Run: node --test test/retrospective-wave22-24.test.mjs
//
// Docs only. These checks pin the per-wave summary, the honest
// 0/10 gate, deferred 104/106/107, the UNTESTED list (real phone,
// screen reader, print, scan), the validate ~12x win in its
// correct wave (21, not 22-24), the shell headroom story, and
// pilot-serving next steps; they reject invented Captain650
// sign-off and fake users/income/upload/outreach/sale claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/RETROSPECTIVE-WAVE22-24.md', import.meta.url);
const read = () => readFileSync(docUrl, 'utf8');

test('retrospective exists with descriptor, honest board, verified numbers', () => {
  assert.ok(existsSync(docUrl), 'docs/RETROSPECTIVE-WAVE22-24.md missing');
  const doc = read();
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
  assert.ok(doc.includes('Cost ₹0'));
  assert.ok(doc.includes('182/100,000'));
  assert.ok(doc.includes('167 → 182'));
  assert.ok(doc.includes('Tasks 171–185'));
  // Ledger rows: 185 rows, 182 PASS, 3 DEFERRED.
  assert.ok(doc.includes('185'));
  assert.ok(doc.includes('1268 tests'));
  assert.ok(doc.includes('439c70f'));
  // Maker, never play-and-earn; pricing unchanged, nothing for sale.
  assert.ok(/play-and-earn/.test(doc));
  assert.ok(/kuch bhi sale par nahi/.test(doc));
  assert.ok(doc.includes('₹199–499'));
  assert.ok(doc.includes('₹999'));
  assert.ok(/subscription nahi/.test(doc));
});

test('per-wave summary covers Waves 22-24 with 5 PASS each', () => {
  const doc = read();
  for (const row of [
    /\| 22 \|.*\| 171–175 \| 5 \|/,
    /\| 23 \|.*\| 176–180 \| 5 \|/,
    /\| 24 \|.*\| 181–185 \| 5 \|/,
  ]) {
    assert.ok(row.test(doc), `missing wave row matching ${row}`);
  }
  for (const name of [
    'PILOT-RECORDING-CONSENT-HINDI.md',
    'DEMO-VIDEO-UPLOAD-PACK.md',
    'LOAD-TIME-BUDGET.md',
    'pilot-score-sheet.html',
    'TEMPLATE-BALANCE-AUDIT.md',
    'ACCESSIBILITY-AUDIT-WAVE23.md',
    'keyboard-editor-full.test.mjs',
    'pilot-day-checklist.html',
    'docs-numbers-sweep.test.mjs',
  ]) {
    assert.ok(doc.includes(name), `missing deliverable ${name}`);
  }
  assert.ok(doc.includes('167 → 172'));
  assert.ok(doc.includes('172 → 177'));
  assert.ok(doc.includes('177 → 182'));
});

test('validate ~12x credited to Wave 21, not Waves 22-24', () => {
  const doc = read();
  assert.ok(/## Perf jeet/.test(doc));
  assert.ok(/~12x sudhaar Wave 22–24 ka\s+nahi hai/.test(doc));
  assert.ok(/Wave 21 Task 166/.test(doc));
  assert.ok(doc.includes('1995ms → 168ms'));
  // Wave 22-24 perf facts: phone-sim, load budget, compression.
  assert.ok(/50\.5B\/entry/.test(doc));
  assert.ok(/37 requests/.test(doc));
  assert.ok(doc.includes('13,747 → 7,278'));
  assert.ok(doc.includes('-47%'));
  assert.ok(/purane v1 links decode barkarar/.test(doc));
  // Simulation, not a phone claim.
  assert.ok(/real phone UNTESTED hai, throttle number/.test(doc));
});

test('shell headroom story: 1.8KiB -> 20.4KiB -> 23.7KiB, cap unchanged', () => {
  const doc = read();
  assert.ok(/## Shell headroom ki kahani/.test(doc));
  assert.ok(doc.includes('940,268 → 921,177B'));
  assert.ok(doc.includes('724,040 → 650,085B'));
  assert.ok(doc.includes('20.4KiB'));
  assert.ok(doc.includes('23.7KiB'));
  assert.ok(/cap nahi badhaya/.test(doc));
  assert.ok(/chupke se badhana ab bhi gate ke/.test(doc));
  // Wave 24 headroom not recorded; none invented.
  assert.ok(/naya headroom number record nahi/.test(doc));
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
  assert.ok(/upload NAHI/.test(doc));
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

test('UNTESTED list: real phone, screen reader, print, scan', () => {
  const doc = read();
  assert.ok(/## Honest limits/.test(doc));
  assert.ok(/\*\*Real phone abhi bhi UNTESTED hai\.\*\*/.test(doc));
  assert.ok(/\*\*Asal screen reader UNTESTED hai\.\*\*/.test(doc));
  assert.ok(/\*\*Asal print UNTESTED hai\.\*\*/.test(doc));
  assert.ok(/\*\*Asal QR scan UNTESTED hai\.\*\*/.test(doc));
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

test('Captain650 compliance from evidence; no invented sign-off', () => {
  const doc = read();
  assert.ok(/## Captain650 gate compliance/.test(doc));
  assert.ok(/Pilot-serving-only scope gate/.test(doc));
  assert.ok(/Pricing unchanged/.test(doc));
  assert.ok(/alag sign-off record nahi hai/.test(doc));
  assert.ok(/koi sign-off invent nahi/.test(doc));
  // 100,000 is a ledger of tasks, not agents at once.
  assert.ok(/ek saath chalte 100,000 agents\s+nahi/.test(doc));
});

test('next steps serve the pilot only', () => {
  const doc = read();
  assert.ok(/## Agla kadam — pilot proof/.test(doc));
  assert.ok(/\*\*Pilot replies ka intezaar\*\*/.test(doc));
  assert.ok(/real-phone check pehle session ke andar/.test(doc));
  assert.ok(/asal print/.test(doc));
  assert.ok(/Kunal pass gate ke baad/.test(doc));
  assert.ok(/gate ke baad ya\s+alag two-key faisle se/.test(doc));
  assert.ok(doc.includes('182/100,000 PASS (Waves 1–24, 3 DEFERRED not counted)'));
});
