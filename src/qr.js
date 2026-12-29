const EC_PER_BLOCK_M = [
  -1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28,
  26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
  28, 28, 28, 28, 28,
];
const NUM_BLOCKS_M = [
  -1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16,
  17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45,
  47, 49,
];
export const QR_MAX_VERSION = 40;
export const QR_MAX_PAYLOAD_BYTES = 2331;
export const QR_QUIET_ZONE_MODULES = 4;
export const QR_INLINE_MAX_PX = 560;
export const QR_FULLSCREEN_CHROME_PX = 112;
export function qrModulePx(displayPx, size) {
  if (!Number.isFinite(displayPx) || displayPx <= 0) return 0;
  if (!Number.isInteger(size) || size <= 0) return 0;
  return displayPx / (size + QR_QUIET_ZONE_MODULES * 2);
}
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
  bb.push(0, Math.min(4, capacityBits - bb.length));
  bb.push(0, (8 - (bb.length % 8)) % 8);
  for (let pad = 0xec; bb.length < capacityBits; pad ^= 0xec ^ 0x11) {
    bb.push(pad, 8);
  }
  return bb.toBytes();
}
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
      if (i !== shortBlockLen - eccLen || j >= numShortBlocks) {
        result.push(block[i]);
      }
    });
  }
  return result;
}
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
    for (let i = 0; i < size; i++) {
      this.setFunction(6, i, i % 2 === 0);
      this.setFunction(i, 6, i % 2 === 0);
    }
    this.drawFinder(3, 3);
    this.drawFinder(size - 4, 3);
    this.drawFinder(3, size - 4);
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
    const data = mask; // (0b00 << 3) | mask
    let rem = data;
    for (let i = 0; i < 10; i++) {
      rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    }
    const bits = ((data << 10) | rem) ^ 0x5412;
    const getBit = (i) => ((bits >>> i) & 1) !== 0;
    for (let i = 0; i <= 5; i++) this.setFunction(8, i, getBit(i));
    this.setFunction(8, 7, getBit(6));
    this.setFunction(8, 8, getBit(7));
    this.setFunction(7, 8, getBit(8));
    for (let i = 9; i < 15; i++) this.setFunction(14 - i, 8, getBit(i));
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
export function qrToSVG(text, opts = {}) {
  const encoded = encodeQR(text);
  if (!encoded.ok) return encoded;
  const scale = Number.isFinite(opts.scale) && opts.scale > 0 ? opts.scale : 8;
  const border = Number.isFinite(opts.border) && opts.border >= 0
    ? opts.border : QR_QUIET_ZONE_MODULES;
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
const wiredQrOverlays = new WeakSet();
// Wave 57 Task 349 + Wave 59: khule QR dialog ka stack
const openQrStack = [];
// Ek hi keydown event saare doc handler tak jaata
const handledQrKeyEvents = new WeakSet();
function pruneQrStack() {
  for (let i = openQrStack.length - 1; i >= 0; i--) {
    if (openQrStack[i].overlay.hidden !== false) openQrStack.splice(i, 1);
  }
}
export function wireShareQrZoom({ qrEl, zoomButton, overlay, closeButton, doc } = {}) {
  if (!zoomButton || !overlay) return null;
  const isOpen = () => overlay.hidden === false;
  // Wave 59: focus ke kaabil hai ya nahi — disabled/chhupa/DOM se
  const focusUsable = (node) => {
    if (!node || node.disabled || node.hidden === true ||
        node.isConnected === false) return false;
    try { return !node.closest?.('[hidden]'); } catch { return true; }
  };
  // Trap ke andar focus: band button, warna overlay khud
  const focusInside = () => {
    // Hidden band button par focus() asal browser mein
    if (closeButton && !closeButton.disabled &&
        closeButton.isConnected !== false) {
      try { closeButton.focus?.(); } catch { /* neeche overlay fallback */ }
      if (!doc || doc.activeElement === closeButton) return;
    }
    try { overlay.tabIndex = -1; } catch { /* chup */ }
    try { overlay.focus?.(); } catch { /* focus best-effort hai */ }
  };
  const entry = { overlay, focusInside };
  const pushStack = () => {
    if (!openQrStack.some((e) => e.overlay === overlay)) {
      openQrStack.push(entry);
    }
  };
  const open = () => {
    overlay.hidden = false;
    pushStack();
    zoomButton.setAttribute?.('aria-expanded', 'true');
    focusInside();
  };
  const close = () => {
    pruneQrStack();
    const at = openQrStack.findIndex((e) => e.overlay === overlay);
    const wasTop = at >= 0 && at === openQrStack.length - 1;
    if (at >= 0) openQrStack.splice(at, 1);
    if (!isOpen()) return;
    overlay.hidden = true;
    zoomButton.setAttribute?.('aria-expanded', 'false');
    let back = true;
    try {
      const active = doc?.activeElement;
      if (active && active !== doc?.body && active !== closeButton &&
          active !== overlay && !overlay.contains?.(active)) back = false;
    } catch { /* focus jaanch fail: purana vyavhaar */ }
    if (!back) return;
    pruneQrStack();
    const remaining = openQrStack[openQrStack.length - 1];
    // Neeche wala band hua aur upar wala modal abhi khula
    if (remaining && !wasTop) { remaining.focusInside(); return; }
    // Wave 57
    if (zoomButton.isConnected !== false) {
      try { zoomButton.focus?.(); } catch { /* neeche ghar fallback */ }
      if (!doc || doc.activeElement === zoomButton) return;
    }
    // Opener disabled/chhupa/gaya hai ya focus laga hi
    if (remaining) { remaining.focusInside(); return; }
    let home = null;
    try { home = doc?.getElementById?.('game'); } catch { /* chup */ }
    if (home && home !== zoomButton && focusUsable(home) &&
        !overlay.contains?.(home)) {
      try { home.focus?.(); } catch { /* focus best-effort hai */ }
    }
  };
  if (!wiredQrOverlays.has(overlay)) {
    wiredQrOverlays.add(overlay);
    zoomButton.addEventListener?.('click', open);
    qrEl?.addEventListener?.('click', open);
    closeButton?.addEventListener?.('click', close);
    overlay.addEventListener?.('click', (event) => {
      if (event?.target === overlay) close();
    });
    doc?.addEventListener?.('keydown', (event) => {
      if (event && handledQrKeyEvents.has(event)) return;
      pruneQrStack();
      // Bahar se hidden=false karke khola gaya ho to stack
      if (isOpen()) pushStack();
      const top = openQrStack[openQrStack.length - 1];
      if (!top || top.overlay !== overlay) return;
      // Wave 59: Ctrl/Meta/Alt wala ya IME composing key modal ka
      const plain = !event?.ctrlKey && !event?.metaKey &&
        !event?.altKey && !event?.isComposing && event?.keyCode !== 229;
      if (event?.key === 'Escape') {
        // Neeche wale dialog (card) ne ye Escape pehle hi
        if (event.defaultPrevented || !plain) return;
        handledQrKeyEvents.add(event);
        try { event.preventDefault?.(); } catch { /* chup */ }
        // Dabaye rakha Escape: repeat dusra dialog band na
        if (!event.repeat) close();
      } else if (event?.key === 'Tab' && isOpen() && plain) {
        handledQrKeyEvents.add(event);
        try { event.preventDefault?.(); } catch { /* chup */ }
        focusInside();
      }
    });
  }
  return { open, close, isOpen };
}
