// Kheluma share QR — Wave 2 Task 37.
// QR Code encoder written from scratch for offline share links:
// byte mode only, error-correction level M only, versions 1-40
// auto-fit (smallest version that holds the payload), SVG string
// render. No dependencies, no external service, no network — the
// code is generated entirely on the creator's device, so it works
// offline and the share link never leaves the phone to make a QR.
//
// Capacity honesty: byte mode at EC level M tops out at version 40
// with 2,331 payload bytes. A share link longer than that cannot be
// a single QR code at level M; encodeQR() then returns a named
// error (QR_TOO_LARGE) instead of silently truncating. Typical
// small-game share links fit easily; very large levels should use
// the copy-link / file export path instead. Non-ASCII text costs
// its UTF-8 byte length (e.g. Devanagari = 3 bytes per character).
//
// API (all pure, deterministic, browser + Node):
//   encodeQR(text)      -> { ok:true, version, size, mask, modules }
//                          modules[y][x] is true for a dark module.
//                          or { ok:false, error:{code,message,...} }
//   qrToSVG(text, opts) -> { ok:true, svg, version, size, mask }
//                          or the same error shape.
//   qrCapacityBytes(v)  -> max payload bytes at version v (EC M).
//   QR_MAX_PAYLOAD_BYTES = 2331 (version 40, EC M).
//   qrDisplayPlan(...)  -> chhoti screen par inline/fullscreen
//                          module size ka hisaab (Task 191).
//   wireShareQrZoom(..) -> tap-to-zoom bada QR view ki wiring.
//
// Implementation follows the QR specification structure: mode +
// length + data bitstream, terminator/padding, Reed-Solomon error
// correction over GF(256) with primitive polynomial 0x11D, block
// interleaving, function patterns, mask evaluation by the four
// penalty rules, BCH format/version information.

// EC level M tables, indexed by version (index 0 unused).
// Error-correction codewords per block:
const EC_PER_BLOCK_M = [
  -1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28,
  26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
  28, 28, 28, 28, 28,
];
// Number of EC blocks:
const NUM_BLOCKS_M = [
  -1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16,
  17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45,
  47, 49,
];

export const QR_MAX_VERSION = 40;
/** Max payload bytes in one QR at EC level M (version 40). */
export const QR_MAX_PAYLOAD_BYTES = 2331;

/** QR spec quiet zone: safed kinara, har taraf itne modules. */
export const QR_QUIET_ZONE_MODULES = 4;
/** Inline share QR cap (CSS px; styles.css width:min(100%,560px)). */
export const QR_INLINE_MAX_PX = 560;
/** Bada view: hint+band-button ki jagah (CSS px; styles.css
 *  width:min(100vw, calc(100dvh - 112px)) — wahi number). */
export const QR_FULLSCREEN_CHROME_PX = 112;

/** Ek module kitne CSS px ka dikhega: displayPx / (size + quiet*2).
 *  Galat input par 0 (kabhi throw nahi, kabhi NaN nahi). */
export function qrModulePx(displayPx, size) {
  if (!Number.isFinite(displayPx) || displayPx <= 0) return 0;
  if (!Number.isInteger(size) || size <= 0) return 0;
  return displayPx / (size + QR_QUIET_ZONE_MODULES * 2);
}

/**
 * Chhoti screen par QR kitna bada dikhega — styles.css niyamo ka
 * pure hisaab (Task 191). Inline: container poora (edge-to-edge,
 * cap 560); fullscreen: min(vw, vh-chrome). Galat input = 0.
 * Asal scan isse sabit NAHI (UNTESTED, docs/SHARE-QR-SMALL-SCREEN.md).
 */
export function qrDisplayPlan({ size, containerWidth, viewportWidth, viewportHeight } = {}) {
  const inlinePx = Number.isFinite(containerWidth) && containerWidth > 0
    ? Math.min(containerWidth, QR_INLINE_MAX_PX)
    : 0;
  const fullscreenPx =
    Number.isFinite(viewportWidth) && viewportWidth > 0 &&
    Number.isFinite(viewportHeight) && viewportHeight > 0
      ? Math.min(viewportWidth, Math.max(0, viewportHeight - QR_FULLSCREEN_CHROME_PX))
      : 0;
  return {
    totalModules: Number.isInteger(size) && size > 0
      ? size + QR_QUIET_ZONE_MODULES * 2
      : 0,
    inlinePx,
    inlineModulePx: qrModulePx(inlinePx, size),
    fullscreenPx,
    fullscreenModulePx: qrModulePx(fullscreenPx, size),
  };
}

