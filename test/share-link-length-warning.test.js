// Task 178: long share-link warning (hi/en/hinglish), grounded
// thresholds, never blocks sharing.
//   Tier 'qr'   > 2,331 bytes  = QR byte-mode EC-M v40 capacity
//               (qr.js QR_MAX_PAYLOAD_BYTES; pinned equal below).
//   Tier 'long' > 8,000 chars  = ~8 KB common per-field limit
//               (Apache 8190 / nginx 8k); apps may truncate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyGame } from '../src/schema.js';
import { createDemoGame } from '../src/app.js';
import { getTemplate } from '../src/templates.js';
import { QR_MAX_PAYLOAD_BYTES, encodeQR } from '../src/qr.js';
import { helpFor } from '../src/help-overlay.js';
import {
  encodeShareLink,
  decodeShareHash,
  shareLinkLengthWarning,
  SHARE_QR_LIMIT_BYTES,
  SHARE_URL_CAP,
} from '../src/share.js';

const BASE = 'https://kunal650.github.io/kheluma/';
const LANGS = ['hi', 'en', 'hinglish'];

test('thresholds are the measured limits, not guesses', () => {
  assert.equal(SHARE_QR_LIMIT_BYTES, 2331);
  assert.equal(SHARE_QR_LIMIT_BYTES, QR_MAX_PAYLOAD_BYTES);
  assert.equal(SHARE_URL_CAP, 8000);
  // The QR tier really is where QR encoding stops working.
  assert.equal(encodeQR('x'.repeat(SHARE_QR_LIMIT_BYTES)).ok, true);
  assert.equal(encodeQR('x'.repeat(SHARE_QR_LIMIT_BYTES + 1)).ok, false);
});

test('helper boundaries: at the limit no warning, one past it warns', () => {
  assert.equal(shareLinkLengthWarning('x'.repeat(SHARE_QR_LIMIT_BYTES)), null);
  assert.equal(shareLinkLengthWarning('x'.repeat(SHARE_QR_LIMIT_BYTES + 1)).level, 'qr');
  assert.equal(shareLinkLengthWarning('x'.repeat(SHARE_URL_CAP)).level, 'qr');
  assert.equal(shareLinkLengthWarning('x'.repeat(SHARE_URL_CAP + 1)).level, 'long');
  // Hostile/empty input never throws.
  for (const bad of ['', null, undefined, 42, {}, []]) {
    assert.equal(shareLinkLengthWarning(bad), null);
  }
});

test('both tiers carry hi/en/hinglish with length + HTML-file advice', () => {
  for (const url of ['x'.repeat(3000), 'x'.repeat(9000)]) {
    const w = shareLinkLengthWarning(url);
    assert.equal(w.chars, url.length);
    assert.equal(w.bytes, url.length);
    for (const lang of LANGS) {
      assert.equal(typeof w[lang], 'string', `${w.level}.${lang}`);
      assert.ok(w[lang].length > 20, `${w.level}.${lang} non-trivial`);
      assert.ok(w[lang].includes(String(url.length)), `${w.level}.${lang} shows length`);
      assert.ok(w[lang].includes('HTML'), `${w.level}.${lang} suggests HTML file`);
      assert.ok(w[lang].includes('QR'), `${w.level}.${lang} mentions QR`);
    }
    assert.match(w.hi, /[\u0900-\u097F]/, 'hi is Devanagari');
    assert.doesNotMatch(w.hinglish, /[\u0900-\u097F]/, 'hinglish is Roman');
    assert.match(w.en, /long/i);
  }
});

test('small link: no warning, QR fits, share works', () => {
  for (const game of [createEmptyGame(), createDemoGame()]) {
    const link = encodeShareLink(game, BASE);
    assert.equal(link.ok, true);
    assert.ok(link.bytes <= SHARE_QR_LIMIT_BYTES, `demo/empty link ${link.bytes} bytes`);
    assert.equal(link.warning, null);
    assert.equal(link.qrFits, true);
    assert.equal(link.overCap, false);
    assert.equal(decodeShareHash(link.url).ok, true);
  }
});

test('mid-size real game: QR-tier warning, share not blocked (Wave 24 compression: pahadi ab QR mein fit)', () => {
  // Task 182 compression ke baad sab templates QR-fit hain — sach pin karo.
  const pahadi = encodeShareLink(getTemplate('pahadi-rasta').game, BASE);
  assert.equal(pahadi.qrFits, true);
  assert.equal(pahadi.warning, null);
  // QR tier ab bhi asal hai: bada incompressible 32x16 game use cross karta hai.
  const game = createEmptyGame({ name: 'mid', width: 32, height: 16 });
  let seed = 123456789;
  const rand = () => {
    seed = (Math.imul(seed, 1103515245) + 12345) | 0;
    return (seed >>> 0) % 100;
  };
  for (const layer of ['background', 'solid', 'foreground']) {
    game.layers[layer] = game.layers[layer].map(() => rand());
  }
  const link = encodeShareLink(game, BASE);
  assert.equal(link.ok, true);
  assert.ok(link.bytes > SHARE_QR_LIMIT_BYTES, `game link ${link.bytes} bytes`);
  assert.ok(link.url.length <= SHARE_URL_CAP, `game link ${link.url.length} chars`);
  assert.equal(link.qrFits, false);
  assert.equal(link.overCap, false);
  assert.equal(link.warning.level, 'qr');
  for (const lang of LANGS) assert.ok(link.warning[lang].includes('HTML'), lang);
  const back = decodeShareHash(link.url);
  assert.equal(back.ok, true);
  assert.equal(back.game.name, game.name);
});

test('huge incompressible game: long-tier warning in all 3 languages, link still returned', () => {
  const g = createEmptyGame({ name: 'बड़ा लेवल', width: 128, height: 64 });
  let seed = 123456789;
  const rand = () => {
    seed = (Math.imul(seed, 1103515245) + 12345) | 0;
    return (seed >>> 0) % 100;
  };
  for (const layer of ['background', 'solid', 'foreground']) {
    g.layers[layer] = g.layers[layer].map(() => rand());
  }
  for (let x = 0; x < g.width; x++) g.layers.solid[(g.height - 1) * g.width + x] = 1;

  const link = encodeShareLink(g, BASE);
  assert.equal(link.ok, true);
  assert.ok(link.url.length > SHARE_URL_CAP, `url ${link.url.length} chars`);
  assert.equal(link.overCap, true);
  assert.equal(link.qrFits, false);
  assert.equal(link.warning.level, 'long');
  assert.ok(link.warning.hi.includes('लिंक'));
  assert.ok(link.warning.en.includes('long'));
  assert.ok(link.warning.hinglish.includes('Link bahut lamba hai'));
  for (const lang of LANGS) assert.ok(link.warning[lang].includes('HTML'), lang);
  assert.equal(decodeShareHash(link.url).ok, true);
});

test('help overlay share entry explains the long-link warning in 3 languages', () => {
  for (const lang of LANGS) {
    const entry = helpFor('share', lang);
    assert.equal(entry.known, true);
    assert.ok(entry.what.includes('QR'), `${lang}.what`);
    assert.ok(entry.how.includes('HTML'), `${lang}.how suggests HTML file`);
  }
});
