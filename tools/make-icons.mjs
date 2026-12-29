// Kheluma PNG icons — Wave 2 Task 31.
// Generates icon-192.png + icon-512.png programmatically from the same
// original art as icon.svg (gamepad + gold coin on warm paper).
// Zero dependencies: PNG encoding is done by hand (CRC32 + zlib deflate
// from Node's standard library). Run:  node tools/make-icons.mjs
//
// Maskable safety: the artwork is scaled to 80% about the centre, so the
// gamepad + coin stay inside the maskable safe zone (central circle of
// diameter 80% of the icon). The paper background bleeds to every edge,
// so any platform mask (circle/squircle) crops only background/border.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const ICON_SIZES = [192, 512];
const ART_SCALE = 0.8; // maskable safe-zone shrink, about the centre
const SUPERSAMPLE = 4; // 4x4 samples per pixel for anti-aliasing

// Palette — identical to icon.svg.
const PAPER = [0xff, 0xf8, 0xec];
const INK = [0x2b, 0x21, 0x18];
const GREEN = [0x2e, 0x9e, 0x5b];
const GREEN_DARK = [0x20, 0x7a, 0x44];
const GOLD = [0xff, 0xd9, 0x7a];
const GOLD_DARK = [0xc9, 0x8f, 0x2e];

// ---- PNG encoder (8-bit, filter 0; palette when exact) -------------------
// Wave 52: icon art opaque hai aur rang <=256, isliye PLTE palette PNG
// (colour type 3) pixel-exact rehta hai aur RGBA se ~6.4 KiB chhota hai
// (shell headroom wapas, cap wahi). Rang zyada ya alpha ho to RGBA.
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

export function crc32(buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) {
    c = CRC_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

/** Encode an RGBA pixel buffer (width*height*4) as a PNG Buffer. */
export function encodePng(width, height, rgba) {
  if (rgba.length !== width * height * 4) {
    throw new Error(`encodePng: expected ${width * height * 4} bytes, got ${rgba.length}`);
  }
  // Palette exact hai tabhi: har pixel opaque aur kul rang <= 256.
  const palette = new Map();
  let paletteOk = true;
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] !== 255) { paletteOk = false; break; }
    const key = (rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2];
    if (!palette.has(key)) {
      if (palette.size === 256) { paletteOk = false; break; }
      palette.set(key, palette.size);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  const parts = [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])];
  if (paletteOk) {
    ihdr[9] = 3; // colour type palette
    const plte = Buffer.alloc(palette.size * 3);
    for (const [key, idx] of palette) {
      plte[idx * 3] = (key >> 16) & 255; plte[idx * 3 + 1] = (key >> 8) & 255; plte[idx * 3 + 2] = key & 255;
    }
    const raw = Buffer.alloc(height * (1 + width));
    for (let y = 0; y < height; y++) {
      raw[y * (1 + width)] = 0; // filter: none
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        raw[y * (1 + width) + 1 + x] =
          palette.get((rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2]);
      }
    }
    parts.push(chunk('IHDR', ihdr), chunk('PLTE', plte),
      chunk('IDAT', deflateSync(raw, { level: 9 })));
  } else {
    ihdr[9] = 6; // colour type RGBA
    const raw = Buffer.alloc(height * (1 + width * 4));
    for (let y = 0; y < height; y++) {
      raw[y * (1 + width * 4)] = 0; // filter: none
      rgba.copy(raw, y * (1 + width * 4) + 1, y * width * 4, (y + 1) * width * 4);
    }
    parts.push(chunk('IHDR', ihdr),
      chunk('IDAT', deflateSync(raw, { level: 9 })));
  }
  // compression/filter/interlace stay 0
  parts.push(chunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(parts);
}

// ---- Original art, as signed-distance shapes in 512 design space --------
const circleSdf = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) - r;

