// Wave 19 Task 157 tests: poster QR independent decode verify
// (tools/verify-poster-qr.mjs) + Hindi phone-scan doc honesty.
// Decoder src/qr.js import nahi karta — ye tests usi ko pin karte
// hain: asli poster decode hokar expected URL de, encoder se bane
// doosre QR (multi-block, Hindi UTF-8) bhi decode hon, kharab QR
// FAIL ho (PASS kabhi na mile), aur docs mein phone scan UNTESTED
// sach likha rahe jab tak asal phone scan na ho.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import {
  EXPECTED_POSTER_URL,
  parsePosterQrSvg,
  decodeQrModules,
  verifyPosterQr,
} from '../tools/verify-poster-qr.mjs';
import { qrToSVG } from '../src/qr.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const posterHtml = read('poster.html');
const DEVANAGARI = /[\u0900-\u097F]/;

// Encoder se bana QR poster-jaisi HTML mein lapeto (roundtrip ke liye;
// asli poster ka decode upar wale test mein bina encoder ke hota hai).
function wrapQr(text) {
  const made = qrToSVG(text, { scale: 10, border: 4 });
  assert.equal(made.ok, true, `encoder fail: ${text.slice(0, 40)}`);
  return {
    version: made.version,
    html:
      `<div id="qr-box">${made.svg}</div>` +
      `<p class="printed-link">${text}</p>`,
  };
}

test('asli poster QR decode hokar expected URL se exact match karta hai', () => {
  const r = verifyPosterQr(posterHtml);
  assert.deepEqual(r.errors, []);
  assert.equal(r.ok, true);
  assert.equal(r.decoded, EXPECTED_POSTER_URL);
  assert.equal(r.expected, 'https://kunal650.github.io/kheluma/');
  assert.equal(r.printedLink, EXPECTED_POSTER_URL);
  assert.equal(r.version, 3);
  assert.equal(r.size, 29);
  assert.equal(r.ecLevel, 'M');
  assert.equal(r.formatCopiesOk, 2, 'format info dono copies BCH-ok');
  assert.equal(r.rsOk, true, 'Reed-Solomon syndrome sab zero');
  assert.equal(r.paddingOk, true);
  assert.equal(r.remainderOk, true);
  assert.equal(r.byteLength, 35);
});

