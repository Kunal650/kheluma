// Wave 18 Task 152 tests: pilot 1-page Hindi poster (poster.html).
// Static contract + QR drift guard: page exists, zero external refs,
// Hindi headline + "Kheluma kya hai", embedded static QR SVG exactly
// matches src/qr.js encoder output for the fixed pilot link, print
// CSS (A4, one page, toolbar hidden), honest users-0 pilot line,
// not play-and-earn, guardian/tutor note. Real print/scan needs a
// browser + phone; these tests pin everything Node can honestly check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { qrToSVG } from '../src/qr.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const html = read('poster.html');
const DEVANAGARI = /[\u0900-\u097F]/;
const PILOT_LINK = 'https://kunal650.github.io/kheluma/';

test('poster.html exists, Hindi page, headline + exact descriptor', () => {
  assert.ok(existsSync(new URL('poster.html', root)));
  assert.match(html, /<!DOCTYPE html>/i);
  assert.match(html, /<html lang="hi">/);
  assert.match(html, DEVANAGARI);
  assert.ok(html.includes('खेलुमा'), 'Kheluma name in Hindi');
  assert.ok(
    html.includes('अपना 2D गेम खुद बनाओ'),
    'Hindi headline present'
  );
  assert.ok(
    html.includes('Kheluma: make 2D games in your browser'),
    'exact descriptor present'
  );
});

test('zero external requests: no http(s) src/href, no link/img/fetch/import', () => {
  // Note: the QR SVG xmlns string (w3.org) is a namespace identifier,
  // never fetched, and the pilot URL under the QR is printed text,
  // not a link; what must not exist is any attribute or call that
  // makes the browser request something.
  assert.doesNotMatch(html, /\b(?:src|href)\s*=\s*["']https?:\/\//i);
  assert.doesNotMatch(html, /\b(?:src|href)\s*=\s*["']\/\//i);
  assert.doesNotMatch(html, /<link\b/i, 'no stylesheet/manifest links');
  assert.doesNotMatch(html, /<img\b/i, 'no images to fetch');
  assert.doesNotMatch(html, /<script[^>]*\bsrc\s*=/i, 'scripts are inline');
  assert.doesNotMatch(html, /@import\b|url\(\s*["']?https?:/i);
  assert.doesNotMatch(html, /\bfetch\s*\(|XMLHttpRequest|WebSocket/);
  assert.doesNotMatch(html, /^\s*import\s/m, 'no module import (file:// safe)');
});

test('Kheluma kya hai + Hindi steps present', () => {
  for (const s of [
    'खेलुमा क्या है?',
    'कोई app download नहीं',
    'कोई account नहीं',
    'स्कैन करो',
    'खेलो',
    'बनाओ और भेजो',
    'remix',
    'पहली बार खोलने के लिए',
  ]) {
    assert.ok(html.includes(s), `Hindi poster text: ${s}`);
  }
});

test('embedded QR SVG exactly matches src/qr.js encoder output', () => {
  const expected = qrToSVG(PILOT_LINK, {
    scale: 10,
    border: 4,
    label: 'QR कोड — फ़ोन कैमरे से स्कैन करके खेलुमा खोलो',
  });
  assert.equal(expected.ok, true);
  assert.ok(
    html.includes(expected.svg),
    'static QR drifted from src/qr.js — regenerate it into poster.html'
  );
  assert.match(html, /id="qr-box"/);
  // Printed URL under the QR, for phones that cannot scan.
  assert.ok(html.includes(PILOT_LINK), 'pilot link printed as text');
  // The static-SVG choice (vs JS render) is justified in the page.
  assert.match(html, /STATIC SVG/);
});

test('honest pilot line: users 0, pilot test, no play-and-earn', () => {
  assert.ok(html.includes('users 0'), 'honest users 0 line');
  assert.ok(html.includes('revenue ₹0'), 'honest revenue ₹0 line');
  assert.ok(html.includes('pilot test'), 'pilot test stated');
  assert.ok(html.includes('play-and-earn बिल्कुल नहीं'), 'not play-and-earn');
  assert.ok(
    html.includes('कमाई का कोई वादा नहीं'),
    'no income promise in Hindi'
  );
  assert.ok(
    html.includes('कोई payment नहीं'),
    'no payment asked in pilot'
  );
  // No fake numbers: no non-zero user count, no rupee amount but ₹0.
  assert.doesNotMatch(html, /users [1-9]/);
  assert.doesNotMatch(html, /₹[1-9]/);
});

test('guardian/tutor note + child safety line present', () => {
  assert.ok(html.includes('guardian/tutor'), 'guardian/tutor note');
  assert.ok(html.includes('18 साल से कम'), 'under-18 line');
  assert.ok(
    html.includes('phone number कभी मत डालो'),
    'no personal details in game/share link'
  );
});

test('print-friendly A4 one page: @page, big QR, toolbar hidden', () => {
  assert.match(html, /@media print/);
  assert.match(html, /@page\s*\{\s*size:\s*A4/);
  assert.match(html, /\.no-print\s*\{\s*display:\s*none/);
  assert.match(html, /#qr-box\s*\{\s*width:\s*92mm/);
  assert.match(html, /break-inside:\s*avoid/, 'poster stays one page');
  assert.match(html, /id="print-btn"/);
  assert.match(html, /window\.print\(\)/);
});
