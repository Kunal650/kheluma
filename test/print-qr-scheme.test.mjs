// Wave 27 Task 197: print-qr.html ?link= scheme check.
// Wave 26 security audit (Low): ?link= koi bhi URL ka QR bana deta
// tha. Ab sirf https:// / http:// allow; javascript:/data:/file:
// aadi reject, Hindi error, QR nahi banta (purana QR bhi saaf).
// Function page mein inline hai (file:// par akeli file khulti
// hai), isliye test use markers se nikaal kar chalata hai, aur
// fake DOM par poori wiring bhi — asal browser/print yahan test
// NAHI hota (real phone/print UNTESTED hai).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('print-qr.html', root), 'utf8');
const DEVANAGARI = /[\u0900-\u097F]/;

function schemeCheckCode() {
  const m = html.match(
    /\/\/ ==== BEGIN print-qr link scheme check[^\n]*\n([\s\S]*?)\n\/\/ ==== END print-qr link scheme check ====/
  );
  assert.ok(m, 'scheme check markers present in print-qr.html');
  return m[1];
}

const { printQrLinkCheck, PRINT_QR_LINK_ERROR } = new Function(
  schemeCheckCode() + '\nreturn { printQrLinkCheck, PRINT_QR_LINK_ERROR };'
)();

test('allowed: https/http share links (hash, query, port, LAN, case)', () => {
  for (const link of [
    'https://kunal650.github.io/kheluma/',
    'https://kunal650.github.io/kheluma/#g=g1.abcDEF123-_',
    'https://example.test/play?lang=hi#g=g1.xyz',
    'HTTPS://EXAMPLE.TEST/Kheluma/',
    'http://localhost:8080/kheluma/',
    'http://192.168.1.5:8080/#g=g1.abc',
    '  https://kunal650.github.io/kheluma/  ',
  ]) {
    const r = printQrLinkCheck(link);
    assert.equal(r.ok, true, link);
    assert.equal(r.link, link.trim(), link);
  }
});

test('blocked: script/data/file/other schemes, Hindi error', () => {
  for (const link of [
    'javascript:alert(1)',
    'JaVaScRiPt:alert(document.cookie)',
    'java\tscript:alert(1)',
    'java\nscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==',
    'file:///etc/passwd',
    'file:///home/user/secret.html',
    'vbscript:msgbox(1)',
    'blob:https://example.test/1234',
    'ftp://example.test/game',
    'intent://scan/#Intent;scheme=zxing;end',
    'tel:+910000000000',
    'mailto:kisi@example.test',
  ]) {
    const r = printQrLinkCheck(link);
    assert.equal(r.ok, false, link);
    assert.equal(r.error, PRINT_QR_LINK_ERROR, link);
  }
  assert.match(PRINT_QR_LINK_ERROR, DEVANAGARI, 'error Hindi (Devanagari) hai');
  assert.ok(PRINT_QR_LINK_ERROR.includes('https://'));
  assert.ok(PRINT_QR_LINK_ERROR.includes('QR नहीं बनाया गया'));
});

test('blocked: bina scheme, protocol-relative, aadhi shaklein, userinfo', () => {
  for (const link of [
    '//evil.example/kheluma/',
    '/kheluma/',
    'kheluma/index.html',
    'kunal650.github.io/kheluma/',
    'https:evil.example',
    'https:/\\evil.example',
    'https:\\\\evil.example',
    'https://',
    'https://exa mple.test/',
    'https://user:password@example.test/kheluma/',
    'https://kunal650.github.io@evil.example/kheluma/',
    '',
    '   ',
  ]) {
    assert.equal(printQrLinkCheck(link).ok, false, JSON.stringify(link));
  }
  for (const bad of [null, undefined, 42, {}, []]) {
    assert.equal(printQrLinkCheck(bad).ok, false, String(bad));
  }
});

// --- Poori wiring fake DOM par: ?link= aur paste, dono raaste ---

function inlineQrCode() {
  const m = html.match(
    /\/\/ ==== BEGIN INLINE COPY: src\/qr\.js[^\n]*\n([\s\S]*?)\n\/\/ ==== END INLINE COPY: src\/qr\.js ====/
  );
  assert.ok(m, 'inline QR markers present');
  return m[1];
}

function wiringCode() {
  const m = html.match(
    /<script>\n(\/\/ Print-sheet wiring[\s\S]*?)\n<\/script>/
  );
  assert.ok(m, 'wiring script present');
  return m[1];
}

function runPage(search) {
  const els = {
    'link-input': {
      value: 'https://kunal650.github.io/kheluma/',
      handlers: {},
      addEventListener(ev, fn) { this.handlers[ev] = fn; },
    },
    'qr-box': { innerHTML: '' },
    'printed-link': { textContent: '' },
    status: { textContent: '', className: '' },
    'print-btn': { addEventListener() {} },
  };
  const document = { getElementById: (id) => els[id] };
  const window = { location: { search }, print() {} };
  new Function(
    'document', 'window',
    schemeCheckCode() + '\n' + inlineQrCode() + '\n' + wiringCode()
  )(document, window);
  return els;
}

test('?link=javascript:... par QR nahi banta, Hindi error dikhta hai', () => {
  const els = runPage('?link=' + encodeURIComponent('javascript:alert(1)'));
  assert.equal(els['qr-box'].innerHTML, '', 'koi QR nahi');
  assert.equal(els['printed-link'].textContent, '', 'sheet par link nahi');
  assert.equal(els.status.className, 'error');
  assert.match(els.status.textContent, DEVANAGARI);
});

test('?link=data:/file: par bhi QR nahi banta', () => {
  for (const bad of [
    'data:text/html,<script>alert(1)</script>',
    'file:///etc/passwd',
  ]) {
    const els = runPage('?link=' + encodeURIComponent(bad));
    assert.equal(els['qr-box'].innerHTML, '', bad);
    assert.equal(els['printed-link'].textContent, '', bad);
    assert.equal(els.status.className, 'error', bad);
  }
});

test('?link=https share link par QR banta hai, link sheet par dikhta hai', () => {
  const link = 'https://kunal650.github.io/kheluma/#g=g1.abc';
  const els = runPage('?link=' + encodeURIComponent(link));
  assert.match(els['qr-box'].innerHTML, /^<svg /);
  assert.equal(els['printed-link'].textContent, link);
  assert.notEqual(els.status.className, 'error');
});

test('paste karke galat scheme dalo to purana QR bhi saaf ho jata hai', () => {
  const els = runPage('');
  assert.match(els['qr-box'].innerHTML, /^<svg /, 'default QR pehle bana');
  els['link-input'].value = 'javascript:alert(1)';
  els['link-input'].handlers.input();
  assert.equal(els['qr-box'].innerHTML, '', 'purana QR saaf');
  assert.equal(els['printed-link'].textContent, '');
  assert.equal(els.status.className, 'error');
  assert.match(els.status.textContent, DEVANAGARI);
  // Aur sahi link wapas paste karne par QR phir banta hai.
  els['link-input'].value = 'http://192.168.1.5:8080/#g=g1.abc';
  els['link-input'].handlers.input();
  assert.match(els['qr-box'].innerHTML, /^<svg /);
});

test('check render() ke andar qrToSVG se pehle hai (har raasta covered)', () => {
  const wiring = wiringCode();
  const checkAt = wiring.indexOf('printQrLinkCheck(link)');
  const qrAt = wiring.indexOf('qrToSVG(link');
  assert.ok(checkAt >= 0 && qrAt >= 0 && checkAt < qrAt,
    'scheme check QR banne se pehle chalta hai');
});
