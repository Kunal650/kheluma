// Wave 27 Task 197: print-qr.html ?link= scheme check.
// Wave 26 security audit (Low): ?link= koi bhi URL ka QR bana deta
// tha. Ab sirf https:// / http:// allow; javascript:/data:/file:
// aadi reject, Hindi error, QR nahi banta (purana QR bhi saaf).
// Wave 28 Task 201: host allowlist bhi — sirf kunal650.github.io
// aur dev ke liye localhost/127.0.0.1; kisi aur host (phishing
// QR) ka link reject, trilingual error (dikhata Hindi hai).
// Function page mein inline hai (file:// par akeli file khulti
// hai), isliye test use markers se nikaal kar chalata hai, aur
// fake DOM par poori wiring bhi — asal browser/scan/print yahan
// test NAHI hota (real phone scan/print UNTESTED hai).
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

const {
  printQrLinkCheck,
  PRINT_QR_LINK_ERROR,
  PRINT_QR_HOST_ERROR,
  PRINT_QR_ALLOWED_HOSTS,
} = new Function(
  schemeCheckCode() +
    '\nreturn { printQrLinkCheck, PRINT_QR_LINK_ERROR,' +
    ' PRINT_QR_HOST_ERROR, PRINT_QR_ALLOWED_HOSTS };'
)();