function rawDataModules(version) {
  // Number of modules available for data + EC (before remainder bits
  // are accounted by flooring to whole codewords).
  let result = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const numAlign = Math.floor(version / 7) + 2;
    result -= (25 * numAlign - 10) * numAlign - 55;
    if (version >= 7) result -= 36; // version information areas
  }
  return result;
}

function dataCodewords(version) {
  return (
    Math.floor(rawDataModules(version) / 8) -
    EC_PER_BLOCK_M[version] * NUM_BLOCKS_M[version]
  );
}

/** Max payload bytes (byte mode, EC M) that fit in `version` (1-40). */
export function qrCapacityBytes(version) {
  if (!Number.isInteger(version) || version < 1 || version > QR_MAX_VERSION) {
    return 0;
  }
  const countBits = version <= 9 ? 8 : 16;
  return Math.floor((dataCodewords(version) * 8 - 4 - countBits) / 8);
}

function utf8Bytes(text) {
  return new TextEncoder().encode(text);
}

// ------------------------------------------------------------ bitstream
class BitBuffer {
  constructor() {
    this.bits = [];
  }
  push(value, length) {
    for (let i = length - 1; i >= 0; i--) this.bits.push((value >>> i) & 1);
  }
  get length() {
    return this.bits.length;
  }
  toBytes() {
    const out = new Uint8Array(Math.ceil(this.bits.length / 8));
    this.bits.forEach((bit, i) => {
      out[i >>> 3] |= bit << (7 - (i & 7));
    });
    return out;
  }
}

function buildDataCodewords(bytes, version) {
  const capacityBits = dataCodewords(version) * 8;
  const bb = new BitBuffer();
  bb.push(0b0100, 4); // byte mode
  bb.push(bytes.length, version <= 9 ? 8 : 16);
  for (const b of bytes) bb.push(b, 8);
  // Terminator + pad to byte boundary + pad bytes 0xEC, 0x11.
  bb.push(0, Math.min(4, capacityBits - bb.length));
  bb.push(0, (8 - (bb.length % 8)) % 8);
  for (let pad = 0xec; bb.length < capacityBits; pad ^= 0xec ^ 0x11) {
    bb.push(pad, 8);
  }
  return bb.toBytes();
}

// ------------------------------------------------- Reed-Solomon over GF(256)
function gfMultiply(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    if (((y >>> i) & 1) !== 0) z ^= x;
  }
  return z & 0xff;
}

function reedSolomonDivisor(degree) {
  const result = new Array(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < result.length; j++) {
      result[j] = gfMultiply(result[j], root);
      if (j + 1 < result.length) result[j] ^= result[j + 1];
    }
    root = gfMultiply(root, 0x02);
  }
  return result;
}

function reedSolomonRemainder(data, divisor) {
  const result = new Array(divisor.length).fill(0);
  for (const b of data) {
    const factor = b ^ result.shift();
    result.push(0);
    divisor.forEach((coef, i) => {
      result[i] ^= gfMultiply(coef, factor);
    });
  }
  return result;
}

function addEccAndInterleave(data, version) {
  const numBlocks = NUM_BLOCKS_M[version];
  const eccLen = EC_PER_BLOCK_M[version];
  const rawCodewords = Math.floor(rawDataModules(version) / 8);
  const numShortBlocks = numBlocks - (rawCodewords % numBlocks);
  const shortBlockLen = Math.floor(rawCodewords / numBlocks);
  const divisor = reedSolomonDivisor(eccLen);
  const blocks = [];
  let k = 0;
  for (let i = 0; i < numBlocks; i++) {
    const datLen = shortBlockLen - eccLen + (i >= numShortBlocks ? 1 : 0);
    const block = Array.from(data.subarray(k, k + datLen));
    k += datLen;
    const ecc = reedSolomonRemainder(block, divisor);
    if (i < numShortBlocks) block.push(0); // placeholder, skipped below
    blocks.push(block.concat(ecc));
  }
  const result = [];
  for (let i = 0; i < blocks[0].length; i++) {
    blocks.forEach((block, j) => {
      // Skip the placeholder pad byte in short blocks.
      if (i !== shortBlockLen - eccLen || j >= numShortBlocks) {
        result.push(block[i]);
      }
    });
  }
  return result;
}

// ------------------------------------------------------------ matrix
function alignmentPositions(version, size) {
  if (version === 1) return [];
  const num = Math.floor(version / 7) + 2;
  const step =
    version === 32
      ? 26
      : Math.floor((version * 4 + num * 2 + 1) / (num * 2 - 2)) * 2;
  const result = new Array(num);
  result[0] = 6;
  let pos = size - 7;
  for (let i = num - 1; i >= 1; i--, pos -= step) result[i] = pos;
  return result;
}