function roundedRectSdf(x, y, cx, cy, halfW, halfH, r) {
  const qx = Math.abs(x - cx) - (halfW - r);
  const qy = Math.abs(y - cy) - (halfH - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
    + Math.min(Math.max(qx, qy), 0) - r;
}

const rectSdf = (x, y, cx, cy, halfW, halfH) => roundedRectSdf(x, y, cx, cy, halfW, halfH, 0);

// Gamepad body: rounded slab + two grip circles, with the bottom-centre
// notch cut out (mirrors the icon.svg path).
function gamepadSdf(x, y) {
  const body = Math.min(
    roundedRectSdf(x, y, 256, 272, 128, 84, 72),
    circleSdf(x, y, 128, 336, 56),
    circleSdf(x, y, 384, 336, 56),
  );
  const notch = roundedRectSdf(x, y, 256, 392, 62, 52, 24);
  return Math.max(body, -notch);
}

// D-pad plus sign (icon.svg path at centre 204,278).
const dpadSdf = (x, y) => Math.min(
  rectSdf(x, y, 204, 278, 20, 54),
  rectSdf(x, y, 204, 278, 54, 20),
);

const BUTTONS = [
  [352, 262, GOLD], [402, 306, PAPER], [352, 350, PAPER], [302, 306, GOLD],
];

/** Colour at a design-space point (512x512, before ART_SCALE shrink). */
function designColour(x, y) {
  let colour = PAPER;
  // Border frame (icon.svg rect 16..496, rx 96, stroke 16).
  const frame = roundedRectSdf(x, y, 256, 256, 240, 240, 96);
  if (Math.abs(frame) <= 8) colour = INK;
  // Coin (drawn before the pad, as in the SVG, so the pad overlaps it).
  const coin = circleSdf(x, y, 384, 128, 62);
  if (coin <= 0) colour = GOLD;
  if (Math.abs(coin) <= 7) colour = GOLD_DARK;
  if (Math.abs(circleSdf(x, y, 384, 128, 34)) <= 5) colour = GOLD_DARK;
  // Gamepad.
  const pad = gamepadSdf(x, y);
  if (pad <= 0) colour = GREEN;
  if (Math.abs(pad) <= 7) colour = GREEN_DARK;
  if (pad <= 0 && dpadSdf(x, y) <= 0) colour = PAPER;
  if (pad <= 0) {
    for (const [cx, cy, c] of BUTTONS) {
      if (circleSdf(x, y, cx, cy, 22) <= 0) colour = c;
    }
  }
  return colour;
}

/** Render the icon at `size` px. Returns an RGBA Buffer. */
export function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const step = 512 / size / SUPERSAMPLE;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < SUPERSAMPLE; sy++) {
        for (let sx = 0; sx < SUPERSAMPLE; sx++) {
          // Pixel sample -> 512 space -> un-shrink about the centre.
          const u = (px + (sx + 0.5) / SUPERSAMPLE) * (512 / size);
          const v = (py + (sy + 0.5) / SUPERSAMPLE) * (512 / size);
          const x = 256 + (u - 256) / ART_SCALE;
          const y = 256 + (v - 256) / ART_SCALE;
          const c = designColour(x, y);
          r += c[0]; g += c[1]; b += c[2];
        }
      }
      const n = SUPERSAMPLE * SUPERSAMPLE;
      const i = (py * size + px) * 4;
      rgba[i] = Math.round(r / n);
      rgba[i + 1] = Math.round(g / n);
      rgba[i + 2] = Math.round(b / n);
      rgba[i + 3] = 255; // fully opaque: maskable icons must not be transparent
    }
  }
  return rgba;
}

export function makeIconPng(size) {
  return encodePng(size, size, renderIcon(size));
}

const isMain = process.argv[1]
  && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  for (const size of ICON_SIZES) {
    const png = makeIconPng(size);
    writeFileSync(join(root, `icon-${size}.png`), png);
    console.log(`icon-${size}.png  ${png.length} bytes`);
  }
}
