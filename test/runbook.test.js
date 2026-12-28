// Wave 3 Task 41: pilot session runbook (docs/PILOT-RUNBOOK.md).
// Run: node --test test/runbook.test.js
//
// The runbook is what a tutor reads aloud to (possibly minor) creators,
// so these tests pin the safeguarding/consent wording and the honest
// board, and reject fake claims: no guaranteed anything, no user or
// revenue numbers above zero, no play-and-earn promise.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const runbook = readFileSync(
  new URL('../docs/PILOT-RUNBOOK.md', import.meta.url),
  'utf8',
);

test('runbook exists with descriptor and honest board (users 0, revenue ₹0)', () => {
  assert.ok(runbook.includes('Kheluma: make 2D games in your browser'));
  assert.ok(runbook.includes('Users 0'));
  assert.ok(runbook.includes('Revenue ₹0'));
});

test('runbook references the scorecard and tutor checklist it depends on', () => {
  assert.ok(runbook.includes('docs/PILOT-SCORECARD.md'));
  assert.ok(runbook.includes('docs/TUTOR-CHECKLIST.md'));
  assert.ok(runbook.includes('docs/PILOT-HANDOUT.md'));
});

test('runbook has the key sections', () => {
  const sections = [
    /consent script/i,
    /safeguarding/i,
    /minute-by-minute/i,
    /real-phone check/i,
    /scorecard/i,
    /failure \/ abort/i,
    /honest limits/i,
  ];
  for (const pattern of sections) {
    assert.ok(pattern.test(runbook), `missing section matching ${pattern}`);
  }
});

test('minute-by-minute script covers the full 30 minutes', () => {
  for (const slot of [
    'Minute 0–2',
    'Minute 2–5',
    'Minute 5–8',
    'Minute 8–18',
    'Minute 18–22',
    'Minute 22–25',
    'Minute 25–27',
    'Minute 27–30',
  ]) {
    assert.ok(runbook.includes(slot), `missing time slot ${slot}`);
  }
});

test('consent script: guardian/tutor for minors, stop any time, recording opt-in', () => {
  assert.ok(/guardian/i.test(runbook));
  assert.ok(/tutor/i.test(runbook));
  assert.ok(runbook.includes('18 saal se kam'));
  // Anyone may stop at any time without giving a reason.
  assert.ok(/kabhi bhi/i.test(runbook));
  assert.ok(/bina wajah/i.test(runbook));
  // Recording only on an explicit yes; silence is not consent.
  assert.ok(/recording/i.test(runbook));
  assert.ok(runbook.includes('chuppi haan nahi hai'));
  // Code names, no personal data in notes.
  assert.ok(runbook.includes('Creator 1'));
  assert.ok(/personal data nahi/i.test(runbook));
});

test('safeguarding: public/supervised only, no DMs, no payment ask', () => {
  assert.ok(runbook.includes('No DMs'));
  assert.ok(/private message/i.test(runbook));
  assert.ok(/supervised/i.test(runbook));
  assert.ok(runbook.includes('No payment ask'));
  assert.ok(/koi[\s>]+payment nahi maanga jaayega/i.test(runbook));
  assert.ok(/kids kabhi payer nahi/i.test(runbook));
});

test('play-and-earn is explicitly ruled out, never promised', () => {
  assert.ok(runbook.includes('play-and-earn bilkul nahi'));
  // No earning/prize promise wording. ("use paise milenge" appears only
  // in the abort rule for correcting that misunderstanding.)
  assert.ok(!/(tumhe|aapko|tumko) paise milenge/i.test(runbook));
  assert.ok(!/earn (money|₹|rs)/i.test(runbook));
  assert.ok(!/prize milega/i.test(runbook));
});

test('real-phone check steps are concrete (own phone, load, touch, offline)', () => {
  assert.ok(/apne phone/i.test(runbook));
  assert.ok(/load time/i.test(runbook));
  assert.ok(/touch buttons/i.test(runbook));
  assert.ok(/offline/i.test(runbook));
  assert.ok(/dusre phone/i.test(runbook));
  assert.ok(runbook.includes('kunal650.github.io/kheluma'));
});

test('honest limits: real phone stated UNTESTED', () => {
  assert.ok(runbook.includes('UNTESTED'));
  assert.ok(/real phone UNTESTED/i.test(runbook));
});

test('failure/abort criteria cover consent, harm, privacy, bug, gate fail', () => {
  assert.ok(/consent wapas/i.test(runbook));
  assert.ok(/pareshan/i.test(runbook));
  assert.ok(/withdrew/i.test(runbook));
  assert.ok(/bug/i.test(runbook));
  assert.ok(/FAIL likho/i.test(runbook));
  // No diluting a failed gate by recruiting more creators.
  assert.ok(/paribhasha mat badlo/i.test(runbook));
});

test('scorecard fill guide names the columns and the no-personal-data rule', () => {
  for (const column of [
    'Published?',
    'Minutes to publish',
    'Unaided?',
    'Assists',
    'Shared or remixed?',
    'Returned (2nd session)?',
    'Paid commitment?',
  ]) {
    assert.ok(runbook.includes(column), `missing scorecard column ${column}`);
  }
  assert.ok(/scorecard mein kabhi/i.test(runbook));
});

test('no fake claims: no "guaranteed", no user/revenue counts above zero', () => {
  assert.ok(!/guaranteed/i.test(runbook));
  assert.ok(!/guarantee/i.test(runbook));
  // Any "users N" / "revenue ₹N" claim must be zero.
  for (const match of runbook.matchAll(/users?\s*[:\-]?\s*([0-9][0-9,]*)/gi)) {
    assert.equal(match[1].replaceAll(',', ''), '0', `fake user count: ${match[0]}`);
  }
  for (const match of runbook.matchAll(/revenue\s*[:\-]?\s*₹\s*([0-9][0-9,]*)/gi)) {
    assert.equal(match[1].replaceAll(',', ''), '0', `fake revenue: ${match[0]}`);
  }
  // No inflated social-proof phrasing.
  assert.ok(!/hazaaron|thousands of (users|creators|players)/i.test(runbook));
  assert.ok(!/sabse (best|bada|popular)/i.test(runbook));
});
