// Wave 20 Task 163 tests: pilot invite ek-page Hindi PDF-ready
// HTML (pilot-invite.html). Static contract + QR drift guard:
// file exists, zero external refs (site link sirf printed text me
// allowed, src/href kabhi nahi), Hindi key strings (kya hai,
// 30-minute free session, kya milega, safeguarding, generic
// sampark — koi fake email/phone nahi), sach board strings
// (users 0, revenue ₹0, early prototype), print CSS A4 ek page,
// embedded static QR SVG exactly matches src/qr.js encoder output
// for the fixed site link. Real print/scan/PDF needs a browser +
// phone; these tests pin everything Node can honestly check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { qrToSVG } from '../src/qr.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const html = read('pilot-invite.html');
const DEVANAGARI = /[\u0900-\u097F]/;
const SITE_LINK = 'https://kunal650.github.io/kheluma/';

test('pilot-invite.html exists, Hindi page, headline + exact descriptor', () => {
  assert.ok(existsSync(new URL('pilot-invite.html', root)));
  assert.match(html, /<!DOCTYPE html>/i);
  assert.match(html, /<html lang="hi">/);
  assert.match(html, DEVANAGARI);
  assert.ok(html.includes('खेलुमा'), 'Kheluma name in Hindi');
  assert.ok(
    html.includes('30 मिनट का free pilot session'),
    'Hindi invite headline present'
  );
  assert.ok(
    html.includes('Kheluma: make 2D games in your browser'),
    'exact descriptor present'
  );
});

test('zero external requests: no http(s) src/href, no link/img/fetch/import', () => {
  // Note: QR SVG xmlns string (w3.org) namespace identifier hai,
  // kabhi fetch nahi hota, aur site URL QR ke neeche printed text
  // hai, link nahi; jo nahi hona chahiye wo hai koi attribute ya
  // call jo browser se kuch request karwaye.
  assert.doesNotMatch(html, /\b(?:src|href)\s*=\s*["']https?:\/\//i);
  assert.doesNotMatch(html, /\b(?:src|href)\s*=\s*["']\/\//i);
  assert.doesNotMatch(html, /<link\b/i, 'no stylesheet/manifest links');
  assert.doesNotMatch(html, /<img\b/i, 'no images to fetch');
  assert.doesNotMatch(html, /<script[^>]*\bsrc\s*=/i, 'scripts are inline');
  assert.doesNotMatch(html, /@import\b|url\(\s*["']?https?:/i);
  assert.doesNotMatch(html, /\bfetch\s*\(|XMLHttpRequest|WebSocket/);
  assert.doesNotMatch(html, /^\s*import\s/m, 'no module import (file:// safe)');
  // Site link text me allowed hai, par sirf wahi ek http URL —
  // xmlns namespace ko chhodkar koi aur bahari URL nahi.
  const urls = html.match(/https?:\/\/[^\s"'<]+/g) || [];
  for (const u of urls) {
    assert.ok(
      u === SITE_LINK || u.startsWith('http://www.w3.org/2000/svg'),
      `unexpected external URL in invite: ${u}`
    );
  }
});

test('Hindi key strings: kya hai, session, kya milega, sampark', () => {
  for (const s of [
    'प्रिय tutor / creator',
    'खेलुमा क्या है?',
    'कोई app download नहीं',
    'कोई account नहीं',
    'remix',
    '30-minute free pilot session कैसा होगा?',
    'खेलो (5 मिनट)',
    'बनाओ (15 मिनट)',
    'भेजो (5 मिनट)',
    'बताओ (5 मिनट)',
    'बिल्कुल free',
    'आपको क्या मिलेगा?',
    'अपना बनाया गेम और उसका share link',
    'सम्पर्क:',
    'pilot session के लिए',
    'Kunal से बात करें',
  ]) {
    assert.ok(html.includes(s), `Hindi invite text: ${s}`);
  }
});

test('safeguarding: bachche guardian/tutor ke saath, consent, no personal details', () => {
  for (const s of [
    'Safeguarding',
    'बच्चे सिर्फ़',
    'guardian या tutor की मौजूदगी',
    '18 साल से कम',
    'guardian/tutor की इजाज़त',
    'बिना इजाज़त',
    'phone number कभी मत डालो',
    'बच्चे कभी payer नहीं होते',
    'कभी भी रुक सकता है',
  ]) {
    assert.ok(html.includes(s), `safeguarding text: ${s}`);
  }
});

test('sach board: users 0, revenue ₹0, early prototype, no play-and-earn', () => {
  assert.ok(
    html.includes('Board (ईमानदारी से): users 0 · revenue ₹0 · cost ₹0 · open source'),
    'exact sach board line'
  );
  assert.ok(html.includes('शुरुआती prototype'), 'early prototype in Hindi');
  assert.ok(html.includes('early prototype'), 'early prototype stated');
  assert.ok(html.includes('play-and-earn बिल्कुल नहीं'), 'not play-and-earn');
  assert.ok(html.includes('कमाई का कोई वादा नहीं'), 'no income promise');
  assert.ok(html.includes('कोई payment नहीं'), 'no payment asked in pilot');
  // No fake numbers: no non-zero user count, no rupee amount but ₹0.
  assert.doesNotMatch(html, /users [1-9]/i);
  assert.doesNotMatch(html, /₹[1-9]/);
});

test('sampark generic hai: koi fake email/phone nahi', () => {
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
  assert.match(html, /koi fake sampark nahi likha/);
});

test('embedded QR SVG exactly matches src/qr.js encoder output', () => {
  const expected = qrToSVG(SITE_LINK, {
    scale: 10,
    border: 4,
    label: 'QR कोड — फ़ोन कैमरे से स्कैन करके खेलुमा खोलो',
  });
  assert.equal(expected.ok, true);
  assert.ok(
    html.includes(expected.svg),
    'static QR drifted from src/qr.js — regenerate it into pilot-invite.html'
  );
  assert.match(html, /id="qr-box"/);
  // Printed URL under the QR, for phones that cannot scan.
  assert.ok(html.includes(SITE_LINK), 'site link printed as text');
  assert.match(html, /STATIC SVG/);
});

test('print-friendly A4 one page: @page, toolbar hidden, PDF note', () => {
  assert.match(html, /@media print/);
  assert.match(html, /@page\s*\{\s*size:\s*A4/);
  assert.match(html, /\.no-print\s*\{\s*display:\s*none/);
  assert.match(html, /break-inside:\s*avoid/, 'invite stays one page');
  assert.match(html, /id="print-btn"/);
  assert.match(html, /window\.print\(\)/);
  assert.ok(html.includes('Save as PDF'), 'PDF-ready note present');
});