class QrMatrix {
  constructor(version) {
    this.version = version;
    this.size = version * 4 + 17;
    this.modules = Array.from({ length: this.size }, () =>
      new Array(this.size).fill(false)
    );
    this.isFunction = Array.from({ length: this.size }, () =>
      new Array(this.size).fill(false)
    );
  }
  setFunction(x, y, dark) {
    if (x >= 0 && x < this.size && y >= 0 && y < this.size) {
      this.modules[y][x] = dark;
      this.isFunction[y][x] = true;
    }
  }
  drawFunctionPatterns() {
    const { size, version } = this;
    // Timing patterns.
    for (let i = 0; i < size; i++) {
      this.setFunction(6, i, i % 2 === 0);
      this.setFunction(i, 6, i % 2 === 0);
    }
    // Finder patterns with separators.
    this.drawFinder(3, 3);
    this.drawFinder(size - 4, 3);
    this.drawFinder(3, size - 4);
    // Alignment patterns (skip the three finder corners).
    const align = alignmentPositions(version, size);
    for (let i = 0; i < align.length; i++) {
      for (let j = 0; j < align.length; j++) {
        const skip =
          (i === 0 && j === 0) ||
          (i === 0 && j === align.length - 1) ||
          (i === align.length - 1 && j === 0);
        if (!skip) this.drawAlignment(align[j], align[i]);
      }
    }
    // Reserve format information (drawn for real once mask is chosen;
    // dummy mask 0 here marks the cells as function modules).
    this.drawFormatBits(0);
    if (version >= 7) this.drawVersion();
  }
  drawFinder(cx, cy) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        this.setFunction(cx + dx, cy + dy, dist !== 2 && dist !== 4);
      }
    }
  }
  drawAlignment(cx, cy) {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        this.setFunction(
          cx + dx,
          cy + dy,
          Math.max(Math.abs(dx), Math.abs(dy)) !== 1
        );
      }
    }
  }
  drawFormatBits(mask) {
    const { size } = this;
    // EC level M format indicator bits are 00.
    const data = mask; // (0b00 << 3) | mask
    let rem = data;
    for (let i = 0; i < 10; i++) {
      rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    }
    const bits = ((data << 10) | rem) ^ 0x5412;
    const getBit = (i) => ((bits >>> i) & 1) !== 0;
    // First copy, around the top-left finder.
    for (let i = 0; i <= 5; i++) this.setFunction(8, i, getBit(i));
    this.setFunction(8, 7, getBit(6));
    this.setFunction(8, 8, getBit(7));
    this.setFunction(7, 8, getBit(8));
    for (let i = 9; i < 15; i++) this.setFunction(14 - i, 8, getBit(i));
    // Second copy, split along the other two finders.
    for (let i = 0; i < 8; i++) this.setFunction(size - 1 - i, 8, getBit(i));
    for (let i = 8; i < 15; i++) {
      this.setFunction(8, size - 15 + i, getBit(i));
    }
    this.setFunction(8, size - 8, true); // dark module
  }
  drawVersion() {
    const { size, version } = this;
    let rem = version;
    for (let i = 0; i < 12; i++) {
      rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    }
    const bits = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const dark = ((bits >>> i) & 1) !== 0;
      this.setFunction(size - 11 + (i % 3), Math.floor(i / 3), dark);
      this.setFunction(Math.floor(i / 3), size - 11 + (i % 3), dark);
    }
  }
  drawCodewords(data) {
    const { size } = this;
    let i = 0; // bit index
    // Zigzag upward in 2-column strips from the bottom-right,
    // skipping the vertical timing column (x = 6).
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? size - 1 - vert : vert;
          if (!this.isFunction[y][x]) {
            let dark = false;
            if (i < data.length * 8) {
              dark = ((data[i >>> 3] >>> (7 - (i & 7))) & 1) !== 0;
            }
            this.modules[y][x] = dark;
            i++;
          }
        }
      }
    }
  }
  applyMask(mask) {
    const { size } = this;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (this.isFunction[y][x]) continue;
        let invert;
        switch (mask) {
          case 0: invert = (x + y) % 2 === 0; break;
          case 1: invert = y % 2 === 0; break;
          case 2: invert = x % 3 === 0; break;
          case 3: invert = (x + y) % 3 === 0; break;
          case 4:
            invert =
              (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
            break;
          case 5: {
            const p = x * y;
            invert = (p % 2) + (p % 3) === 0;
            break;
          }
          case 6: {
            const p = x * y;
            invert = ((p % 2) + (p % 3)) % 2 === 0;
            break;
          }
          default: {
            const p = x * y;
            invert = (((x + y) % 2) + (p % 3)) % 2 === 0;
            break;
          }
        }
        if (invert) this.modules[y][x] = !this.modules[y][x];
      }
    }
  }
  penaltyScore() {
    const { size, modules } = this;
    let result = 0;
    // Rule 1: runs of >=5 same-colour modules in rows/columns.
    const runHistory = new Array(7).fill(0);
    for (let y = 0; y < size; y++) {
      let runColor = false;
      let runLen = 0;
      runHistory.fill(0);
      let padRun = size;
      for (let x = 0; x < size; x++) {
        if (modules[y][x] === runColor) {
          runLen++;
          if (runLen === 5) result += 3;
          else if (runLen > 5) result++;
        } else {
          this.addRunHistory(runLen, runHistory);
          if (!runColor) result += this.finderLikePenalty(runHistory);
          runColor = modules[y][x];
          runLen = 1;
        }
      }
      result += this.terminateAndCount(runColor, runLen, padRun, runHistory);
    }
    for (let x = 0; x < size; x++) {
      let runColor = false;
      let runLen = 0;
      runHistory.fill(0);
      let padRun = size;
      for (let y = 0; y < size; y++) {
        if (modules[y][x] === runColor) {
          runLen++;
          if (runLen === 5) result += 3;
          else if (runLen > 5) result++;
        } else {
          this.addRunHistory(runLen, runHistory);
          if (!runColor) result += this.finderLikePenalty(runHistory);
          runColor = modules[y][x];
          runLen = 1;
        }
      }
      result += this.terminateAndCount(runColor, runLen, padRun, runHistory);
    }
    // Rule 2: 2x2 blocks of the same colour.
    for (let y = 0; y < size - 1; y++) {
      for (let x = 0; x < size - 1; x++) {
        const c = modules[y][x];
        if (
          c === modules[y][x + 1] &&
          c === modules[y + 1][x] &&
          c === modules[y + 1][x + 1]
        ) {
          result += 3;
        }
      }
    }
    // Rule 4: balance of dark modules (rule 3 is folded into the
    // finder-like pattern check above).
    let dark = 0;
    for (const row of modules) for (const m of row) if (m) dark++;
    const total = size * size;
    const k =
      Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
    result += Math.max(0, k) * 10;
    return result;
  }
  addRunHistory(runLen, history) {
    if (history[0] === 0) runLen += this.size; // virtual light border
    history.pop();
    history.unshift(runLen);
  }
  terminateAndCount(runColor, runLen, padRun, history) {
    if (runColor) {
      this.addRunHistory(runLen, history);
      runLen = 0;
    }
    runLen += padRun; // virtual light border
    this.addRunHistory(runLen, history);
    return this.finderLikePenalty(history);
  }
  finderLikePenalty(history) {
    const n = history[1];
    const core =
      n > 0 &&
      history[2] === n &&
      history[3] === n * 3 &&
      history[4] === n &&
      history[5] === n;
    let result = 0;
    if (
      core &&
      history[0] >= n * 4 &&
      history[6] >= n
    ) {
      result += 40;
    }
    if (
      core &&
      history[6] >= n * 4 &&
      history[0] >= n
    ) {
      result += 40;
    }
    return result;
  }
}

