// Task 147: pilot session day plan, one page Hindi
// (docs/PILOT-SESSION-DAY-HINDI.md).
// Run: node --test test/pilot-session-day.test.js
//
// Kunal's minute-by-minute plan for the session day. These tests pin:
// one-page size, the runbook's exact 30-minute ranges (no drift from
// docs/PILOT-RUNBOOK.md), consent/safeguarding, scorecard honesty,
// and the net/phone backup plan. They also reject fake claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/PILOT-SESSION-DAY-HINDI.md', import.meta.url);

test('session-day doc exists', () => {
  assert.ok(existsSync(docUrl), 'docs/PILOT-SESSION-DAY-HINDI.md missing');
});

const doc = readFileSync(docUrl, 'utf8');

test('doc has descriptor, honest board, play-and-earn ruled out', () => {
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('खेलुमा — ब्राउज़र में 2D गेम बनाओ'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
  assert.ok(doc.includes('play-and-earn बिल्कुल नहीं'));
  assert.ok(doc.includes('UNTESTED'));
});

test('doc stays one page (line and word budget)', () => {
  const lines = doc.trimEnd().split('\n').length;
  const words = doc.trim().split(/\s+/).length;
  // Same size class as docs/PHONE-CHECK-HINDI.md, the repo's other
  // one-page Hindi doc (~1043 words / ~5141 chars).
  assert.ok(lines <= 70, `too long for one page: ${lines} lines`);
  assert.ok(words <= 1100, `too long for one page: ${words} words`);
  assert.ok(doc.length <= 5600, `too long for one page: ${doc.length} chars`);
});

test('doc points at runbook, consent notes, checklist, scorecard', () => {
  for (const ref of [
    'docs/PILOT-RUNBOOK.md',
    'docs/PILOT-CONSENT-NOTES-HINDI.md',
    'docs/TUTOR-CHECKLIST.md',
    'docs/PILOT-SCORECARD.md',
    'kunal650.github.io/kheluma',
  ]) {
    assert.ok(doc.includes(ref), `missing reference ${ref}`);
  }
});

test('before/during/after structure with T-relative timeline', () => {
  assert.ok(doc.includes('सेशन से पहले'));
  assert.ok(doc.includes('सेशन के दौरान'));
  assert.ok(doc.includes('सेशन के बाद'));
  for (const slot of ['T-60–50', 'T-50–40', 'T-40–30', 'T-30–20', 'T-20–10', 'T-10–0', '+0–10', '+10–20', '+20–30']) {
    assert.ok(doc.includes(slot), `missing timeline slot ${slot}`);
  }
});

test('during ranges match the runbook 30-minute script exactly', () => {
  const runbook = readFileSync(new URL('../docs/PILOT-RUNBOOK.md', import.meta.url), 'utf8');
  for (const range of ['0–2', '2–5', '5–8', '8–18', '18–22', '22–25', '25–27', '27–30']) {
    assert.ok(doc.includes(`| ${range} |`), `missing minute range ${range}`);
    assert.ok(runbook.includes(`Minute ${range}`), `runbook drifted: no Minute ${range}`);
  }
  // Assist rule and publish/unaided definitions stay consistent.
  assert.ok(doc.includes('~2 मिनट अटके'));
  assert.ok(doc.includes('editor के बाहर चलने वाला link/file'));
  assert.ok(doc.includes('कोई step तुमने करके नहीं दिया'));
});

test('consent and safeguarding lines are pinned', () => {
  assert.ok(doc.includes('चुप्पी हाँ नहीं है'));
  assert.ok(doc.includes('guardian/tutor की मौजूदगी'));
  assert.ok(doc.includes('कोई DM/private message नहीं'));
  assert.ok(doc.includes('कोई payment नहीं'));
  assert.ok(doc.includes('kids कभी payer नहीं'));
  assert.ok(doc.includes('"withdrew"'));
  assert.ok(doc.includes('30 दिन के अंदर delete'));
  assert.ok(doc.includes('बिना इजाज़त share कभी नहीं'));
  assert.ok(/code नाम/.test(doc));
});

test('scorecard: columns, paid column empty in session, honest tally', () => {
  for (const col of ['Published?', 'Minutes to publish', 'Unaided?', 'Assists', 'Shared/remixed?', 'Returned?', 'Paid commitment?', 'Notes']) {
    assert.ok(doc.includes(col), `missing scorecard column ${col}`);
  }
  assert.ok(doc.includes('approved payment path'));
  assert.ok(doc.includes('Tally सिर्फ़ rows से'));
  assert.ok(doc.includes('FAIL/zero'));
});

test('backup plan covers net fail and phone fail honestly', () => {
  assert.ok(doc.includes('Backup plan'));
  assert.ok(doc.includes('Net चला जाए'));
  assert.ok(doc.includes('offline reload'));
  assert.ok(doc.includes('अपने फ़ोन पर load नहीं हुआ'));
  assert.ok(doc.includes('backup device'));
  assert.ok(doc.includes('did not start'));
  assert.ok(doc.includes('ज़्यादा से ज़्यादा एक reminder'));
});

test('no fake claims: no guarantee, no counts above zero', () => {
  assert.ok(!/guarantee/i.test(doc));
  for (const match of doc.matchAll(/users?\s*[:\-]?\s*([0-9][0-9,]*)/gi)) {
    assert.equal(match[1].replaceAll(',', ''), '0', `fake user count: ${match[0]}`);
  }
  for (const match of doc.matchAll(/revenue\s*[:\-]?\s*₹\s*([0-9][0-9,]*)/gi)) {
    assert.equal(match[1].replaceAll(',', ''), '0', `fake revenue: ${match[0]}`);
  }
});
