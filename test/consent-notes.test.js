// Wave 13 Task 130: pilot recording consent + notes template, Hindi
// (docs/PILOT-CONSENT-NOTES-HINDI.md).
// Run: node --test test/consent-notes.test.js
//
// This is the wording a tutor reads aloud before recording (possibly
// minor) creators, so these tests pin the safeguarding lines:
// recording optional, refusal still gets the session, where the
// recording stays and when it is deleted, guardian consent for
// minors, name/face optional, and no sharing without permission.
// They also reject fake claims: no guaranteed anything, no user or
// revenue numbers above zero, no play-and-earn promise.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/PILOT-CONSENT-NOTES-HINDI.md', import.meta.url);

test('consent-notes doc exists', () => {
  assert.ok(existsSync(docUrl), 'docs/PILOT-CONSENT-NOTES-HINDI.md missing');
});

const doc = readFileSync(docUrl, 'utf8');

test('doc has descriptor and honest board (users 0, revenue ₹0)', () => {
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('खेलुमा — ब्राउज़र में 2D गेम बनाओ'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
});

test('doc links the runbook, checklist and scorecard instead of duplicating them', () => {
  assert.ok(doc.includes('docs/PILOT-RUNBOOK.md'));
  assert.ok(doc.includes('docs/TUTOR-CHECKLIST.md'));
  assert.ok(doc.includes('docs/PILOT-SCORECARD.md'));
});

test('doc has the four required sections', () => {
  const sections = [
    /recording consent script/i,
    /haan\/na tick template/i,
    /session notes template/i,
    /privacy niyam/i,
  ];
  for (const pattern of sections) {
    assert.ok(pattern.test(doc), `missing section matching ${pattern}`);
  }
});

test('consent script: recording optional, refusal still gets the session', () => {
  assert.ok(doc.includes('Recording पूरी तरह optional है'));
  assert.ok(doc.includes('session फिर भी होगा'));
  assert.ok(/मना करना भी एक पूरा जवाब है/.test(doc));
  // Silence is not consent; each of screen/voice/face is asked apart.
  assert.ok(doc.includes('chuppi haan nahi hai'));
  assert.ok(doc.includes('एक की हाँ का मतलब बाक़ी की हाँ'));
});

test('consent script: where the recording stays and when it is deleted', () => {
  assert.ok(doc.includes('Recording कहाँ रहेगी'));
  assert.ok(/private folder/.test(doc));
  assert.ok(/public upload नहीं/.test(doc));
  assert.ok(doc.includes('Recording कब delete होगी'));
  assert.ok(/30 दिन के अंदर recording delete/.test(doc));
  // Earlier deletion on request, no reason needed.
  assert.ok(/बिना वजह बताए/.test(doc));
  assert.ok(/तुरंत delete होगी/.test(doc));
});

test('consent script: guardian consent for minors, name/face optional', () => {
  assert.ok(doc.includes('18 साल से कम'));
  assert.ok(/guardian या[\s>]+tutor की मौजूदगी/.test(doc));
  assert.ok(/इजाज़त[\s>]+guardian\/tutor से ली जाएगी/.test(doc));
  assert.ok(doc.includes('नाम और चेहरा optional हैं'));
  assert.ok(/सिर्फ़ screen[\s>]+record होगा, चेहरा नहीं दिखेगा/.test(doc));
});

test('tick template: per-item haan/na, blank means na, delete date recorded', () => {
  for (const item of [
    'Screen recording:',
    'Awaaz (voice) recording:',
    'Chehra / video recording:',
    'Game link share karna:',
    'Screenshot share karna:',
    'Baat/quote share karna:',
    'Recording delete karne ki taareekh:',
  ]) {
    assert.ok(doc.includes(item), `missing tick item ${item}`);
  }
  assert.ok(doc.includes('[ ] Haan'));
  assert.ok(doc.includes('[ ] Na'));
  assert.ok(/Khaali line = na/.test(doc));
  // Filled template never goes into the repo.
  assert.ok(/repo mein\s+upload nahi hoga/.test(doc));
});

test('notes template: code name not real name, friction log, timestamps, scorecard link', () => {
  assert.ok(/creator code naam/i.test(doc));
  assert.ok(doc.includes('asal naam nahi, default yahi hai'));
  assert.ok(/Friction log/.test(doc));
  assert.ok(/creator ke apne shabdon mein/.test(doc));
  assert.ok(/Samay ke nishan/.test(doc));
  assert.ok(doc.includes('Maker khula: minute'));
  assert.ok(doc.includes('Publish/share link bana: minute'));
  assert.ok(doc.includes('Scorecard row: docs/PILOT-SCORECARD.md'));
  // Assists are logged because "unaided" is measured from them.
  assert.ok(/unaided/.test(doc));
});

test('privacy rules: minimum personal data, never share without permission', () => {
  assert.ok(doc.includes('Personal data kam se kam'));
  assert.ok(doc.includes('Share kabhi nahi bina ijazat'));
  assert.ok(/बिना इजाज़त share कभी नहीं होगा/.test(doc));
  assert.ok(/Naam, phone number, email,\s+school ka naam ya pata notes mein kabhi nahi/.test(doc));
  assert.ok(/contact delete kar do/i.test(doc));
});

test('safeguarding: guardian/tutor only, no DMs, no payment ask, withdraw anytime', () => {
  assert.ok(doc.includes('Bachche sirf guardian/tutor ke saath'));
  assert.ok(doc.includes('Koi DM nahi'));
  assert.ok(/private message bilkul nahi/.test(doc));
  assert.ok(/supervised/i.test(doc));
  assert.ok(/koi payment nahi\s+maanga jaata/i.test(doc));
  assert.ok(/kids\s+kabhi payer nahi/i.test(doc));
  assert.ok(/Consent kabhi bhi wapas/.test(doc));
  assert.ok(doc.includes('"withdrew"'));
});

test('play-and-earn is explicitly ruled out, never promised', () => {
  assert.ok(doc.includes('play-and-earn bilkul nahi'));
  assert.ok(!/(tumhe|aapko|tumko) paise milenge/i.test(doc));
  assert.ok(!/earn (money|₹|rs)/i.test(doc));
  assert.ok(!/prize milega/i.test(doc));
});

test('no fake claims: no "guaranteed", no user/revenue counts above zero', () => {
  assert.ok(!/guaranteed/i.test(doc));
  assert.ok(!/guarantee/i.test(doc));
  // Any "users N" / "revenue ₹N" claim must be zero.
  for (const match of doc.matchAll(/users?\s*[:\-]?\s*([0-9][0-9,]*)/gi)) {
    assert.equal(match[1].replaceAll(',', ''), '0', `fake user count: ${match[0]}`);
  }
  for (const match of doc.matchAll(/revenue\s*[:\-]?\s*₹\s*([0-9][0-9,]*)/gi)) {
    assert.equal(match[1].replaceAll(',', ''), '0', `fake revenue: ${match[0]}`);
  }
  assert.ok(!/hazaaron|thousands of (users|creators|players)/i.test(doc));
  assert.ok(!/sabse (best|bada|popular)/i.test(doc));
});