// ------------------------------------------------------------ public API
/**
 * Encode `text` as a QR code (byte mode, EC level M, smallest
 * version that fits). Returns { ok:true, version, size, mask,
 * modules, payloadBytes } or { ok:false, error } with code
 * QR_EMPTY or QR_TOO_LARGE. Never truncates silently.
 */
export function encodeQR(text) {
  if (typeof text !== 'string' || text.length === 0) {
    return {
      ok: false,
      error: {
        code: 'QR_EMPTY',
        message: 'QR ke liye khaali text nahi chalega / empty text cannot be encoded',
      },
    };
  }
  const bytes = utf8Bytes(text);
  let version = 0;
  for (let v = 1; v <= QR_MAX_VERSION; v++) {
    if (bytes.length <= qrCapacityBytes(v)) {
      version = v;
      break;
    }
  }
  if (version === 0) {
    return {
      ok: false,
      error: {
        code: 'QR_TOO_LARGE',
        message:
          `Ye link QR ke liye bahut lamba hai (${bytes.length} bytes; ` +
          `ek QR me zyada se zyada ${QR_MAX_PAYLOAD_BYTES} bytes aate hain). ` +
          'Link copy karke bhejo ya game file nikaalkar bhejo. / ' +
          `Payload is ${bytes.length} bytes; one EC-M QR holds at most ` +
          `${QR_MAX_PAYLOAD_BYTES} bytes. Use copy-link or file export.`,
        payloadBytes: bytes.length,
        maxPayloadBytes: QR_MAX_PAYLOAD_BYTES,
      },
    };
  }
  const data = buildDataCodewords(bytes, version);
  const allCodewords = addEccAndInterleave(data, version);
  // Try every mask, keep the lowest penalty (ties: lowest mask).
  let best = null;
  for (let mask = 0; mask < 8; mask++) {
    const qr = new QrMatrix(version);
    qr.drawFunctionPatterns();
    qr.drawCodewords(allCodewords);
    qr.applyMask(mask);
    qr.drawFormatBits(mask);
    const penalty = qr.penaltyScore();
    if (best === null || penalty < best.penalty) {
      best = { qr, mask, penalty };
    }
  }
  return {
    ok: true,
    version,
    size: best.qr.size,
    mask: best.mask,
    modules: best.qr.modules,
    payloadBytes: bytes.length,
  };
}

