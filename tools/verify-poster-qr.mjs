// Kheluma poster QR decode verify (Wave 19, Task 157).
// Zero dependencies, aur jaan-boojhkar src/qr.js (encoder) import
// NAHI karta: poster.html ke static QR SVG ko ulta decode karke
// payload padhta hai, taaki encoder mein bug ho to bhi ye pakde.
// (test/poster.test.js SVG ko encoder output se compare karta hai —
// woh drift pakadta hai, lekin encoder khud galat ho to dono galat
// hokar bhi match kar sakte hain. Ye tool woh gol-ghoomna todta hai.)
//
// Decode steps (QR spec ke hisaab se, sirf EC level M + byte mode —
// poster ka QR yahi hai; kuch aur mile to named error, chupchaap
// PASS kabhi nahi):
//   1. poster.html ke #qr-box SVG path se module grid banao
//      (quiet zone / border alag karke).
//   2. Format information (dono copies, BCH check) se EC level +
//      mask padho.
//   3. Data modules par mask ulta lagao, zigzag order mein
//      codewords padho.
//   4. Blocks de-interleave karo, har block ka Reed-Solomon
//      syndrome check karo (sab zero = codewords bilkul sahi).
//   5. Bitstream parse karo: byte mode, length, UTF-8 payload,
//      terminator + EC/11 padding bhi verify karo.
//   6. Decoded text expected URL se exact match karo, aur poster
//      par chhapa hua printed link bhi wahi ho ye check karo.
//
//   node tools/verify-poster-qr.mjs                 # poster.html
//   node tools/verify-poster-qr.mjs <file.html>     # koi aur file
//   node tools/verify-poster-qr.mjs --expect <url>  # expected badlo
//
// PASS ho to exit 0, FAIL ho to exit 1 + har wajah saaf line mein.
// Dhyaan: ye SOFTWARE decode hai. Asal phone camera se print/scan
// test alag cheez hai aur abhi UNTESTED hai — steps
// docs/POSTER-QR-SCAN-TEST-HINDI.md mein hain. Functions export hain
// taaki tests fixture HTML dekar bina asli file chhuye check kar
// saken (test/poster-qr-verify.test.js).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const EXPECTED_POSTER_URL = "https://kunal650.github.io/kheluma/";

// QR spec ke EC-level-M constants (index = version, 0 unused).
// Ye spec ki table hai, encoder ka code nahi — decoder ko block
// layout jaanna hi padega, warna de-interleave mumkin nahi.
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
// Format-information EC indicator bits -> level naam (QR spec).
const EC_LEVEL_BY_INDICATOR = { 0b00: "M", 0b01: "L", 0b11: "Q", 0b10: "H" };

export class QrVerifyError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "QrVerifyError";
    this.code = code;
  }
}

function fail(code, message) {
  throw new QrVerifyError(code, message);
}

// ---------------------------------------------------------- SVG -> grid
/**
 * poster HTML ke #qr-box wale SVG se QR module grid nikalo.
 * Returns { modules, size, version, border, pitch } jahan
 * modules[y][x] true = kaala module. Kuch bhi ajeeb mile to
 * QrVerifyError (named code ke saath) — andaza kabhi nahi.
 */
