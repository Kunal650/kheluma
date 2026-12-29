// Wave 2 Task 31: PNG icons 192/512 from original art + manifest + SW.
// Parses the real PNG bytes (signature, chunks, CRCs, inflated scanlines),
// not just file existence. Real home-screen masking still needs a device.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { crc32, encodePng, makeIconPng, ICON_SIZES } from '../tools/make-icons.mjs';

const root = new URL('../', import.meta.url);
const readBuf = (p) => readFileSync(new URL(p, root));
const read = (p) => readBuf(p).toString('utf8');

function parsePng(buf) {
  assert.deepEqual([...buf.subarray(0, 8)],
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 'PNG signature');
  const chunks = [];
  let off = 8;
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    const crc = buf.readUInt32BE(off + 8 + len);
    assert.equal(crc, crc32(buf.subarray(off + 4, off + 8 + len)), `${type} CRC`);
    chunks.push({ type, data });
    off += 12 + len;
  }
  assert.equal(off, buf.length, 'no trailing bytes');
  return chunks;
}

function pixels(buf) {
  const chunks = parsePng(buf);
  const ihdr = chunks.find((c) => c.type === 'IHDR').data;
  const width = ihdr.readUInt32BE(0);
  const height = ihdr.readUInt32BE(4);
  const raw = inflateSync(Buffer.concat(
    chunks.filter((c) => c.type === 'IDAT').map((c) => c.data)));
  // Wave 52: opaque <=256-rang art palette (type 3, PLTE) mein pixel-exact
  // aata hai; RGBA (type 6) bhi parser samjhta hai (encodePng fallback).
  const bpp = ihdr[9] === 3 ? 1 : 4;
  const plte = chunks.find((c) => c.type === 'PLTE')?.data;
  assert.equal(raw.length, height * (1 + width * bpp), 'inflated scanline bytes');
  const px = (x, y) => {
    assert.equal(raw[y * (1 + width * bpp)], 0, 'filter byte');
    if (bpp === 1) {
      const i = raw[y * (1 + width) + 1 + x] * 3;
      return [plte[i], plte[i + 1], plte[i + 2], 255];
    }
    const i = y * (1 + width * 4) + 1 + x * 4;
    return [raw[i], raw[i + 1], raw[i + 2], raw[i + 3]];
  };
  return { width, height, bitDepth: ihdr[8], colourType: ihdr[9], px, chunks };
}

for (const size of ICON_SIZES) {
  test(`icon-${size}.png: valid PNG, ${size}x${size} palette, opaque, real art`, () => {
    assert.ok(existsSync(new URL(`icon-${size}.png`, root)), 'exists on disk');
    const img = pixels(readBuf(`icon-${size}.png`));
    assert.equal(img.width, size);
    assert.equal(img.height, size);
    assert.equal(img.bitDepth, 8);
    assert.equal(img.colourType, 3, 'palette (Wave 52, pixel-exact)');
    assert.equal(img.chunks.at(-1).type, 'IEND');
    // Corners: opaque warm paper (maskable icons must not be transparent).
    for (const [x, y] of [[0, 0], [size - 1, 0], [0, size - 1], [size - 1, size - 1]]) {
      assert.deepEqual(img.px(x, y), [0xff, 0xf8, 0xec, 255], `corner ${x},${y}`);
    }
    // Art present: gamepad green + coin gold somewhere, many AA colours.
    const colours = new Set();
    let green = 0, gold = 0;
    for (let y = 0; y < size; y += 2) {
      for (let x = 0; x < size; x += 2) {
        const [r, g, b, a] = img.px(x, y);
        assert.equal(a, 255, 'fully opaque everywhere');
        colours.add(`${r},${g},${b}`);
        if (g > 120 && g > r + 40 && g > b + 20) green++;
        if (r > 220 && g > 170 && b < 170) gold++;
      }
    }
    assert.ok(green > size, `gamepad green pixels: ${green}`);
    assert.ok(gold > size / 4, `coin gold pixels: ${gold}`);
    assert.ok(colours.size > 20, `anti-aliased colour count: ${colours.size}`);
  });

  test(`icon-${size}.png: gamepad/coin inside maskable safe zone`, () => {
    const img = pixels(readBuf(`icon-${size}.png`));
    const c = size / 2, safeR = size * 0.4; // central 80% diameter circle
    let outsideArt = 0;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (Math.hypot(x - c, y - c) <= safeR) continue;
        const [r, g, b] = img.px(x, y);
        const isGreen = g > 120 && g > r + 40;
        const isGold = r > 220 && g > 170 && b < 170;
        if (isGreen || isGold) outsideArt++;
      }
    }
    assert.equal(outsideArt, 0, 'no pad/coin pixels outside the safe circle');
  });
}

test('generator is reproducible: icon-192.png equals a fresh render', () => {
  assert.ok(makeIconPng(192).equals(readBuf('icon-192.png')));
});

test('encodePng: 1x1 round-trip + size guard', () => {
  const img = pixels(encodePng(1, 1, Buffer.from([10, 20, 30, 255])));
  assert.deepEqual(img.px(0, 0), [10, 20, 30, 255]);
  assert.throws(() => encodePng(2, 2, Buffer.alloc(4)), /expected 16 bytes/);
});

test('manifest lists PNG 192/512 any + maskable, files exist', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  const find = (src, sizes, purpose) => m.icons.find((i) =>
    i.src === src && i.sizes === sizes && i.type === 'image/png'
    && String(i.purpose).split(/\s+/).includes(purpose));
  for (const [src, sizes, purpose] of [
    ['icon-192.png', '192x192', 'any'], ['icon-512.png', '512x512', 'any'],
    ['icon-192.png', '192x192', 'maskable'], ['icon-512.png', '512x512', 'maskable'],
  ]) {
    assert.ok(find(src, sizes, purpose), `manifest icon ${src} ${sizes} ${purpose}`);
    assert.ok(existsSync(new URL(src, root)), `${src} on disk`);
  }
  assert.ok(m.icons.some((i) => i.src === 'icon.svg'), 'svg icon kept');
  assert.doesNotMatch(read('manifest.webmanifest'), /https?:\/\//, 'no external URLs');
});

test('sw.js precaches PNG icons + verify harness, cache version bumped past v2', () => {
  const sw = read('sw.js');
  for (const url of ['./icon-192.png', './icon-512.png', './verify.html', './src/verify.js']) {
    assert.ok(sw.includes(`'${url}'`), `precache missing ${url}`);
  }
  const version = Number(sw.match(/CACHE_VERSION\s*=\s*'v(\d+)'/)[1]);
  assert.ok(version >= 3, `cache version v${version} (was v2 in Wave 1)`);
});
