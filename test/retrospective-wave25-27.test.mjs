// Wave 28 Task 205: Wave 25-27 retrospective
// (docs/RETROSPECTIVE-WAVE25-27.md).
// Run: node --test test/retrospective-wave25-27.test.mjs
//
// Docs only. These checks pin the per-wave summary, the honest
// 0/10 gate, deferred 104/106/107, the UNTESTED list (real phone,
// screen reader, speaker, QR scan, print, clipboard), the real
// bugs found and fixed in the audit waves (Wave 25: 4, Wave 26:
// 8 autosave + 8 security findings, Wave 27: 3 emoji + reserve
// contact cleaned), and pilot-serving next steps; they reject
// invented Captain650 sign-off (pending/awaited is the truth)
// and fake users/income/upload/outreach/sale claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/RETROSPECTIVE-WAVE25-27.md', import.meta.url);
const read = () => readFileSync(docUrl, 'utf8');

test('retrospective exists with descriptor, honest board, verified numbers', () => {
  assert.ok(existsSync(docUrl), 'docs/RETROSPECTIVE-WAVE25-27.md missing');
  const doc = read();
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
  assert.ok(doc.includes('Cost ₹0'));
  assert.ok(doc.includes('197/100,000'));
  assert.ok(doc.includes('182 → 197'));
  assert.ok(doc.includes('Tasks 186–200'));
  // Ledger rows: 200 rows, 197 PASS, 3 DEFERRED.
  assert.ok(doc.includes('200'));
  // Per-wave merge records: ledger/tests/commit, no invented numbers.
  assert.ok(doc.includes('1342'));
  assert.ok(doc.includes('edcfa92'));
  assert.ok(doc.includes('1419'));
  assert.ok(doc.includes('a05b575'));
  assert.ok(doc.includes('1454'));
  assert.ok(doc.includes('d622107'));
  // Maker, never play-and-earn; pricing unchanged, nothing for sale.
  assert.ok(/play-and-earn/.test(doc));
  assert.ok(/kuch bhi sale par nahi/.test(doc));
  assert.ok(doc.includes('₹199–499'));
  assert.ok(doc.includes('₹999'));
  assert.ok(/subscription nahi/.test(doc));
});

test('per-wave summary covers Waves 25-27 with 5 PASS each', () => {
  const doc = read();
  for (const row of [
    /\| 25 \|.*\| 186–190 \| 5 \|/,
    /\| 26 \|.*\| 191–195 \| 5 \|/,
    /\| 27 \|.*\| 196–200 \| 5 \|/,
  ]) {
    assert.ok(row.test(doc), `missing wave row matching ${row}`);
  }
  for (const name of [
    'share-qr-scan-sim.test.mjs',
    'SHARE-QR-SCAN-SIM.md',
    'editor-error-recovery.test.mjs',
    'EDITOR-ERROR-RECOVERY-AUDIT.md',
    'PILOT-FAQ-TUTOR-HINDI.md',
    'win-share-prompt.js',
    'SHARE-QR-SMALL-SCREEN.md',
    'AUTOSAVE-AUDIT-WAVE26.md',
    'pilot-time-tracker.html',
    'SECURITY-AUDIT-WAVE26.md',
    'RESERVE-OUTREACH-PACK.md',
    'no-third-party-contact.test.mjs',
    'print-qr.html',
    'editor-name-emoji.test.mjs',
  ]) {
    assert.ok(doc.includes(name), `missing deliverable ${name}`);
  }
  assert.ok(doc.includes('182 → 187'));
  assert.ok(doc.includes('187 → 192'));
  assert.ok(doc.includes('192 → 197'));
});

test('Wave 25 error recovery: 4 real bugs found and fixed', () => {
  const doc = read();
  assert.ok(/## Bug kahani/.test(doc));
  assert.ok(/4 bug mile aur fix/.test(doc));
  assert.ok(/purana project overwrite band/.test(doc));
  assert.ok(/undo purana game wapas nahi/.test(doc));
  assert.ok(/quota par stale draft hata/.test(doc));
  assert.ok(/memory fallback Hindi chetaavni/.test(doc));
});

test('Wave 26 autosave 8 bugs + security 8 findings, no High/Critical', () => {
  const doc = read();
  assert.ok(/8 asal bug mile aur\s+fix hue/.test(doc));
  assert.ok(/aakhri edit latka/.test(doc));
  assert.ok(/overwrite race/.test(doc));
  assert.ok(/bfcache/.test(doc));
  assert.ok(/visibility flush/.test(doc));
  assert.ok(/koi High\/Critical\s+nahi, 8 findings fix/.test(doc));
  assert.ok(/JSON import par\s+size cap/.test(doc));
  assert.ok(/export ka external scan \+ CSP/.test(doc));
  // One audit is never "now definitely fixed".
  assert.ok(/ek audit ko\s+"ab pakka theek hai" kabhi nahi maana gaya/.test(doc));
});

test('Wave 27 emoji 3 bugs fixed and reserve contact cleaned', () => {
  const doc = read();
  assert.ok(/3 bug mile aur fix hue/.test(doc));
  assert.ok(/renameProject par BAD_NAME jaanch/.test(doc));
  assert.ok(/project ko corrupt kar sakta tha/.test(doc));
  assert.ok(/Subdivision flag ke tag-sequence/.test(doc));
  assert.ok(/grapheme-safe kaat/.test(doc));
  // Reserve contact: 3 contacts removed, guard added, none reprinted.
  assert.ok(/3 contact \(1 phone, 2 email\)/.test(doc));
  assert.ok(/website se sampark/.test(doc));
  assert.ok(/poora repo scan saaf/.test(doc));
  assert.ok(/Contact yahan dobara nahi\s+chhaape gaye/.test(doc));
  // Print-qr host verify is an honest leftover Low, not a fix claim.
  assert.ok(/host verify nahi\s+hota — ye Low finding/.test(doc));
  // Shell cap not raised; no headroom number invented.
  assert.ok(/cap nahi badhaya/.test(doc));
  assert.ok(/naya headroom number record nahi hai/.test(doc));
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
  assert.ok(/Reserve pack saaf hua hai, bheja kuch nahi gaya/.test(doc));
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

test('UNTESTED list: real phone, screen reader, speaker, scan, print, clipboard', () => {
  const doc = read();
  assert.ok(/## Honest limits/.test(doc));
  assert.ok(/\*\*Real phone abhi bhi UNTESTED hai\.\*\*/.test(doc));
  assert.ok(/\*\*Asal screen reader UNTESTED hai\.\*\*/.test(doc));
  assert.ok(/\*\*Asal speaker UNTESTED hai\.\*\*/.test(doc));
  assert.ok(/\*\*Asal QR scan UNTESTED hai\.\*\*/.test(doc));
  assert.ok(/\*\*Asal print UNTESTED hai\.\*\*/.test(doc));
  assert.ok(/\*\*Asal clipboard UNTESTED hai\.\*\*/.test(doc));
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
  assert.ok(doc.includes('197/100,000 PASS (Waves 1–27, 3 DEFERRED not counted)'));
});