export function parsePosterQrSvg(html) {
  const src = String(html ?? "");
  const box = src.match(/id\s*=\s*"qr-box"[^>]*>([\s\S]*?)<\/div>/);
  if (!box) fail("QR_BOX_NOT_FOUND", 'HTML mein id="qr-box" wala hissa nahi mila');
  const svg = box[1].match(/<svg\b[^>]*>[\s\S]*?<\/svg>/);
  if (!svg) fail("QR_SVG_NOT_FOUND", "#qr-box ke andar <svg> nahi mila");
  const svgText = svg[0];

  const viewBox = svgText.match(/viewBox\s*=\s*"([\d.\s-]+)"/);
  if (!viewBox) fail("QR_NO_VIEWBOX", "QR SVG mein viewBox nahi hai");
  const vb = viewBox[1].trim().split(/\s+/).map(Number);
  if (vb.length !== 4 || vb[0] !== 0 || vb[1] !== 0 || vb[2] !== vb[3]) {
    fail("QR_BAD_VIEWBOX", `viewBox square/zero-origin nahi hai: "${viewBox[1]}"`);
  }
  const dim = vb[2];

  const pathMatch = svgText.match(/<path\b[^>]*\bd\s*=\s*"([^"]*)"/);
  if (!pathMatch) fail("QR_NO_PATH", "QR SVG mein <path d=...> nahi mila");
  const d = pathMatch[1];

  // Har kaala module ek segment hai: M<x> <y>h<pitch>v<pitch>h-<pitch>z
  const segment =
    /M(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)h(-?\d+(?:\.\d+)?)v(-?\d+(?:\.\d+)?)h(-?\d+(?:\.\d+)?)z/g;
  const cells = [];
  let pitch = null;
  for (const m of d.matchAll(segment)) {
    const [x, y, h1, v, h2] = m.slice(1).map(Number);
    if (pitch === null) pitch = h1;
    if (h1 !== pitch || v !== pitch || h2 !== -pitch || pitch <= 0) {
      fail("QR_BAD_SEGMENT", `module segment square/ek-size nahi hai: "${m[0]}"`);
    }
    cells.push([x, y]);
  }
  if (cells.length === 0) fail("QR_EMPTY_PATH", "QR path mein ek bhi module nahi hai");
  if (d.replace(segment, "") !== "") {
    fail("QR_UNPARSED_PATH", "QR path ka kuch hissa samajh nahi aaya — format badla hoga");
  }

  const grid = dim / pitch;
  if (!Number.isInteger(grid) || grid <= 0) {
    fail("QR_BAD_GRID", `viewBox ${dim} pitch ${pitch} se poora nahi bantta`);
  }
  // Quiet zone: sabse pehla kaala module finder ka kona hai, isliye
  // min coordinate hi border hai. Dono axes par barabar hona chahiye.
  const minX = Math.min(...cells.map(([x]) => x));
  const minY = Math.min(...cells.map(([, y]) => y));
  const maxX = Math.max(...cells.map(([x]) => x));
  const maxY = Math.max(...cells.map(([, y]) => y));
  const border = minX / pitch;
  if (!Number.isInteger(border) || border < 0 || minY !== minX) {
    fail("QR_BAD_BORDER", `quiet zone saaf nahi hai (minX=${minX}, minY=${minY}, pitch=${pitch})`);
  }
  const size = grid - border * 2;
  if (maxX !== (border + size - 1) * pitch || maxY !== (border + size - 1) * pitch) {
    fail("QR_BAD_BORDER", "kaale modules quiet zone ke andar simte hue nahi hain");
  }
  const version = (size - 17) / 4;
  if (!Number.isInteger(version) || version < 1 || version > 40) {
    fail("QR_BAD_SIZE", `module size ${size} kisi QR version (1-40) se match nahi karta`);
  }

  const modules = Array.from({ length: size }, () => new Array(size).fill(false));
  for (const [x, y] of cells) {
    const mx = x / pitch - border;
    const my = y / pitch - border;
    if (!Number.isInteger(mx) || !Number.isInteger(my)) {
      fail("QR_OFF_GRID", `module (${x},${y}) grid par nahi baithta`);
    }
    if (modules[my][mx]) fail("QR_DUPLICATE_MODULE", `module (${mx},${my}) do baar hai`);
    modules[my][mx] = true;
  }
  return { modules, size, version, border, pitch };
}

/** Poster par chhapa hua link text (class="printed-link"), ya null. */
export function extractPrintedLink(html) {
  const m = String(html ?? "").match(
    /class\s*=\s*"printed-link"[^>]*>([^<]+)</
  );
  return m ? m[1].trim() : null;
}

