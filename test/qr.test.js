// Task 37 tests: share QR encoder (byte mode, EC level M, from
// scratch). Structure checks against the QR specification: finder
// patterns, separators, timing, dark module, format information
// (known 15-bit strings for EC level M, all 8 masks), version
// information, alignment patterns, the full byte-capacity table,
// auto-fit boundaries, honest over-cap error, determinism, and SVG
// rendering with quiet zone. No network, no external service.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  encodeQR,
  qrToSVG,
  qrCapacityBytes,
  QR_MAX_PAYLOAD_BYTES,
  QR_MAX_VERSION,
} from '../src/qr.js';
import { encodeShareLink } from '../src/share.js';
import { createDemoGame } from '../src/app.js';

// Byte-mode capacities at EC level M, versions 1-40 (QR spec table).
const CAPACITY_M = [
  14, 26, 42, 62, 84, 106, 122, 152, 180, 213, 251, 287, 331, 362, 412,
  450, 504, 560, 624, 666, 711, 779, 857, 911, 997, 1059, 1125, 1190,
  1264, 1370, 1452, 1538, 1628, 1722, 1809, 1911, 1989, 2099, 2213, 2331,
];

// Format information strings for EC level M, masks 0-7 (QR spec).
const FORMAT_M = [
  '101010000010010',
  '101000100100101',
  '101111001111100',
  '101101101001011',
  '100010111111001',
  '100000011001110',
  '100111110010111',
  '100101010100000',
];

function formatBitsOf({ modules, size }) {
  const bit = (x, y) => (modules[y][x] ? 1 : 0);
  let first = 0;
  for (let i = 0; i <= 5; i++) first |= bit(8, i) << i;
  first |= bit(8, 7) << 6;
  first |= bit(8, 8) << 7;
  first |= bit(7, 8) << 8;
  for (let i = 9; i < 15; i++) first |= bit(14 - i, 8) << i;
  let second = 0;
  for (let i = 0; i < 8; i++) second |= bit(size - 1 - i, 8) << i;
  for (let i = 8; i < 15; i++) second |= bit(8, size - 15 + i) << i;
  return { first, second };
}

test('capacity table matches QR spec for EC level M, versions 1-40', () => {
  assert.equal(QR_MAX_VERSION, 40);
  assert.equal(QR_MAX_PAYLOAD_BYTES, 2331);
  for (let v = 1; v <= 40; v++) {
    assert.equal(qrCapacityBytes(v), CAPACITY_M[v - 1], `version ${v}`);
  }
  assert.equal(qrCapacityBytes(0), 0);
  assert.equal(qrCapacityBytes(41), 0);
});

test('auto-fit picks the smallest version that holds the payload', () => {
  assert.equal(encodeQR('x'.repeat(14)).version, 1);
  assert.equal(encodeQR('x'.repeat(15)).version, 2);
  assert.equal(encodeQR('x'.repeat(213)).version, 10);
  assert.equal(encodeQR('x'.repeat(214)).version, 11);
  assert.equal(encodeQR('x'.repeat(2000)).version, 38);
  const max = encodeQR('x'.repeat(2331));
  assert.equal(max.ok, true);
  assert.equal(max.version, 40);
  assert.equal(max.size, 177);
});

test('over-cap payload is an honest named error, never truncated', () => {
  const r = encodeQR('x'.repeat(2332));
  assert.equal(r.ok, false);
  assert.equal(r.error.code, 'QR_TOO_LARGE');
  assert.equal(r.error.payloadBytes, 2332);
  assert.equal(r.error.maxPayloadBytes, 2331);
  assert.match(r.error.message, /2331/);
  assert.equal(encodeQR('').error.code, 'QR_EMPTY');
  assert.equal(encodeQR(null).error.code, 'QR_EMPTY');
  assert.equal(qrToSVG('x'.repeat(5000)).error.code, 'QR_TOO_LARGE');
});

test('finder patterns, separators, timing, dark module', () => {
  const r = encodeQR('https://kunal650.github.io/kheluma/');
  assert.equal(r.ok, true);
  const { modules, size } = r;
  assert.equal(size, r.version * 4 + 17);
  const finder = (cx, cy) => {
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        assert.equal(
          modules[cy + dy][cx + dx],
          dist !== 2,
          `finder at ${cx},${cy} offset ${dx},${dy}`
        );
      }
    }
  };
  finder(3, 3);
  finder(size - 4, 3);
  finder(3, size - 4);
  // Separators: light ring around the top-left finder.
  for (let i = 0; i <= 7; i++) {
    assert.equal(modules[7][i], false, `separator row x=${i}`);
    assert.equal(modules[i][7], false, `separator col y=${i}`);
  }
  // Timing patterns alternate, starting and ending dark.
  for (let i = 8; i < size - 8; i++) {
    assert.equal(modules[6][i], i % 2 === 0, `timing row x=${i}`);
    assert.equal(modules[i][6], i % 2 === 0, `timing col y=${i}`);
  }
  // Dark module is always dark.
  assert.equal(modules[size - 8][8], true);
});

