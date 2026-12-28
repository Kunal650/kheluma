// Wave 8 Task 100: Wave 1-8 retrospective + pilot readiness checklist
// (docs/RETROSPECTIVE-WAVE1-8.md).
// Run: node --test test/wave8-retrospective.test.js
//
// Docs only. These checks pin the per-wave table, the honest UNTESTED
// list, the zero board, and the unchecked pilot gate, and reject fake
// users/income; Wave 8 PASS is coordinator-recorded at merge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/RETROSPECTIVE-WAVE1-8.md', import.meta.url);

test('retrospective doc exists with descriptor and honest board', () => {
  assert.ok(existsSync(docUrl), 'docs/RETROSPECTIVE-WAVE1-8.md missing');
  const doc = readFileSync(docUrl, 'utf8');
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
  assert.ok(doc.includes('Cost ₹0'));
  assert.ok(doc.includes('90/100,000'));
  assert.ok(doc.includes('786/786'));
  assert.ok(doc.includes('93b1b8b'));
  // Maker, never play-and-earn; pricing unchanged, nothing for sale.
  assert.ok(/never a play-and-earn/i.test(doc));
  assert.ok(/nothing is for sale/i.test(doc));
  assert.ok(doc.includes('₹199–499'));
  assert.ok(doc.includes('₹999'));
  assert.ok(/no subscription in V1/i.test(doc));
});

test('per-wave summary table covers Waves 1-8 with task counts', () => {
  const doc = readFileSync(docUrl, 'utf8');
  const rows = [
    /\| 1 \| MVP platformer slice \| 30 \|/,
    /\| 2 \| Hardening \+ pilot readiness \| 10 \|/,
    /\| 3 \| Pilot-support hardening \| 10 \|/,
    /\| 4 \| Earning-prep \+ export shrink \| 10 \|/,
    /\| 5 \| Quality audits \+ fixes \| 10 \|/,
    /\| 6 \| Novice HIGH-friction fixes \| 10 \|/,
    /\| 7 \| MEDIUM frictions \+ pilot reserve \| 10 \|/,
    /\| 8 \| Remaining frictions \+ templates \| 10 \|/,
  ];
  for (const pattern of rows) {
    assert.ok(pattern.test(doc), `missing wave row matching ${pattern}`);
  }
  // Wave 8 work named, coordinator PASS recorded at merge.
  for (const name of ['School ki Chhat', 'Mela ki Raat', 'Pahadi Rasta']) {
    assert.ok(doc.includes(name), `missing template ${name}`);
  }
  assert.ok(/F7\/F15\/F16\/F17/.test(doc));
  assert.ok(/coordinator boss-check \*\*PASS\*\*/i.test(doc));
  assert.ok(doc.includes('100/100,000'));
});

test('anti-padding note: 100,000 is ledger tasks, not agents at once', () => {
  const doc = readFileSync(docUrl, 'utf8');
  assert.ok(/anti-padding/i.test(doc));
  assert.ok(/not\*\* 100,000 agents\s+running at once/i.test(doc));
  assert.ok(/what worked/i.test(doc));
  assert.ok(/honest limits/i.test(doc));
});

test('pilot readiness: READY items and full UNTESTED list', () => {
  const doc = readFileSync(docUrl, 'utf8');
  assert.ok(/### READY/.test(doc));
  assert.ok(/### UNTESTED/.test(doc));
  const untested = [
    /real low-end phone/i,
    /FPS/i,
    /airplane-mode PWA/i,
    /IndexedDB/i,
    /QR scan/i,
    /install prompt/i,
    /screen reader/i,
    /320px/i,
    /pinch/i,
    /sticky play layout/i,
    /native share/i,
    /\*\*Print\*\*/,
  ];
  for (const pattern of untested) {
    assert.ok(pattern.test(doc), `missing UNTESTED item matching ${pattern}`);
  }
  // UNTESTED items stay unchecked boxes.
  const untestedSection = doc.split('### UNTESTED')[1].split('### Pilot gate')[0];
  assert.ok(!untestedSection.includes('- [x]'));
  assert.ok((untestedSection.match(/- \[ \]/g) || []).length >= 12);
});

test('outreach status and gate criteria unchecked with actual 0', () => {
  const doc = readFileSync(docUrl, 'utf8');
  assert.ok(/Wave A: 5\/5/.test(doc));
  assert.ok(/Wave B: 4\/4/.test(doc));
  assert.ok(/replies\s+awaited/i.test(doc));
  const gate = [
    /- \[ \] 10 creators try the maker — \*\*actual: 0\*\*/,
    /- \[ \] ≥7 of them publish a playable game in under 30 minutes,/,
    /- \[ \] ≥3 share or remix a game — \*\*actual: 0\*\*/,
    /- \[ \] ≥2 come back for a second session — \*\*actual: 0\*\*/,
    /- \[ \] 1 paid commitment/,
  ];
  for (const pattern of gate) {
    assert.ok(pattern.test(doc), `missing gate line matching ${pattern}`);
  }
  assert.ok((doc.match(/\*\*actual: 0\*\*/g) || []).length >= 5);
  // Next step: real-phone check inside the first session.
  assert.ok(/real-phone check inside the\s+first session/i.test(doc));
  // No fake users or income claims.
  assert.ok(!/users [1-9]/i.test(doc));
  assert.ok(!/revenue ₹[1-9]/i.test(doc));
});