test('decoder encoder par nirbhar nahi: tool src/qr.js import nahi karta', () => {
  const tool = read('tools/verify-poster-qr.mjs');
  assert.doesNotMatch(tool, /from\s+["'][^"']*src\/qr\.js["']/);
  assert.doesNotMatch(tool, /import\s*\(/);
  // Zero-dep: sirf node: builtins.
  for (const m of tool.matchAll(/from\s+["']([^"']+)["']/g)) {
    assert.ok(m[1].startsWith('node:'), `non-builtin import: ${m[1]}`);
  }
});

test('roundtrip: chhota, multi-block lamba aur Hindi text decode hota hai', () => {
  const cases = [
    'https://kunal650.github.io/kheluma/',
    // ~240 bytes: version 10+ / kai blocks, de-interleave asal mein
    // exercise hota hai (poster khud sirf 1 block hai).
    'https://kunal650.github.io/kheluma/#g=' + 'Ab3-_x'.repeat(40),
    'खेलुमा — अपना गेम बनाओ',
  ];
  for (const text of cases) {
    const { html, version } = wrapQr(text);
    const r = verifyPosterQr(html, text);
    assert.deepEqual(r.errors, [], `decode fail: ${text.slice(0, 40)}`);
    assert.equal(r.decoded, text);
    assert.equal(r.version, version);
    assert.equal(r.rsOk, true);
  }
  const big = verifyPosterQr(wrapQr(cases[1]).html, cases[1]);
  assert.ok(big.blockCount > 1, `multi-block hona chahiye, mila ${big.blockCount}`);
});

test('kharab QR FAIL hota hai: ek module hatane par RS pakadta hai', () => {
  const segments = posterHtml.match(/M\d+ \d+h10v10h-10z/g);
  assert.ok(segments.length > 100);
  const corrupt = posterHtml.replace(segments[Math.floor(segments.length / 2)], '');
  const r = verifyPosterQr(corrupt);
  assert.equal(r.ok, false);
  assert.equal(r.rsOk, false, 'Reed-Solomon syndrome zero nahi hona chahiye');
  assert.notEqual(r.decoded, EXPECTED_POSTER_URL);
  assert.ok(r.errors.length >= 1);
});

test('galat expected URL par FAIL, decoded phir bhi sahi dikhta hai', () => {
  const r = verifyPosterQr(posterHtml, 'https://example.com/');
  assert.equal(r.ok, false);
  assert.equal(r.decoded, EXPECTED_POSTER_URL);
  assert.ok(r.errors.some((e) => e.includes('match nahi karta')));
});

test('garbage / qr-box gayab: throw nahi, named error ke saath FAIL', () => {
  for (const bad of ['', '<html><body>koi QR nahi</body></html>', null]) {
    const r = verifyPosterQr(bad);
    assert.equal(r.ok, false);
    assert.ok(r.errors[0].includes('QR_BOX_NOT_FOUND'), r.errors[0]);
  }
  assert.throws(
    () => parsePosterQrSvg('<div id="qr-box">khaali</div>'),
    (err) => err.code === 'QR_SVG_NOT_FOUND'
  );
});

test('CLI: asli poster PASS exit 0, galat --expect FAIL exit 1', () => {
  const toolPath = new URL('tools/verify-poster-qr.mjs', root).pathname;
  const pass = spawnSync(process.execPath, [toolPath], { encoding: 'utf8' });
  assert.equal(pass.status, 0, pass.stderr);
  assert.match(pass.stdout, /PASS: poster QR decode/);
  assert.ok(pass.stdout.includes(EXPECTED_POSTER_URL));
  assert.match(pass.stdout, /UNTESTED/, 'CLI phone scan UNTESTED sach kehta hai');

  const failRun = spawnSync(
    process.execPath,
    [toolPath, '--expect', 'https://example.com/'],
    { encoding: 'utf8' }
  );
  assert.equal(failRun.status, 1);
  assert.match(failRun.stdout, /FAIL:/);
});

test('docs: Hindi phone-scan steps + UNTESTED sach, jhootha PASS nahi', () => {
  const doc = read('docs/POSTER-QR-SCAN-TEST-HINDI.md');
  assert.match(doc, DEVANAGARI);
  assert.ok(doc.includes('UNTESTED'), 'phone scan UNTESTED likha hai');
  assert.ok(
    doc.includes('असली फ़ोन कैमरे से'),
    'asal phone scan ki baat saaf hai'
  );
  assert.ok(doc.includes(EXPECTED_POSTER_URL), 'expected URL doc mein hai');
  assert.ok(
    doc.includes('node tools/verify-poster-qr.mjs'),
    'software check ka command doc mein hai'
  );
  // Steps ke zaroori hisse: print, doori, preview pehle padho, table.
  for (const s of ['A4', '100%', '20–30 cm', 'preview', 'quiet zone']) {
    assert.ok(doc.includes(s), `doc step hissa: ${s}`);
  }
  // Natiija table ki har jaanch abhi UNTESTED hai (koi bhari PASS row nahi).
  const rows = doc.match(/^\| .* \| — \| — \| UNTESTED \|/gm) ?? [];
  assert.ok(rows.length >= 5, `UNTESTED rows: ${rows.length}`);
  // Honest pilot line, play-and-earn nahi.
  assert.ok(doc.includes('users 0'));
  assert.ok(doc.includes('revenue ₹0'));
  assert.ok(doc.includes('play-and-earn बिल्कुल नहीं'));
  // Phone scan ko PASS kehne wala koi daava nahi.
  assert.doesNotMatch(doc, /फ़ोन (?:से )?स्कैन (?:PASS|पास) (?:हो गया|है)/);
  assert.doesNotMatch(doc, /users [1-9]|₹[1-9]/);
});