test('format information matches spec strings for EC M (both copies)', () => {
  const seenMasks = new Set();
  for (let n = 1; n < 200; n++) {
    const r = encodeQR(`payload-${n}-${'-'.repeat(n % 37)}`);
    seenMasks.add(r.mask);
    const { first, second } = formatBitsOf(r);
    const expected = FORMAT_M[r.mask];
    assert.equal(first.toString(2).padStart(15, '0'), expected);
    assert.equal(second, first, 'both format copies agree');
  }
  assert.ok(seenMasks.size >= 4, 'mask selection actually varies');
});

test('alignment pattern and version information (version >= 7)', () => {
  const v2 = encodeQR('x'.repeat(20)); // version 2, alignment at (18,18)
  assert.equal(v2.version, 2);
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      assert.equal(
        v2.modules[18 + dy][18 + dx],
        Math.max(Math.abs(dx), Math.abs(dy)) !== 1
      );
    }
  }
  const v7 = encodeQR('x'.repeat(110)); // version 7
  assert.equal(v7.version, 7);
  let bits = 0;
  for (let i = 0; i < 18; i++) {
    if (v7.modules[Math.floor(i / 3)][v7.size - 11 + (i % 3)]) bits |= 1 << i;
  }
  assert.equal(bits, 0x07c94); // known version-7 information bits
  let bitsT = 0;
  for (let i = 0; i < 18; i++) {
    if (v7.modules[v7.size - 11 + (i % 3)][Math.floor(i / 3)]) bitsT |= 1 << i;
  }
  assert.equal(bitsT, bits, 'both version copies agree');
});

test('deterministic: same text, same matrix and SVG', () => {
  const text = 'https://kunal650.github.io/kheluma/#g=g1.abcXYZ-123_';
  const a = encodeQR(text);
  const b = encodeQR(text);
  assert.deepEqual(a.modules, b.modules);
  assert.equal(a.mask, b.mask);
  assert.equal(qrToSVG(text).svg, qrToSVG(text).svg);
  const other = encodeQR(`${text}x`);
  assert.notDeepEqual(other.modules, a.modules);
});

test('Devanagari costs UTF-8 bytes, counted honestly', () => {
  const r = encodeQR('खेलुमा'); // 6 code points, 18 UTF-8 bytes
  assert.equal(r.ok, true);
  assert.equal(r.payloadBytes, 18);
  assert.equal(r.version, 2); // 18 > version-1 capacity 14
});

test('real share link fits; oversized link errors honestly', () => {
  const base = 'https://kunal650.github.io/kheluma/';
  const demo = encodeShareLink(createDemoGame(), base);
  assert.equal(demo.ok, true);
  const qr = encodeQR(demo.url);
  assert.equal(qr.ok, true, `demo link ${demo.url.length} chars fits one QR`);
  assert.ok(qr.payloadBytes <= QR_MAX_PAYLOAD_BYTES);
  // A link beyond the QR cap must fail with guidance, not truncate.
  const huge = encodeQR(`${base}#g=g1.${'A'.repeat(3000)}`);
  assert.equal(huge.ok, false);
  assert.equal(huge.error.code, 'QR_TOO_LARGE');
});

test('SVG render: quiet zone, one path cell per dark module, no externals', () => {
  const text = 'https://kunal650.github.io/kheluma/';
  const r = qrToSVG(text, { scale: 4, border: 4 });
  assert.equal(r.ok, true);
  const dim = (r.size + 8) * 4;
  assert.match(r.svg, new RegExp(`width="${dim}" height="${dim}"`));
  assert.match(r.svg, /viewBox="0 0 \d+ \d+"/);
  const dark = r.modules.flat().filter(Boolean).length;
  assert.equal((r.svg.match(/M\d+ \d+h4v4h-4z/g) || []).length, dark);
  assert.doesNotMatch(r.svg, /https?:\/\/(?!www\.w3\.org)/);
  assert.doesNotMatch(r.svg, /<image|<script|href=/);
});

test('encoder source has no dependencies or network use', () => {
  const src = readFileSync(new URL('../src/qr.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /^\s*import\s/m);
  assert.doesNotMatch(src, /fetch\(|XMLHttpRequest|WebSocket/);
});
