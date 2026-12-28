// Wave 22 Task 173: pilot session recording consent form, Hindi
// (docs/PILOT-RECORDING-CONSENT-HINDI.md).
// Run: node --test test/recording-consent.test.js
//
// Printable haan/na form filled before a pilot session. These tests
// pin the safeguarding wording: separate haan/na for recording /
// screen / photo, guardian consent for minors, refusal still gets
// the session, where data stays, delete request, signature/date
// fields, and the "ye legal advice nahi" note. They also reject
// fake contacts and legal/earning claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/PILOT-RECORDING-CONSENT-HINDI.md', import.meta.url);

test('recording-consent doc exists', () => {
  assert.ok(existsSync(docUrl), 'docs/PILOT-RECORDING-CONSENT-HINDI.md missing');
});

const doc = readFileSync(docUrl, 'utf8');

test('doc has descriptor and honest board (users 0, revenue ₹0)', () => {
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('खेलुमा — ब्राउज़र में 2D गेम बनाओ'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
});

test('doc links consent notes, runbook and checklist instead of duplicating them', () => {
  assert.ok(doc.includes('docs/PILOT-CONSENT-NOTES-HINDI.md'));
  assert.ok(doc.includes('docs/PILOT-RUNBOOK.md'));
  assert.ok(doc.includes('docs/TUTOR-CHECKLIST.md'));
});

test('doc is a printable form with the key sections', () => {
  assert.ok(/printable/.test(doc));
  assert.ok(/print करो/.test(doc));
  const sections = [
    /session की जानकारी/i,
    /पहले ये समझ लो/,
    /अलग-अलग हाँ\/ना/,
    /data कहाँ रहेगा/i,
    /delete करवाना हो या हाँ वापस/i,
    /बच्चों के लिए — guardian की इजाज़त/,
    /हस्ताक्षर और तारीख़/,
  ];
  for (const pattern of sections) {
    assert.ok(pattern.test(doc), `missing section matching ${pattern}`);
  }
});

test('separate haan/na for screen, voice, face and photo', () => {
  for (const item of [
    'Screen recording',
    'आवाज़ (voice) recording',
    'चेहरा / video recording',
    'Photo खींचना',
    'Photo share करना',
    'Screenshot share करना',
    'Game link share करना',
    'बात/quote share करना',
  ]) {
    assert.ok(doc.includes(item), `missing haan/na item ${item}`);
  }
  // Each item row carries its own haan and na checkbox.
  const rows = doc.split('\n').filter((line) => line.startsWith('| ') && line.includes('☐'));
  assert.ok(rows.length >= 8, `expected >=8 tick rows, got ${rows.length}`);
  for (const row of rows) {
    assert.ok(row.includes('☐ हाँ') && row.includes('☐ ना'), `row lacks haan/na: ${row}`);
  }
  // One haan is not another's haan; blank means na; silence is not consent.
  assert.ok(doc.includes('एक की हाँ का मतलब बाक़ी की'));
  assert.ok(/खाली छूट जाए तो उसका मतलब ना है/.test(doc));
  assert.ok(doc.includes('चुप्पी हाँ नहीं'));
  assert.ok(doc.includes('नाम और चेहरा optional हैं'));
});

test('refusal still gets the session, recording optional, stop anytime', () => {
  assert.ok(doc.includes('Recording पूरी तरह optional है'));
  assert.ok(doc.includes('मना करने पर session फिर भी होगा'));
  assert.ok(/मना करना भी एक पूरा\s+जवाब है/.test(doc));
  assert.ok(/कोई सवाल नहीं पूछा जाएगा/.test(doc));
  assert.ok(/recording बंद करो/.test(doc));
  assert.ok(/तुरंत\s+बंद/.test(doc));
  assert.ok(/छुपकर recording कभी नहीं/.test(doc));
});

test('data where it stays: private folder, no public upload, 30-day delete', () => {
  assert.ok(/private folder/.test(doc));
  assert.ok(/public upload नहीं/.test(doc));
  assert.ok(/social media पर नहीं/.test(doc));
  assert.ok(/बिना\s+इजाज़त share कभी नहीं होगा/.test(doc));
  assert.ok(/30 दिन\s+के अंदर recording delete/.test(doc));
  // Filled form never goes into the repo; code name, no personal data in notes.
  assert.ok(/repo में upload नहीं होगा/.test(doc));
  assert.ok(/code नाम/.test(doc));
  assert.ok(/phone number, email/.test(doc));
});

test('delete request: anytime, no reason needed, blank contact filled by tutor', () => {
  assert.ok(/कभी भी, बिना वजह बताए/.test(doc));
  assert.ok(/तुरंत delete/.test(doc));
  assert.ok(/हाँ वापस लेने पर/.test(doc));
  assert.ok(doc.includes('Delete के लिए किससे कहें'));
  assert.ok(doc.includes('Recording delete करने की तारीख़:'));
  assert.ok(doc.includes('Recording असल में delete हुई:'));
});

test('guardian consent for minors, no DM, guardian refusal keeps session', () => {
  assert.ok(doc.includes('18 साल से कम'));
  assert.ok(/guardian या tutor की\s+मौजूदगी/.test(doc));
  assert.ok(/इजाज़त\s+guardian\/tutor से ली जाएगी/.test(doc));
  assert.ok(doc.includes('बच्चे की अकेली हाँ काफ़ी नहीं'));
  assert.ok(/Guardian मना करें तो recording\/photo नहीं होगा/.test(doc));
  assert.ok(/session फिर\s+भी होगा/.test(doc));
  assert.ok(/कोई DM या\s+private message नहीं/.test(doc));
  assert.ok(/supervised/.test(doc));
  assert.ok(doc.includes('Guardian मौजूद हैं?'));
  assert.ok(doc.includes('बच्चे से रिश्ता:'));
});

test('signature and date fields for creator, guardian and tutor', () => {
  assert.ok(doc.includes('Creator के हस्ताक्षर/निशान:'));
  assert.ok(doc.includes('Guardian के हस्ताक्षर'));
  assert.ok(doc.includes('Tutor के हस्ताक्षर:'));
  const dateFields = doc.match(/तारीख़: ____-__-__/g) ?? [];
  assert.ok(dateFields.length >= 4, `expected >=4 date fields, got ${dateFields.length}`);
  // Real name is not required to sign.
  assert.ok(/असली नाम ज़रूरी नहीं/.test(doc));
});

test('not legal advice note, no legal claim', () => {
  assert.ok(doc.includes('ye legal advice nahi hai'));
  assert.ok(doc.includes('ये कानूनी सलाह'));
  assert.ok(doc.includes('कोई कानूनी दावा नहीं'));
});

test('no fake contact: no phone, email or URL baked into the form', () => {
  assert.ok(!/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(doc), 'email found');
  assert.ok(!/(\+91[\s-]?)?[6-9]\d{9}\b/.test(doc), 'phone number found');
  assert.ok(!/https?:\/\//.test(doc), 'URL found');
  // Contact is a blank the tutor fills before the session.
  assert.ok(/session से पहले tutor भरेगा/.test(doc));
  assert.ok(/fake\) contact कभी मत लिखो/.test(doc));
});

test('play-and-earn ruled out, no payment ask, no fake claims', () => {
  assert.ok(doc.includes('play-and-earn बिल्कुल नहीं'));
  assert.ok(/कोई payment नहीं माँगा\s+जाएगा/.test(doc));
  assert.ok(!/(तुम्हें|आपको) पैसे मिलेंगे/.test(doc));
  assert.ok(!/earn (money|₹|rs)/i.test(doc));
  assert.ok(!/guarantee/i.test(doc));
  for (const match of doc.matchAll(/users?\s*[:\-]?\s*([0-9][0-9,]*)/gi)) {
    assert.equal(match[1].replaceAll(',', ''), '0', `fake user count: ${match[0]}`);
  }
  for (const match of doc.matchAll(/revenue\s*[:\-]?\s*₹\s*([0-9][0-9,]*)/gi)) {
    assert.equal(match[1].replaceAll(',', ''), '0', `fake revenue: ${match[0]}`);
  }
});