// ------------------------------------------------------- format info
function readFormatCopy(modules, size, copy) {
  let bits = 0;
  const put = (i, x, y) => {
    if (modules[y][x]) bits |= 1 << i;
  };
  if (copy === 0) {
    for (let i = 0; i <= 5; i++) put(i, 8, i);
    put(6, 8, 7);
    put(7, 8, 8);
    put(8, 7, 8);
    for (let i = 9; i < 15; i++) put(i, 14 - i, 8);
  } else {
    for (let i = 0; i < 8; i++) put(i, size - 1 - i, 8);
    for (let i = 8; i < 15; i++) put(i, 8, size - 15 + i);
  }
  return bits;
}

function formatBchOk(unmaskedBits) {
  const data = unmaskedBits >>> 10;
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  return (unmaskedBits & 0x3ff) === rem;
}

/** Format information se { ecLevel, mask } padho, BCH verify karke. */
export function decodeFormatInfo(modules) {
  const size = modules.length;
  const copies = [0, 1].map((copy) => {
    const unmasked = readFormatCopy(modules, size, copy) ^ 0x5412;
    return { unmasked, bchOk: formatBchOk(unmasked) };
  });
  const good = copies.filter((c) => c.bchOk);
  if (good.length === 0) {
    fail("QR_FORMAT_BCH", "format information ki dono copies BCH check mein fail hain — QR kharab hai");
  }
  if (good.length === 2 && good[0].unmasked !== good[1].unmasked) {
    fail("QR_FORMAT_DISAGREE", "format information ki dono copies alag-alag keh rahi hain");
  }
  const data = good[0].unmasked >>> 10;
  return {
    ecLevel: EC_LEVEL_BY_INDICATOR[data >>> 3],
    mask: data & 0b111,
    copiesOk: good.length,
  };
}

// ------------------------------------------------- function module map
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

/** Kaun se modules function (finder/timing/format/...) hain, data nahi. */
export function functionModuleMap(version, size) {
  const isFunction = Array.from({ length: size }, () =>
    new Array(size).fill(false)
  );
  const mark = (x, y) => {
    if (x >= 0 && x < size && y >= 0 && y < size) isFunction[y][x] = true;
  };
  const markRect = (x0, y0, x1, y1) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) mark(x, y);
  };
  // Timing patterns.
  for (let i = 0; i < size; i++) {
    mark(6, i);
    mark(i, 6);
  }
  // Finder + separator kone.
  markRect(0, 0, 7, 7);
  markRect(size - 8, 0, size - 1, 7);
  markRect(0, size - 8, 7, size - 1);
  // Format information + dark module.
  markRect(0, 8, 8, 8);
  markRect(8, 0, 8, 8);
  markRect(size - 8, 8, size - 1, 8);
  markRect(8, size - 8, 8, size - 1);
  // Alignment patterns (finder konon wale skip).
  const align = alignmentPositions(version, size);
  for (let i = 0; i < align.length; i++) {
    for (let j = 0; j < align.length; j++) {
      const skip =
        (i === 0 && j === 0) ||
        (i === 0 && j === align.length - 1) ||
        (i === align.length - 1 && j === 0);
      if (!skip) markRect(align[j] - 2, align[i] - 2, align[j] + 2, align[i] + 2);
    }
  }
  // Version information (version >= 7).
  if (version >= 7) {
    markRect(size - 11, 0, size - 9, 5);
    markRect(0, size - 11, 5, size - 9);
  }
  return isFunction;
}

function maskInverts(mask, x, y) {
  switch (mask) {
    case 0: return (x + y) % 2 === 0;
    case 1: return y % 2 === 0;
    case 2: return x % 3 === 0;
    case 3: return (x + y) % 3 === 0;
    case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
    case 5: { const p = x * y; return (p % 2) + (p % 3) === 0; }
    case 6: { const p = x * y; return ((p % 2) + (p % 3)) % 2 === 0; }
    default: { const p = x * y; return (((x + y) % 2) + (p % 3)) % 2 === 0; }
  }
}

