// Task 57 tests: share QR print sheet (print-qr.html).
// Static contract + functional check of the inline QR copy:
// page exists, zero external refs, Hindi text present, QR render
// wired, print CSS (A4, controls hidden), honest users-0 line, and
// the inline src/qr.js copy has not drifted from src/qr.js.
// Real print rendering needs a browser; these tests pin everything
// Node can honestly check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const html = read('print-qr.html');
const DEVANAGARI = /[\u0900-\u097F]/;

function inlineQrCode() {
  const m = html.match(
    /\/\/ ==== BEGIN INLINE COPY: src\/qr\.js[^\n]*\n([\s\S]*?)\n\/\/ ==== END INLINE COPY: src\/qr\.js ====/
  );
  assert.ok(m, 'inline copy markers present');
  return m[1];
}

test('print-qr.html exists, Hindi page, Kheluma name + descriptor', () => {
  assert.ok(existsSync(new URL('print-qr.html', root)));
  assert.match(html, /<!DOCTYPE html>/i);
  assert.match(html, /<html lang="hi">/);
  assert.match(html, /खेलुमा/);
  assert.ok(
    html.includes('Kheluma: make 2D games in your browser'),
    'exact descriptor present'
  );
});

test('zero external requests: no http(s) src/href, no link/img/fetch/import', () => {
  // Note: the QR encoder's SVG xmlns string (w3.org) is a namespace
  // identifier, never fetched; what must not exist is any attribute
  // or call that makes the browser request something.
  assert.doesNotMatch(html, /\b(?:src|href)\s*=\s*["']https?:\/\//i);
  assert.doesNotMatch(html, /\b(?:src|href)\s*=\s*["']\/\//i);
  assert.doesNotMatch(html, /<link\b/i, 'no stylesheet/manifest links');
  assert.doesNotMatch(html, /<img\b/i, 'no images to fetch');
  assert.doesNotMatch(html, /<script[^>]*\bsrc\s*=/i, 'scripts are inline');
  assert.doesNotMatch(html, /@import\b|url\(\s*["']?https?:/i);
  assert.doesNotMatch(html, /\bfetch\s*\(|XMLHttpRequest|WebSocket/);
  assert.doesNotMatch(html, /^\s*import\s/m, 'no module import (file:// safe)');
});

test('Hindi instructions + honest pilot line present', () => {
  assert.match(html, DEVANAGARI);
  for (const s of ['स्कैन करो', 'खेलो', 'बनाओ', 'कोई account नहीं']) {
    assert.ok(html.includes(s), `Hindi text: ${s}`);
  }
  assert.ok(html.includes('users 0'), 'honest users 0 line');
  assert.ok(html.includes('pilot'), 'pilot honesty');
  assert.ok(html.includes('play-and-earn'), 'not play-and-earn');
});

test('QR render wired: paste input -> qrToSVG -> box, print button', () => {
  assert.match(html, /id="link-input"/);
  assert.match(html, /id="qr-box"/);
  assert.match(html, /id="printed-link"/);
  assert.match(html, /id="print-btn"/);
  assert.match(html, /qrToSVG\(link/);
  assert.match(html, /addEventListener\('input', render\)/);
  assert.match(html, /window\.print\(\)/);
  // Pasted link is shown via textContent, never injected as HTML.
  assert.match(html, /printed\.textContent = link/);
  // Default link so the sheet is printable before any paste.
  assert.ok(html.includes('https://kunal650.github.io/kheluma/'));
});

test('print-friendly A4 sheet: @page, big QR, controls hidden in print', () => {
  assert.match(html, /@media print/);
  assert.match(html, /@page\s*\{\s*size:\s*A4/);
  assert.match(html, /\.no-print\s*\{\s*display:\s*none/);
  assert.match(html, /#qr-box\s*\{\s*width:\s*110mm/);
});

test('inline QR copy matches src/qr.js exactly (export keywords aside)', () => {
  const src = read('src/qr.js').replace(/^export /gm, '').trim();
  assert.equal(
    inlineQrCode().trim(),
    src,
    'inline copy drifted from src/qr.js — re-inline it into print-qr.html'
  );
  // The choice (inline over module import, for file://) is justified
  // in the page itself.
  assert.match(html, /file:\/\//);
});

test('inline QR code actually renders a QR (functional, offline)', () => {
  const make = new Function(
    inlineQrCode() + '\nreturn { encodeQR, qrToSVG, QR_MAX_PAYLOAD_BYTES };'
  );
  const { qrToSVG, QR_MAX_PAYLOAD_BYTES } = make();
  const r = qrToSVG('https://kunal650.github.io/kheluma/', { scale: 10, border: 4 });
  assert.equal(r.ok, true);
  assert.match(r.svg, /^<svg /);
  assert.match(r.svg, /<path d="M/);
  assert.ok(r.version >= 1 && r.payloadBytes > 0);
  // Over-cap link gives the named honest error, not a broken QR.
  const tooBig = qrToSVG('x'.repeat(QR_MAX_PAYLOAD_BYTES + 1));
  assert.equal(tooBig.ok, false);
  assert.equal(tooBig.error.code, 'QR_TOO_LARGE');
});