/**
 * Render `text` as a standalone SVG string (quiet zone included).
 * opts: { scale = 8 (px per module), border = 4 (modules),
 *         dark = '#000000', light = '#ffffff',
 *         label = 'QR code' (screen-reader name, escaped),
 *         decorative = false (true: aria-hidden, jab bahar wala
 *         element pehle se labelled ho — do baar announce na ho) }
 * Colours are inserted verbatim — pass only trusted literals.
 */
export function qrToSVG(text, opts = {}) {
  const encoded = encodeQR(text);
  if (!encoded.ok) return encoded;
  const scale = opts.scale ?? 8;
  const border = opts.border ?? QR_QUIET_ZONE_MODULES;
  const dark = opts.dark ?? '#000000';
  const light = opts.light ?? '#ffffff';
  const { size, modules } = encoded;
  const dim = (size + border * 2) * scale;
  let path = '';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (modules[y][x]) {
        path += `M${(x + border) * scale} ${(y + border) * scale}h${scale}v${scale}h-${scale}z`;
      }
    }
  }
  const label = typeof opts.label === 'string' && opts.label.trim()
    ? opts.label.replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    : 'QR code';
  const a11y = opts.decorative
    ? 'aria-hidden="true" focusable="false"'
    : `role="img" aria-label="${label}"`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${dim}" height="${dim}" ` +
    `viewBox="0 0 ${dim} ${dim}" ${a11y}>` +
    `<rect width="100%" height="100%" fill="${light}"/>` +
    `<path d="${path}" fill="${dark}"/></svg>`;
  return { ...encoded, svg };
}

// ------------------------------------------------- tap-to-zoom (Task 191)
// Share baar-baar dab sakta hai: ek overlay par listener ek hi baar.
const wiredQrOverlays = new WeakSet();

/**
 * Bada QR view jodo: QR tap / zoom button -> safed fullscreen
 * overlay; band button / khaali hisse par tap / Escape -> band.
 * Focus khulne par band-button, band hone par zoom button par.
 * zoomButton/overlay na mile to null (share kabhi nahi rukta).
 * Returns { open, close, isOpen }.
 */
export function wireShareQrZoom({ qrEl, zoomButton, overlay, closeButton, doc } = {}) {
  if (!zoomButton || !overlay) return null;
  const isOpen = () => overlay.hidden === false;
  const open = () => {
    overlay.hidden = false;
    zoomButton.setAttribute?.('aria-expanded', 'true');
    try { closeButton?.focus?.(); } catch { /* focus na mile to bhi view khula hai */ }
  };
  const close = () => {
    if (!isOpen()) return;
    overlay.hidden = true;
    zoomButton.setAttribute?.('aria-expanded', 'false');
    try { zoomButton.focus?.(); } catch { /* wapas focus best-effort hai */ }
  };
  if (!wiredQrOverlays.has(overlay)) {
    wiredQrOverlays.add(overlay);
    zoomButton.addEventListener?.('click', open);
    qrEl?.addEventListener?.('click', open);
    closeButton?.addEventListener?.('click', close);
    // Overlay ke khaali safed hisse par tap = band; QR/hint/button
    // par tap nahi (target overlay khud ho tabhi).
    overlay.addEventListener?.('click', (event) => {
      if (event?.target === overlay) close();
    });
    doc?.addEventListener?.('keydown', (event) => {
      if (event?.key === 'Escape') close();
    });
  }
  return { open, close, isOpen };
}