/** Mask ulta lagakar zigzag order mein codewords padho. */
export function readCodewords(modules, version, mask) {
  const size = modules.length;
  const isFunction = functionModuleMap(version, size);
  const bits = [];
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5; // vertical timing column skip
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (isFunction[y][x]) continue;
        let dark = modules[y][x];
        if (maskInverts(mask, x, y)) dark = !dark;
        bits.push(dark ? 1 : 0);
      }
    }
  }
  const codewords = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    let byte = 0;
    for (let k = 0; k < 8; k++) byte = (byte << 1) | bits[i + k];
    codewords.push(byte);
  }
  const remainderBits = bits.slice(codewords.length * 8);
  return { codewords, remainderBits };
}

// ------------------------------------------- de-interleave + RS check
function rawDataModules(version) {
  let result = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const numAlign = Math.floor(version / 7) + 2;
    result -= (25 * numAlign - 10) * numAlign - 55;
    if (version >= 7) result -= 36;
  }
  return result;
}

/** Interleaved codewords ko wapas blocks mein baanto (EC M). */
export function deinterleaveBlocks(codewords, version) {
  const numBlocks = NUM_BLOCKS_M[version];
  const ecLen = EC_PER_BLOCK_M[version];
  const total = Math.floor(rawDataModules(version) / 8);
  if (codewords.length !== total) {
    fail(
      "QR_CODEWORD_COUNT",
      `version ${version} mein ${total} codewords hone chahiye, mile ${codewords.length}`
    );
  }
  const numShort = numBlocks - (total % numBlocks);
  const shortTotal = Math.floor(total / numBlocks);
  const blocks = [];
  for (let i = 0; i < numBlocks; i++) {
    const datLen = shortTotal - ecLen + (i >= numShort ? 1 : 0);
    blocks.push({ data: new Array(datLen), ec: new Array(ecLen) });
  }
  let k = 0;
  const maxDat = Math.max(...blocks.map((b) => b.data.length));
  for (let i = 0; i < maxDat; i++) {
    for (const block of blocks) {
      if (i < block.data.length) block.data[i] = codewords[k++];
    }
  }
  for (let i = 0; i < ecLen; i++) {
    for (const block of blocks) block.ec[i] = codewords[k++];
  }
  if (k !== total) fail("QR_DEINTERLEAVE", "de-interleave ke baad codewords bache/ghaate");
  return blocks;
}

// GF(256), primitive polynomial 0x11D, generator 2 — QR spec.
const GF_EXP = new Array(512);
const GF_LOG = new Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
}
function gfMul(a, b) {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

/**
 * Reed-Solomon syndrome: block (data+EC) polynomial ko generator ki
 * har root alpha^0..alpha^(ecLen-1) par evaluate karo. Sab zero =
 * ek bhi codeword kharab nahi hai.
 */
export function rsSyndromeOk(block) {
  const all = [...block.data, ...block.ec];
  for (let root = 0; root < block.ec.length; root++) {
    let acc = 0;
    for (const byte of all) acc = gfMul(acc, GF_EXP[root]) ^ byte;
    if (acc !== 0) return false;
  }
  return true;
}

// -------------------------------------------------------- payload parse
/** Data codewords se byte-mode payload padho + padding verify karo. */
export function parseBytePayload(dataCodewords, version) {
  const bits = [];
  for (const byte of dataCodewords) {
    for (let i = 7; i >= 0; i--) bits.push((byte >>> i) & 1);
  }
  let pos = 0;
  const take = (n) => {
    if (pos + n > bits.length) fail("QR_PAYLOAD_TRUNCATED", "payload bitstream adhoora hai");
    let value = 0;
    for (let i = 0; i < n; i++) value = (value << 1) | bits[pos++];
    return value;
  };
  const mode = take(4);
  if (mode !== 0b0100) {
    fail(
      "QR_UNSUPPORTED_MODE",
      `mode ${mode.toString(2).padStart(4, "0")} byte mode (0100) nahi hai — ye tool sirf byte mode decode karta hai`
    );
  }
  const length = take(version <= 9 ? 8 : 16);
  const bytes = new Uint8Array(length);
  for (let i = 0; i < length; i++) bytes[i] = take(8);
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    fail("QR_BAD_UTF8", "payload valid UTF-8 nahi hai");
  }
  // Terminator (zyada se zyada 4 zero bits), byte-align, phir
  // 0xEC / 0x11 pad bytes baari-baari — sab verify karo.
  let paddingOk = true;
  const terminator = Math.min(4, bits.length - pos);
  for (let i = 0; i < terminator; i++) if (take(1) !== 0) paddingOk = false;
  while (pos % 8 !== 0) if (take(1) !== 0) paddingOk = false;
  for (let pad = 0xec; pos < bits.length; pad ^= 0xec ^ 0x11) {
    if (take(8) !== pad) paddingOk = false;
  }
  return { text, byteLength: length, paddingOk };
}