test('allowed: apni site ke https/http share links (hash, query, case)', () => {
  for (const link of [
    'https://kunal650.github.io/kheluma/',
    'https://kunal650.github.io/kheluma/#g=g1.abcDEF123-_',
    'https://kunal650.github.io/kheluma/?lang=hi#g=g1.xyz',
    'HTTPS://KUNAL650.GITHUB.IO/Kheluma/',
    'http://localhost:8080/kheluma/',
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

// --- Task 201: host allowlist (phishing QR band) ---

test('allowlist exact hai: apni site + localhost + 127.0.0.1, bas', () => {
  assert.deepEqual(PRINT_QR_ALLOWED_HOSTS, [
    'kunal650.github.io',
    'localhost',
    '127.0.0.1',
  ]);
});

test('allowed host pass: apni site, localhost, 127.0.0.1 (port samet)', () => {
  for (const link of [
    'https://kunal650.github.io/kheluma/#g=g1.abc',
    'https://kunal650.github.io:443/kheluma/',
    'http://localhost/kheluma/',
    'http://localhost:8080/#g=g1.abc',
    'https://localhost:8443/kheluma/',
    'http://127.0.0.1:8080/kheluma/',
    'https://127.0.0.1/kheluma/',
    // Parser 127.1 ko 127.0.0.1 bana deta hai — sach mein loopback
    // hai, isliye pass (chhapa link dev ka hi hota hai).
    'http://127.1:8080/kheluma/',
  ]) {
    const r = printQrLinkCheck(link);
    assert.equal(r.ok, true, link);
    assert.equal(r.link, link, link);
  }
});

test('dusra host reject: phishing, subdomain trick, LAN, homograph', () => {
  for (const link of [
    'https://example.test/kheluma/',
    'https://evil.example/kheluma/#g=g1.abc',
    'https://github.io/kheluma/',
    // Subdomain tricks: naam aage/peeche jodkar apna jaisa dikhana.
    'https://kunal650.github.io.evil.com/kheluma/',
    'https://evil-kunal650.github.io/kheluma/',
    'https://kunal650github.io/kheluma/',
    'https://foo.kunal650.github.io/kheluma/',
    'https://kunal650.github.io./kheluma/',
    // Homograph: Cyrillic а — parser punycode bana deta hai.
    'https://kunаl650.github.io/kheluma/',
    // Authority mein %: decode hokar apna host banta hai, phir bhi
    // chhapa link shak-wala hai — reject.
    'https://kunal650%2egithub.io/kheluma/',
    // LAN / dev-jaisi shaklein jo allowlist mein nahi hain.
    'http://192.168.1.5:8080/#g=g1.abc',
    'http://foo.localhost:8080/kheluma/',
    'http://[::1]:8080/kheluma/',
  ]) {
    const r = printQrLinkCheck(link);
    assert.equal(r.ok, false, link);
    assert.equal(r.error, PRINT_QR_HOST_ERROR.hi, link);
    assert.equal(r.errorTri, PRINT_QR_HOST_ERROR, link);
  }
});

test('userinfo trick reject: @ ke dono taraf ki chaal', () => {
  for (const link of [
    // Asli host evil.example hai, apna naam sirf userinfo hai.
    'https://kunal650.github.io@evil.example/kheluma/',
    'https://localhost@evil.example/kheluma/',
    // Host apna hai par userinfo hai — secret leak / shak, reject.
    'https://evil.example@kunal650.github.io/kheluma/',
    'https://user:password@localhost:8080/kheluma/',
  ]) {
    assert.equal(printQrLinkCheck(link).ok, false, link);
  }
});

test('host error trilingual hai, dikhta Hindi hai, host naam ke saath', () => {
  assert.deepEqual(Object.keys(PRINT_QR_HOST_ERROR).sort(), [
    'en',
    'hi',
    'hinglish',
  ]);
  assert.match(PRINT_QR_HOST_ERROR.hi, DEVANAGARI);
  assert.ok(PRINT_QR_HOST_ERROR.hi.includes('QR नहीं बनाया गया'));
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.ok(PRINT_QR_HOST_ERROR[lang].length > 20, lang);
    assert.ok(
      PRINT_QR_HOST_ERROR[lang].includes('kunal650.github.io'),
      lang + ' mein allowed host ka naam hai'
    );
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
  els['link-input'].value = 'https://kunal650.github.io/kheluma/#g=g1.abc';
  els['link-input'].handlers.input();
  assert.match(els['qr-box'].innerHTML, /^<svg /);
});

test('check render() ke andar qrToSVG se pehle hai (har raasta covered)', () => {
  const wiring = wiringCode();
  const checkAt = wiring.indexOf('printQrLinkCheck(link)');
  const qrAt = wiring.indexOf('qrToSVG(link');
  assert.ok(checkAt >= 0 && qrAt >= 0 && checkAt < qrAt,
    'scheme+host check QR banne se pehle chalta hai');
});

test('?link= dusre host ka ho to QR nahi banta, Hindi host error', () => {
  for (const bad of [
    'https://evil.example/kheluma/#g=g1.abc',
    'https://kunal650.github.io.evil.com/kheluma/',
    'https://kunal650.github.io@evil.example/kheluma/',
  ]) {
    const els = runPage('?link=' + encodeURIComponent(bad));
    assert.equal(els['qr-box'].innerHTML, '', bad);
    assert.equal(els['printed-link'].textContent, '', bad);
    assert.equal(els.status.className, 'error', bad);
    assert.match(els.status.textContent, DEVANAGARI, bad);
  }
});

test('paste karke dusra host dalo to purana QR saaf, localhost par banta hai', () => {
  const els = runPage('');
  assert.match(els['qr-box'].innerHTML, /^<svg /, 'default QR pehle bana');
  els['link-input'].value = 'https://evil-kunal650.github.io/kheluma/';
  els['link-input'].handlers.input();
  assert.equal(els['qr-box'].innerHTML, '', 'purana QR saaf');
  assert.equal(els['printed-link'].textContent, '');
  assert.equal(els.status.className, 'error');
  assert.equal(els.status.textContent, PRINT_QR_HOST_ERROR.hi);
  // Dev raasta: localhost paste karne par QR phir banta hai.
  els['link-input'].value = 'http://localhost:8080/kheluma/#g=g1.abc';
  els['link-input'].handlers.input();
  assert.match(els['qr-box'].innerHTML, /^<svg /);
  assert.equal(
    els['printed-link'].textContent,
    'http://localhost:8080/kheluma/#g=g1.abc'
  );
});

test('?link=localhost dev link par QR banta hai', () => {
  const link = 'http://127.0.0.1:8080/kheluma/#g=g1.abc';
  const els = runPage('?link=' + encodeURIComponent(link));
  assert.match(els['qr-box'].innerHTML, /^<svg /);
  assert.equal(els['printed-link'].textContent, link);
  assert.notEqual(els.status.className, 'error');
});
