// Wave 23 Task 177 tests: pilot session score sheet ek-page Hindi
// printable HTML (pilot-score-sheet.html). Static contract: file
// exists, zero external URL/requests (inline CSS/JS only), Hindi
// tick-box rows docs/PILOT-SCORECARD.md ke asal gate criteria par
// (creator code C-01..C-10, publish, samay <30 min, bina madad,
// share/remix, wapas aaya, paid commitment approved path), dikkat
// free lines, phone model, consent haan/na, guardian note minors
// ke liye, sach board (users 0, pilot gate 0/10), koi fake
// naam/contact nahi, print CSS A4 ek page. Asli print bharna
// pen + printer ka kaam hai; ye tests wahi pin karte hain jo Node
// imaandari se check kar sakta hai.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const html = read('pilot-score-sheet.html');
const DEVANAGARI = /[\u0900-\u097F]/;

test('pilot-score-sheet.html exists, Hindi page, headline + exact descriptor', () => {
  assert.ok(existsSync(new URL('pilot-score-sheet.html', root)));
  assert.match(html, /<!DOCTYPE html>/i);
  assert.match(html, /<html lang="hi">/);
  assert.match(html, DEVANAGARI);
  assert.ok(html.includes('खेलुमा'), 'Kheluma name in Hindi');
  assert.ok(
    html.includes('Pilot session score sheet'),
    'score sheet headline present'
  );
  assert.ok(
    html.includes('Kheluma: make 2D games in your browser'),
    'exact descriptor present'
  );
});

test('zero external requests: koi external URL hi nahi, inline CSS/JS only', () => {
  assert.doesNotMatch(html, /https?:\/\//i, 'no external URL anywhere');
  assert.doesNotMatch(html, /\b(?:src|href)\s*=/i, 'no src/href attributes');
  assert.doesNotMatch(html, /<link\b/i, 'no stylesheet/manifest links');
  assert.doesNotMatch(html, /<img\b/i, 'no images to fetch');
  assert.doesNotMatch(html, /@import\b|url\s*\(/i, 'no CSS imports/fetches');
  assert.doesNotMatch(html, /\bfetch\s*\(|XMLHttpRequest|WebSocket/);
  assert.doesNotMatch(html, /^\s*import\s/m, 'no module import (file:// safe)');
  assert.match(html, /<style>/, 'inline CSS present');
  assert.match(html, /<script>/, 'inline JS present');
});

test('creator code C-01..C-10 tick-box, naam/contact ka khana nahi', () => {
  for (let i = 1; i <= 10; i++) {
    const code = `C-${String(i).padStart(2, '0')}`;
    assert.ok(html.includes(code), `creator code ${code} present`);
  }
  assert.ok(html.includes('Creator code'), 'creator code label');
  assert.ok(
    html.includes('नाम, फ़ोन नंबर या email मत लिखो'),
    'no personal data on the sheet'
  );
  // Tick-boxes bharpoor hain: codes + consent + gate rows.
  const ticks = (html.match(/☐/g) || []).length;
  assert.ok(ticks >= 30, `tick-boxes present (${ticks})`);
});

test('gate criteria tick rows: publish, samay <30, bina madad, share/remix, wapas, paid', () => {
  for (const s of [
    'Maker खोला और try किया',
    'लक्ष्य: 10 creators',
    'Publish हुआ',
    'share link खुला और चला',
    'आधा बना level publish नहीं गिना जाएगा',
    '30 मिनट से कम',
    'कुल',
    'लक्ष्य: 10 में से कम से कम 7',
    'बिना मदद',
    'क्या मदद दी',
    'कोई step करके दिया तो “बिना मदद” नहीं रहा',
    'Share / remix',
    'अपना link किसी को भेजा',
    'दूसरे के गेम का remix publish किया',
    'लक्ष्य: 10 में से कम से कम 3',
    'वापस आया',
    'दूसरे दिन दूसरा session',
    'लक्ष्य: 10 में से कम से कम 2',
    'Paid commitment',
    'approved payment path',
    'लक्ष्य: कम से कम 1',
    'cash या personal UPI कभी नहीं',
    'gate-2 पास?',
    'Waitlist, like या “अच्छा idea है” किसी gate में',
  ]) {
    assert.ok(html.includes(s), `gate row text: ${s}`);
  }
});

test('consent haan/na + guardian note minors ke liye', () => {
  for (const s of [
    'सहमति (consent)',
    'Pilot समझाया गया',
    'हिस्सा लेने की सहमति',
    'Recording की सहमति',
    'default ना — बिना हाँ के कोई recording नहीं',
    'Guardian note (minors के लिए)',
    '18 साल से कम',
    'guardian या tutor की मौजूदगी',
    'guardian की इजाज़त',
    'Guardian ना हो तो minor का session शुरू मत करो',
    'minor को कभी',
    'payment step मत दो',
    'सहमति ना हो तो session शुरू मत करो',
    'कभी भी, बिना वजह बताए, रुक सकता है',
  ]) {
    assert.ok(html.includes(s), `consent/guardian text: ${s}`);
  }
});

test('phone model, tareekh, session aur dikkat free lines', () => {
  for (const s of [
    'फ़ोन model',
    'Browser',
    'PC पर किया',
    'तारीख़',
    'पहला',
    'दूसरा (वापस आया)',
    'दिक्कत कहाँ आई?',
    'कहाँ अटका, क्या समझ नहीं आया, bug था या confusion',
  ]) {
    assert.ok(html.includes(s), `sheet field text: ${s}`);
  }
  const lines = (html.match(/class="line"/g) || []).length;
  assert.ok(lines >= 4, `dikkat free lines present (${lines})`);
});

test('sach board: users 0, revenue ₹0, pilot gate 0/10, no play-and-earn', () => {
  assert.ok(
    html.includes(
      'Board (ईमानदारी से): users 0 · revenue ₹0 · cost ₹0 ·'
    ),
    'exact sach board line'
  );
  assert.ok(html.includes('pilot gate 0/10'), 'pilot gate 0/10 stated');
  assert.ok(
    html.includes('अभी कोई'),
    'no pilot session completed yet, honestly stated'
  );
  assert.ok(html.includes('play-and-earn बिल्कुल नहीं'), 'not play-and-earn');
  assert.ok(html.includes('कमाई का कोई वादा नहीं'), 'no income promise');
  // No fake numbers: no non-zero user count, no rupee amount but ₹0.
  assert.doesNotMatch(html, /users [1-9]/i);
  assert.doesNotMatch(html, /₹[1-9]/);
});

test('koi fake naam/contact nahi: no email, no phone number', () => {
  assert.doesNotMatch(
    html,
    /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/,
    'no email address printed (none confirmed)'
  );
  assert.doesNotMatch(
    html,
    /(?:\+91[\s-]?)?[6-9]\d{9}\b/,
    'no Indian mobile number printed (none confirmed)'
  );
  assert.match(html, /koi fake naam ya sampark yahan nahi likha/);
});

test('print-friendly A4 one page: @page, toolbar hidden, PDF note', () => {
  assert.match(html, /@media print/);
  assert.match(html, /@page\s*\{\s*size:\s*A4/);
  assert.match(html, /\.no-print\s*\{\s*display:\s*none/);
  assert.match(html, /break-inside:\s*avoid/, 'sheet stays one page');
  assert.match(html, /id="print-btn"/);
  assert.match(html, /window\.print\(\)/);
  assert.ok(html.includes('Save as PDF'), 'PDF-ready note present');
});