/**
 * Module grid ko poora decode karo.
 * Returns { version, size, ecLevel, mask, formatCopiesOk, text,
 *           byteLength, rsOk, paddingOk, remainderOk, blockCount }
 */
export function decodeQrModules(modules, version) {
  const size = modules.length;
  const { ecLevel, mask, copiesOk } = decodeFormatInfo(modules);
  if (ecLevel !== "M") {
    fail("QR_UNSUPPORTED_EC", `EC level ${ecLevel} hai — ye tool sirf EC level M decode karta hai`);
  }
  const { codewords, remainderBits } = readCodewords(modules, version, mask);
  const blocks = deinterleaveBlocks(codewords, version);
  const rsOk = blocks.every(rsSyndromeOk);
  const dataCodewords = blocks.flatMap((b) => b.data);
  const { text, byteLength, paddingOk } = parseBytePayload(dataCodewords, version);
  return {
    version,
    size,
    ecLevel,
    mask,
    formatCopiesOk: copiesOk,
    text,
    byteLength,
    rsOk,
    paddingOk,
    remainderOk: remainderBits.every((b) => b === 0),
    blockCount: blocks.length,
  };
}

/**
 * Poster HTML verify karo: QR decode + expected URL match + printed
 * link match. Kabhi throw nahi karta — { ok, errors, ... } deta hai.
 */
export function verifyPosterQr(html, expected = EXPECTED_POSTER_URL) {
  const result = {
    ok: false,
    errors: [],
    expected,
    decoded: null,
    printedLink: extractPrintedLink(html),
    version: null,
    size: null,
    ecLevel: null,
    mask: null,
    formatCopiesOk: null,
    byteLength: null,
    rsOk: null,
    paddingOk: null,
    remainderOk: null,
    blockCount: null,
  };
  try {
    const { modules, version } = parsePosterQrSvg(html);
    const decoded = decodeQrModules(modules, version);
    Object.assign(result, {
      decoded: decoded.text,
      version: decoded.version,
      size: decoded.size,
      ecLevel: decoded.ecLevel,
      mask: decoded.mask,
      formatCopiesOk: decoded.formatCopiesOk,
      byteLength: decoded.byteLength,
      rsOk: decoded.rsOk,
      paddingOk: decoded.paddingOk,
      remainderOk: decoded.remainderOk,
      blockCount: decoded.blockCount,
    });
    if (!decoded.rsOk) {
      result.errors.push("Reed-Solomon syndrome zero nahi hai — koi codeword kharab hai");
    }
    if (!decoded.paddingOk) {
      result.errors.push("terminator/padding bytes (EC/11) sahi nahi hain");
    }
    if (!decoded.remainderOk) {
      result.errors.push("remainder bits zero nahi hain");
    }
    if (decoded.text !== expected) {
      result.errors.push(
        `decoded text expected se match nahi karta:\n  decoded:  ${decoded.text}\n  expected: ${expected}`
      );
    }
    if (result.printedLink === null) {
      result.errors.push('poster par printed link (class="printed-link") nahi mila');
    } else if (result.printedLink !== expected) {
      result.errors.push(
        `poster par chhapa link expected se alag hai: ${result.printedLink}`
      );
    }
  } catch (err) {
    if (err instanceof QrVerifyError) {
      result.errors.push(`[${err.code}] ${err.message}`);
    } else {
      result.errors.push(`[QR_UNEXPECTED] ${err?.message ?? err}`);
    }
  }
  result.ok = result.errors.length === 0;
  return result;
}

// ------------------------------------------------------------------ CLI
// CLI count roop (Wave 41 Task 269): block count 1 ho to "block 1"
// (poster ka asal QR abhi 1 block ka hai), 2+ par purana "blocks N"
// waisa hi. Modules hamesha 21x21 ya bade hain, isliye bahuvachan
// sahi jagah hai; "format copies BCH-ok N/2" jode ka label hai.
export function qrInfoLine(r) {
  return (
    `  QR: version ${r.version}, ${r.size}x${r.size} modules, EC level ${r.ecLevel}, ` +
    `mask ${r.mask}, format copies BCH-ok ${r.formatCopiesOk}/2, ` +
    `block${r.blockCount === 1 ? "" : "s"} ${r.blockCount}`
  );
}

// Decoded payload 1 byte ka ho sakta hai (--expect ek akshar wala
// QR): "1 byte", 0 aur 2+ par purana "N bytes" waisa hi.
export function decodedLine(byteLength, decoded) {
  return `  Decoded (${byteLength} byte${byteLength === 1 ? "" : "s"}): ${decoded}`;
}

function main(argv) {
  let file = null;
  let expected = EXPECTED_POSTER_URL;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--expect") {
      expected = argv[++i];
      if (!expected) {
        console.error("FAIL: --expect ke baad URL chahiye");
        return 1;
      }
    } else if (arg === "--help" || arg === "-h") {
      console.log(
        "Usage: node tools/verify-poster-qr.mjs [file.html] [--expect <url>]\n" +
          `Default file: poster.html, default expected: ${EXPECTED_POSTER_URL}`
      );
      return 0;
    } else if (arg.startsWith("-")) {
      console.error(`FAIL: anjaan option ${arg} (--help dekho)`);
      return 1;
    } else if (file === null) {
      file = arg;
    } else {
      console.error(`FAIL: ek se zyada file di gayi (${file}, ${arg})`);
      return 1;
    }
  }
  const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
  const path = file ?? join(repoRoot, "poster.html");
  let html;
  try {
    html = readFileSync(path, "utf8");
  } catch (err) {
    console.error(`FAIL: file padh nahi paya: ${path} (${err.code ?? err.message})`);
    return 1;
  }
  const r = verifyPosterQr(html, expected);
  console.log(`Poster QR decode verify — ${file ?? "poster.html"}`);
  if (r.version !== null) {
    console.log(qrInfoLine(r));
    console.log(
      `  Reed-Solomon syndrome: ${r.rsOk ? "sab zero (codewords sahi)" : "FAIL"}` +
        ` · padding: ${r.paddingOk ? "sahi" : "FAIL"}` +
        ` · remainder bits: ${r.remainderOk ? "zero" : "FAIL"}`
    );
    console.log(decodedLine(r.byteLength, r.decoded));
  }
  console.log(`  Expected:               ${r.expected}`);
  console.log(`  Printed link on poster: ${r.printedLink ?? "(nahi mila)"}`);
  if (r.ok) {
    console.log("PASS: poster QR decode hokar expected URL se exact match karta hai.");
  } else {
    for (const e of r.errors) console.log(`FAIL: ${e}`);
  }
  console.log(
    "Note: ye software decode hai. Asal phone camera se print/scan test abhi " +
      "UNTESTED hai — docs/POSTER-QR-SCAN-TEST-HINDI.md dekho."
  );
  return r.ok ? 0 : 1;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.exitCode = main(process.argv.slice(2));
}
