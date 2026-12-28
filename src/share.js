import { validateGame, MAX_JSON_BYTES } from './schema.js';
import { sanitizeGame, importGameJSON } from './transfer.js';
import { tri, triTable } from './strings.js'; // Task 171: compact [hi, en, hinglish] rows

/**
 * Long-link warning thresholds (Task 178) — measured limits, and
 * the warning never blocks sharing. Tier 1 (QR): byte-mode QR at
 * EC level M holds at most 2,331 payload bytes even at version 40
 * (qr.js QR_MAX_PAYLOAD_BYTES; duplicated here because qr.js is
 * lazy-loaded — a test pins the two equal). Past this, no single
 * QR code can carry the link.
 */
export const SHARE_QR_LIMIT_BYTES = 2331;
/**
 * Tier 2 (very long): ~8 KB is the common per-field limit a pasted
 * link travels through (Apache LimitRequestFieldSize default 8190
 * bytes, nginx large_client_header_buffers default 8k); chat and
 * link-preview apps increasingly truncate/refuse URLs past it.
 * The #fragment is not sent to the origin — the risk is apps
 * mangling the link. Warn past this many chars, still return it.
 */
export const SHARE_URL_CAP = 8000;
/**
 * Hard cap on the base64url payload length, checked before decoding.
 * Sized to admit the largest legal game stored raw:
 * ceil((512 KiB frame) * 4/3) ~= 699,064 chars, plus headroom.
 */
export const MAX_SHARE_PAYLOAD_CHARS = 720000;
/**
 * Whole-input cap for decodeShareHash/isShareHash, checked BEFORE any
 * trim/split copies the string. Payload cap plus generous room for a
 * full URL base + extra hash params around it.
 */
export const MAX_SHARE_INPUT_CHARS = MAX_SHARE_PAYLOAD_CHARS + 8192;
/** Base URLs longer than this are not real share targets. */
const MAX_BASE_URL_CHARS = 8192;
export const SHARE_HASH_PREFIX = '#g=g1.';
const FRAME_MAGIC = 0x4b; // 'K'
const FRAME_VERSION_V1 = 1; // methods 0/1 over plain JSON bytes
const FRAME_VERSION_V2 = 2; // methods 2/3/4 over dictionary bytes
const METHOD_RAW = 0;
const METHOD_LZ77 = 1;
const METHOD_DICT_RAW = 2;
const METHOD_DICT_LZ77 = 3;
const METHOD_DICT_HUFFMAN = 4;
const MAX_NAME_CHARS = 80;

function err(code, message) {
  return { code, path: '', message };
}

function byteLength(text) {
  return new TextEncoder().encode(text).length;
}

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(bytes) {
  let crc = -1;
  for (let i = 0; i < bytes.length; i++) {
    crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ bytes[i]) & 0xff];
  }
  return (crc ^ -1) >>> 0;
}

const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const B64_VALUES = (() => {
  const map = new Int16Array(128).fill(-1);
  for (let i = 0; i < B64_ALPHABET.length; i++) map[B64_ALPHABET.charCodeAt(i)] = i;
  return map;
})();

function base64UrlEncode(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const has1 = i + 1 < bytes.length;
    const has2 = i + 2 < bytes.length;
    const b1 = has1 ? bytes[i + 1] : 0;
    const b2 = has2 ? bytes[i + 2] : 0;
    out += B64_ALPHABET[b0 >> 2];
    out += B64_ALPHABET[((b0 & 3) << 4) | (b1 >> 4)];
    if (has1) out += B64_ALPHABET[((b1 & 15) << 2) | (b2 >> 6)];
    if (has2) out += B64_ALPHABET[b2 & 63];
  }
  return out;
}

/** Strict decode; returns Uint8Array or null on any invalid input. */
function base64UrlDecode(text) {
  let s = text;
  if (s.endsWith('==')) s = s.slice(0, -2);
  else if (s.endsWith('=')) s = s.slice(0, -1);
  if (s.length === 0 || s.length % 4 === 1) return null;
  const out = new Uint8Array(Math.floor((s.length * 6) / 8));
  let acc = 0;
  let accBits = 0;
  let pos = 0;
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i);
    const value = code < 128 ? B64_VALUES[code] : -1;
    if (value < 0) return null;
    acc = (acc << 6) | value;
    accBits += 6;
    if (accBits >= 8) {
      accBits -= 8;
      out[pos++] = (acc >> accBits) & 0xff;
    }
  }
  if (accBits > 0 && (acc & ((1 << accBits) - 1)) !== 0) return null;
  return pos === out.length ? out : out.slice(0, pos);
}

function writeVarint(out, value) {
  let v = value;
  do {
    let byte = v & 0x7f;
    v = Math.floor(v / 128);
    if (v > 0) byte |= 0x80;
    out.push(byte);
  } while (v > 0);
}

/** Returns { value, next } or null when truncated / absurdly long. */
function readVarint(bytes, start) {
  let value = 0;
  let shift = 1;
  for (let i = start; i < bytes.length && i < start + 5; i++) {
    const byte = bytes[i];
    value += (byte & 0x7f) * shift;
    if ((byte & 0x80) === 0) return { value, next: i + 1 };
    shift *= 128;
  }
  return null;
}

const LZ_WINDOW = 65535;
const LZ_MIN_MATCH = 3;
const LZ_HASH_BITS = 15;
const LZ_HASH_SIZE = 1 << LZ_HASH_BITS;
const LZ_MAX_CHAIN = 128;
const LZ_GOOD_LENGTH = 64;

function lzHash(bytes, i) {
  const v = (bytes[i] << 16) ^ (bytes[i + 1] << 8) ^ bytes[i + 2];
  return (v * 2654435761 >>> 0) >> (32 - LZ_HASH_BITS);
}

/**
 * LZ77 tokenise with hash chains + one-step lazy matching (Task 182):
 * when the match starting one byte later is longer, emit a literal
 * first — greedy parsing alone left ~3% on the table. Deterministic:
 * same input, same tokens, on every engine. Tokens are
 * { lit: byte } or { len, offset }; `maxMatch` caps match length
 * (258 for the Huffman alphabet, unbounded for the byte format).
 */
function lzTokenise(bytes, maxMatch = Infinity, maxOffset = LZ_WINDOW) {
  const n = bytes.length;
  const tokens = [];
  const head = new Int32Array(LZ_HASH_SIZE).fill(-1);
  const prev = new Int32Array(n).fill(-1);
  const insert = (i) => {
    if (i + LZ_MIN_MATCH > n) return;
    const h = lzHash(bytes, i);
    prev[i] = head[h];
    head[h] = i;
  };
  const findMatch = (i) => {
    let bestLen = 0;
    let bestOffset = 0;
    if (i + LZ_MIN_MATCH <= n) {
      let candidate = head[lzHash(bytes, i)];
      let chain = 0;
      const maxLen = Math.min(n - i, maxMatch);
      const chainLimit = n > 32768 ? 32 : LZ_MAX_CHAIN;
      while (candidate >= 0 && chain < chainLimit) {
        const offset = i - candidate;
        if (offset > maxOffset) break; // chain is newest-first
        if (bestLen > 0 && bytes[candidate + bestLen] !== bytes[i + bestLen]) {
          candidate = prev[candidate];
          chain++;
          continue;
        }
        let len = 0;
        while (len < maxLen && bytes[candidate + len] === bytes[i + len]) len++;
        if (len > bestLen) {
          bestLen = len;
          bestOffset = offset;
          if (len >= maxLen || len >= LZ_GOOD_LENGTH) break;
        }
        candidate = prev[candidate];
        chain++;
      }
    }
    return [bestLen, bestOffset];
  };

  let i = 0;
  while (i < n) {
    const [len, offset] = findMatch(i);
    if (len >= LZ_MIN_MATCH && len < maxMatch && i + 1 < n) {
      insert(i); // so the i+1 search can match against position i
      const [nextLen] = findMatch(i + 1);
      if (nextLen > len) {
        tokens.push({ lit: bytes[i] });
        i += 1;
        continue;
      }
      tokens.push({ len, offset });
      for (let j = i + 1; j < i + len; j++) insert(j);
      i += len;
    } else if (len >= LZ_MIN_MATCH) {
      tokens.push({ len, offset });
      for (let j = i; j < i + len; j++) insert(j);
      i += len;
    } else {
      tokens.push({ lit: bytes[i] });
      insert(i);
      i += 1;
    }
  }
  return tokens;
}

/** Byte-format LZ77 payload (methods 1/3) from a token stream. */
function lzCompressTokens(tokens) {
  const out = [];
  let flagPos = -1;
  let flagBit = 0;
  const beginToken = (isLiteral) => {
    if (flagBit === 0) {
      flagPos = out.length;
      out.push(0);
    }
    if (isLiteral) out[flagPos] |= 1 << flagBit;
    flagBit = (flagBit + 1) & 7;
  };
  for (const token of tokens) {
    if (token.lit !== undefined) {
      beginToken(true);
      out.push(token.lit);
    } else {
      beginToken(false);
      out.push((token.offset >> 8) & 0xff, token.offset & 0xff);
      const code = token.len - LZ_MIN_MATCH;
      if (code < 255) {
        out.push(code);
      } else {
        out.push(255);
        writeVarint(out, code - 255);
      }
    }
  }
  return Uint8Array.from(out);
}
function lzCompress(bytes) {
  return lzCompressTokens(lzTokenise(bytes));
}

/**
 * Decompress into exactly `expectedLength` bytes. Returns null on any
 * inconsistency (truncation, bad offset, overrun, trailing garbage) —
 * output is preallocated at the capped expected length, never grown.
 */
function lzDecompress(payload, expectedLength) {
  const out = new Uint8Array(expectedLength);
  let pos = 0; // write position
  let i = 0; // read position
  while (pos < expectedLength) {
    if (i >= payload.length) return null;
    const flag = payload[i++];
    for (let bit = 0; bit < 8 && pos < expectedLength; bit++) {
      if (flag & (1 << bit)) {
        if (i >= payload.length) return null;
        out[pos++] = payload[i++];
      } else {
        if (i + 2 >= payload.length) return null;
        const offset = (payload[i] << 8) | payload[i + 1];
        const code = payload[i + 2];
        i += 3;
        let length = code + LZ_MIN_MATCH;
        if (code === 255) {
          const extra = readVarint(payload, i);
          if (!extra) return null;
          length += extra.value;
          i = extra.next;
        }
        if (offset < 1 || offset > pos) return null;
        if (pos + length > expectedLength) return null;
        for (let j = 0; j < length; j++) {
          out[pos] = out[pos - offset];
          pos++;
        }
      }
    }
  }
  return i === payload.length ? out : null;
}

const DICT_TOKENS = [
  '{"id":"', '","type":"', '","x":', ',"y":', ',"props":{',
  '{"version":1,"tileSize":32,"width":', ',"height":', ',"name":"',
  '","layers":{"background":[', '],"solid":[', '],"foreground":[',
  ']},"entities":[', '],"settings":{', '},"rules":[', ']}',
  ',"textHi":"', ',"textEn":"', ',"value":', ',"keyId":"', '"}',
  ',"lives":', ',"timeLimitSec":',
];

function dictSubstitute(jsonText) {
  let out = jsonText;
  for (let i = 0; i < DICT_TOKENS.length; i++) {
    out = out.split(DICT_TOKENS[i]).join(String.fromCharCode(i + 1));
  }
  return out;
}

/**
 * Inverse of dictSubstitute, with an expansion cap: a crafted frame
 * of nothing but token bytes would otherwise expand ~22x past the
 * JSON size cap. Returns null when expansion exceeds `maxChars`.
 * Single left-to-right pass; expanded text is never rescanned.
 */
function dictExpand(text, maxChars) {
  let out = '';
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 1 && code <= DICT_TOKENS.length) {
      out += text.slice(start, i) + DICT_TOKENS[code - 1];
      if (out.length > maxChars) return null;
      start = i + 1;
    }
  }
  out += text.slice(start);
  return out.length > maxChars ? null : out;
}

const HUFF_LIT_LENGTHS_HEX =
  'd787889999999999a9bb8b9dcccccccc585bbbbabbbb489b76677758886bbbbbbaa9baba9aababbaabba8b9abbbbbbbbb587658766a867667b6667888899b6bc9a8bbaa89ab9a9bbbbb9a9a9bb9a9bbab9bb579b9b9a9b8b8b8bb99b89bb9b99bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb5babbbbbbbbbbbbbbbbbbbbbbbbbbbbb8565668888999999b9aa989aa99a97';
const HUFF_OFF_LENGTHS_HEX = '938975553545454544445876899888';
const HUFF_LEN_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const HUFF_LEN_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const HUFF_OFF_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const HUFF_OFF_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const HUFF_END_SYMBOL = 256;
const HUFF_MAX_MATCH = 258;
const HUFF_MAX_OFFSET = 32768; // offset alphabet ceiling (24577 + 2^13 - 1)

/**
 * Canonical codes from code lengths. Returns { lengths, codes,
 * counts, symbols } (symbols sorted by length then symbol, for the
 * bit-by-bit decoder), or null if the lengths are not a complete
 * prefix code (Kraft sum != 1) — a broken static table then simply
 * disables the Huffman candidate instead of emitting bad links.
 */
function buildHuffman(lengthsHex) {
  const lengths = [...lengthsHex].map((c) => parseInt(c, 16));
  const maxLen = Math.max(...lengths);
  const counts = new Array(maxLen + 1).fill(0);
  for (const len of lengths) {
    if (!Number.isInteger(len) || len < 1 || len > 15) return null;
    counts[len]++;
  }
  let kraft = 0;
  for (let len = 1; len <= maxLen; len++) kraft += counts[len] * 2 ** (maxLen - len);
  if (kraft !== 2 ** maxLen) return null;
  const nextCode = new Array(maxLen + 1).fill(0);
  let code = 0;
  for (let len = 1; len <= maxLen; len++) {
    code = (code + counts[len - 1]) << 1;
    nextCode[len] = code;
  }
  const codes = new Array(lengths.length);
  const symbols = [];
  for (let len = 1; len <= maxLen; len++) {
    for (let sym = 0; sym < lengths.length; sym++) {
      if (lengths[sym] === len) {
        codes[sym] = nextCode[len]++;
        symbols.push(sym);
      }
    }
  }
  return { lengths, codes, counts, symbols, maxLen };
}

let huffmanTables = null; // built once, lazily
function getHuffmanTables() {
  if (!huffmanTables) {
    const lit = buildHuffman(HUFF_LIT_LENGTHS_HEX);
    const off = buildHuffman(HUFF_OFF_LENGTHS_HEX);
    huffmanTables = lit && off ? { lit, off } : { broken: true };
  }
  return huffmanTables.broken ? null : huffmanTables;
}

function huffLengthSymbol(len) {
  let s = HUFF_LEN_BASE.length - 1;
  while (s > 0 && HUFF_LEN_BASE[s] > len) s--;
  return s;
}
function huffOffsetSymbol(offset) {
  let s = HUFF_OFF_BASE.length - 1;
  while (s > 0 && HUFF_OFF_BASE[s] > offset) s--;
  return s;
}

/** Bit-pack the LZ token stream; null if the static table is broken. */
function huffmanCompress(tokens) {
  const tables = getHuffmanTables();
  if (!tables) return null;
  const out = [];
  let acc = 0; // bit accumulator, LSB-first; flushed a byte at a time
  let accBits = 0;
  const writeBits = (value, count) => {
    acc |= value << accBits;
    accBits += count;
    while (accBits >= 8) {
      out.push(acc & 0xff);
      acc >>= 8;
      accBits -= 8;
    }
  };
  const writeCode = (table, sym) => {
    const len = table.lengths[sym];
    let reversed = 0;
    let code = table.codes[sym];
    for (let i = 0; i < len; i++) {
      reversed = (reversed << 1) | (code & 1);
      code >>= 1;
    }
    writeBits(reversed, len);
  };
  for (const token of tokens) {
    if (token.lit !== undefined) {
      writeCode(tables.lit, token.lit);
    } else {
      const lenSym = huffLengthSymbol(token.len);
      writeCode(tables.lit, 257 + lenSym);
      if (HUFF_LEN_EXTRA[lenSym]) {
        writeBits(token.len - HUFF_LEN_BASE[lenSym], HUFF_LEN_EXTRA[lenSym]);
      }
      const offSym = huffOffsetSymbol(token.offset);
      writeCode(tables.off, offSym);
      if (HUFF_OFF_EXTRA[offSym]) {
        writeBits(token.offset - HUFF_OFF_BASE[offSym], HUFF_OFF_EXTRA[offSym]);
      }
    }
  }
  writeCode(tables.lit, HUFF_END_SYMBOL);
  if (accBits > 0) out.push(acc & 0xff); // zero padding in final byte
  return Uint8Array.from(out);
}

/**
 * Inverse of huffmanCompress into exactly `expectedLength` bytes.
 * Hostile-input safe: output preallocated at the capped length,
 * every read bounds-checked, match offset/length validated before
 * copying, end symbol required, no trailing bytes, zero padding.
 * Returns null on any inconsistency.
 */
function huffmanDecompress(payload, expectedLength) {
  const tables = getHuffmanTables();
  if (!tables) return null;
  const out = new Uint8Array(expectedLength);
  let pos = 0;
  let bitPos = 0;
  const totalBits = payload.length * 8;
  const readBit = () => {
    if (bitPos >= totalBits) return -1;
    const bit = (payload[bitPos >> 3] >> (bitPos & 7)) & 1;
    bitPos++;
    return bit;
  };
  const readBits = (count) => {
    let value = 0;
    for (let i = 0; i < count; i++) {
      const bit = readBit();
      if (bit < 0) return -1;
      value |= bit << i;
    }
    return value;
  };
  const readSymbol = (table) => {
    let code = 0;
    let first = 0;
    let index = 0;
    for (let len = 1; len <= table.maxLen; len++) {
      const bit = readBit();
      if (bit < 0) return -1;
      code |= bit;
      const count = table.counts[len];
      if (code - count < first) return table.symbols[index + (code - first)];
      index += count;
      first = (first + count) << 1;
      code <<= 1;
    }
    return -1;
  };
  for (;;) {
    const sym = readSymbol(tables.lit);
    if (sym < 0) return null;
    if (sym === HUFF_END_SYMBOL) break;
    if (sym < 256) {
      if (pos >= expectedLength) return null;
      out[pos++] = sym;
    } else {
      const lenSym = sym - 257;
      if (lenSym >= HUFF_LEN_BASE.length) return null;
      let length = HUFF_LEN_BASE[lenSym];
      if (HUFF_LEN_EXTRA[lenSym]) {
        const extra = readBits(HUFF_LEN_EXTRA[lenSym]);
        if (extra < 0) return null;
        length += extra;
      }
      const offSym = readSymbol(tables.off);
      if (offSym < 0 || offSym >= HUFF_OFF_BASE.length) return null;
      let offset = HUFF_OFF_BASE[offSym];
      if (HUFF_OFF_EXTRA[offSym]) {
        const extra = readBits(HUFF_OFF_EXTRA[offSym]);
        if (extra < 0) return null;
        offset += extra;
      }
      if (offset < 1 || offset > pos) return null;
      if (pos + length > expectedLength) return null;
      for (let j = 0; j < length; j++) {
        out[pos] = out[pos - offset];
        pos++;
      }
    }
  }
  if (pos !== expectedLength) return null;
  if (Math.ceil(bitPos / 8) !== payload.length) return null;
  if (bitPos % 8 !== 0 && payload[payload.length - 1] >> (bitPos % 8) !== 0) {
    return null;
  }
  return out;
}

function buildFrame(version, method, original, payload) {
  const header = [FRAME_MAGIC, version, method];
  writeVarint(header, original.length);
  const crc = crc32(original);
  header.push((crc >>> 24) & 0xff, (crc >>> 16) & 0xff, (crc >>> 8) & 0xff, crc & 0xff);
  const frame = new Uint8Array(header.length + payload.length);
  frame.set(header, 0);
  frame.set(payload, header.length);
  return frame;
}

/**
 * Encode JSON text as the smallest frame candidate (Task 182):
 * v1 raw/LZ77 over plain bytes (pre-182 format, still emitted when
 * it wins) and v2 raw/LZ77/Huffman over dictionary-substituted
 * bytes. Ties prefer the older version, so links only ever shrink.
 */
function encodeFrame(jsonText, jsonBytes) {
  const candidates = [
    buildFrame(FRAME_VERSION_V1, METHOD_RAW, jsonBytes, jsonBytes),
    buildFrame(FRAME_VERSION_V1, METHOD_LZ77, jsonBytes, lzCompress(jsonBytes)),
  ];
  const dictBytes = new TextEncoder().encode(dictSubstitute(jsonText));
  const dictTokens = lzTokenise(dictBytes, HUFF_MAX_MATCH, HUFF_MAX_OFFSET);
  candidates.push(
    buildFrame(FRAME_VERSION_V2, METHOD_DICT_RAW, dictBytes, dictBytes),
    buildFrame(FRAME_VERSION_V2, METHOD_DICT_LZ77, dictBytes, lzCompressTokens(dictTokens))
  );
  const huffman = huffmanCompress(dictTokens);
  if (huffman) {
    candidates.push(
      buildFrame(FRAME_VERSION_V2, METHOD_DICT_HUFFMAN, dictBytes, huffman)
    );
  }
  let best = candidates[0];
  for (const candidate of candidates) {
    if (candidate.length < best.length) best = candidate;
  }
  return best;
}

/**
 * Returns { bytes, dictionary } or { error } — caps enforced before
 * decompression. `bytes` is plain JSON bytes for v1 frames and
 * dictionary-substituted bytes for v2 (caller expands, with cap).
 * Both generations decode forever: old shared links keep working.
 */
function decodeFrame(frame) {
  if (frame.length < 4) return { error: err('SHARE_CORRUPT', 'share payload too short') };
  const version = frame[1];
  const method = frame[2];
  const knownMethod =
    frame[0] === FRAME_MAGIC &&
    ((version === FRAME_VERSION_V1 && (method === METHOD_RAW || method === METHOD_LZ77)) ||
      (version === FRAME_VERSION_V2 &&
        (method === METHOD_DICT_RAW ||
          method === METHOD_DICT_LZ77 ||
          method === METHOD_DICT_HUFFMAN)));
  if (!knownMethod) {
    return { error: err('SHARE_BAD_FORMAT', 'not a Kheluma share payload (bad magic/version/method)') };
  }
  const lengthField = readVarint(frame, 3);
  if (!lengthField) return { error: err('SHARE_CORRUPT', 'truncated share header') };
  const originalLength = lengthField.value;
  if (originalLength > MAX_JSON_BYTES) {
    return {
      error: err('SHARE_TOO_LARGE', `shared game exceeds ${MAX_JSON_BYTES} bytes`),
    };
  }
  const crcStart = lengthField.next;
  if (crcStart + 4 > frame.length) {
    return { error: err('SHARE_CORRUPT', 'truncated share header') };
  }
  const expectedCrc =
    ((frame[crcStart] << 24) |
      (frame[crcStart + 1] << 16) |
      (frame[crcStart + 2] << 8) |
      frame[crcStart + 3]) >>>
    0;
  const payload = frame.slice(crcStart + 4);
  let bytes;
  if (method === METHOD_RAW || method === METHOD_DICT_RAW) {
    if (payload.length !== originalLength) {
      return { error: err('SHARE_CORRUPT', 'share payload length mismatch') };
    }
    bytes = payload;
  } else if (method === METHOD_DICT_HUFFMAN) {
    bytes = huffmanDecompress(payload, originalLength);
    if (!bytes) return { error: err('SHARE_CORRUPT', 'share payload is corrupt or truncated') };
  } else {
    bytes = lzDecompress(payload, originalLength);
    if (!bytes) return { error: err('SHARE_CORRUPT', 'share payload is corrupt or truncated') };
  }
  if (crc32(bytes) !== expectedCrc) {
    return { error: err('SHARE_CORRUPT', 'share payload checksum mismatch (link damaged?)') };
  }
  return { bytes, dictionary: version === FRAME_VERSION_V2 };
}

/**
 * Length warning for a finished share `url` (Task 178), or null
 * when short enough for everything. Pure, never throws.
 * { level:'qr'|'long', chars, bytes, hi, en, hinglish } — 'qr'
 * past SHARE_QR_LIMIT_BYTES (no QR fits), 'long' past
 * SHARE_URL_CAP (apps may truncate too). Texts carry the length
 * + HTML-file advice in 3 languages; callers still share as-is.
 */
export function shareLinkLengthWarning(url) {
  if (typeof url !== 'string' || url.length === 0) return null;
  const chars = url.length;
  const bytes = byteLength(url);
  if (chars > SHARE_URL_CAP) {
    return {
      level: 'long',
      chars,
      bytes,
      ...tri(
        `लिंक बहुत लंबा है (${chars} अक्षर) — QR कोड नहीं बनेगा और कुछ ऐप इसे काट सकते हैं। छोटा लेवल बनाओ या ‘HTML गेम निकालो’ से HTML फ़ाइल उतारकर भेजो।`,
        `This link is very long (${chars} chars) — no QR code can hold it and some apps may truncate it. Make the level smaller, or download the HTML file (‘Export HTML game’) and send that instead.`,
        `Link bahut lamba hai (${chars} akshar) — QR code nahi banega aur kuch apps ise kaat sakte hain. Chhota level banao ya ‘HTML game nikalo’ se HTML file utaarkar bhejo.`
      ),
    };
  }
  if (bytes > SHARE_QR_LIMIT_BYTES) {
    return {
      level: 'qr',
      chars,
      bytes,
      ...tri(
        `लिंक लंबा है (${chars} अक्षर) — इतना लंबा लिंक QR कोड में नहीं आएगा। लिंक कॉपी करके भेजो, या ‘HTML गेम निकालो’ से HTML फ़ाइल उतारकर भेजो।`,
        `This link is long (${chars} chars) — too long to fit in a QR code. Copy and send the link, or download the HTML file (‘Export HTML game’) and send that.`,
        `Link lamba hai (${chars} akshar) — itna lamba link QR code me nahi aayega. Link copy karke bhejo, ya ‘HTML game nikalo’ se HTML file utaarkar bhejo.`
      ),
    };
  }
  return null;
}

/**
 * Build a share link for `game`.
 * Returns { ok, url, hash, bytes, overCap, qrFits, warning, errors,
 * warnings }.
 * - `hash` is '#g=g1....'; `url` is baseUrl (any existing #fragment
 *   stripped) + hash. With no baseUrl, url === hash.
 * - `bytes` is the UTF-8 byte length of the full url.
 * - `overCap`: url > SHARE_URL_CAP chars. `qrFits`: bytes fit one
 *   QR code. `warning`: shareLinkLengthWarning(url) (null when
 *   short). Link returned either way — warn, never block.
 * - Invalid games return ok:false with schema errors and url/hash null.
 * The encoded game is the sanitised form (transfer.js), so decoding a
 * clean game reproduces it identically (same canonical hash).
 */
export function encodeShareLink(game, baseUrl = '') {
  const fail = (errors, warnings = []) => ({
    ok: false,
    url: null,
    hash: null,
    bytes: 0,
    overCap: false,
    qrFits: false,
    warning: null,
    errors,
    warnings,
  });

  if (
    typeof baseUrl !== 'string' ||
    baseUrl.length > MAX_BASE_URL_CHARS ||
    /[\s\u0000-\u001f\u007f]/.test(baseUrl)
  ) {
    return fail([err('SHARE_BAD_BASE', 'baseUrl must be a string without spaces/control chars')]);
  }
  const { ok, errors } = validateGame(game);
  if (!ok) return fail(errors);

  const { game: clean, warnings } = sanitizeGame(game);
  const json = JSON.stringify(clean);
  const jsonBytes = new TextEncoder().encode(json);
  if (jsonBytes.length > MAX_JSON_BYTES) {
    return fail(
      [err('SHARE_TOO_LARGE', `game exceeds ${MAX_JSON_BYTES} bytes`)],
      warnings
    );
  }
  const hash = SHARE_HASH_PREFIX + base64UrlEncode(encodeFrame(json, jsonBytes));
  const base = baseUrl.split('#')[0];
  const url = base + hash;
  const bytes = byteLength(url);
  return {
    ok: true,
    url,
    hash,
    bytes,
    overCap: url.length > SHARE_URL_CAP,
    qrFits: bytes <= SHARE_QR_LIMIT_BYTES,
    warning: shareLinkLengthWarning(url),
    errors: [],
    warnings,
  };
}

/** Extract the 'g1....' payload from a hash / full URL / bare payload. */
function extractPayload(input) {
  let s = input.trim();
  const hashIndex = s.indexOf('#');
  if (hashIndex >= 0) s = s.slice(hashIndex + 1);
  for (const part of s.split('&')) {
    if (part.startsWith('g=')) return part.slice(2);
  }
  return s; // bare payload, e.g. 'g1....'
}

/**
 * Decode a share hash (accepts '#g=g1....', a full URL containing it,
 * 'g=g1....', or the bare 'g1....' payload).
 * Returns { ok, game, errors, warnings } mirroring importGameJSON():
 * `game` is the sanitised, schema-valid game, or null when ok is false.
 * Hostile/oversize/corrupt input is rejected with named error codes;
 * size caps are enforced before decoding/decompressing.
 */
export function decodeShareHash(input) {
  const fail = (errors, warnings = []) => ({ ok: false, game: null, errors, warnings });
  if (typeof input !== 'string' || input.length === 0) {
    return fail([err('SHARE_EMPTY', 'no share payload found')]);
  }
  if (input.length > MAX_SHARE_INPUT_CHARS) {
    return fail([
      err('SHARE_TOO_LARGE', `share input exceeds ${MAX_SHARE_INPUT_CHARS} chars`),
    ]);
  }
  if (input.trim().length === 0) {
    return fail([err('SHARE_EMPTY', 'no share payload found')]);
  }
  const payload = extractPayload(input);
  if (!payload.startsWith('g1.')) {
    return fail([err('SHARE_BAD_FORMAT', 'share payload must start with "g1."')]);
  }
  const encoded = payload.slice(3);
  if (encoded.length > MAX_SHARE_PAYLOAD_CHARS) {
    return fail([
      err('SHARE_TOO_LARGE', `share payload exceeds ${MAX_SHARE_PAYLOAD_CHARS} chars`),
    ]);
  }
  const frame = base64UrlDecode(encoded);
  if (!frame) {
    return fail([err('SHARE_BAD_ENCODING', 'share payload is not valid base64url')]);
  }
  const decoded = decodeFrame(frame);
  if (decoded.error) return fail([decoded.error]);

  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(decoded.bytes);
  } catch {
    return fail([err('SHARE_BAD_UTF8', 'share payload is not valid UTF-8')]);
  }
  if (decoded.dictionary) {
    text = dictExpand(text, MAX_JSON_BYTES);
    if (text === null) {
      return fail([err('SHARE_TOO_LARGE', `shared game exceeds ${MAX_JSON_BYTES} bytes`)]);
    }
  }
  return importGameJSON(text);
}

/** True when a location hash looks like a Kheluma share link. */
export function isShareHash(input) {
  if (typeof input !== 'string' || input.length > MAX_SHARE_INPUT_CHARS) {
    return false;
  }
  const payload = extractPayload(input);
  return payload.startsWith('g1.') && payload.length > 3;
}

let remixCounter = 0;
function defaultRemixId() {
  remixCounter += 1;
  const rand = Math.floor(Math.random() * 0xffffff).toString(36);
  return `remix-${Date.now().toString(36)}-${remixCounter.toString(36)}-${rand}`;
}

/**
 * Deep-copy `game` as a remix: fresh objects everywhere (mutating the
 * copy never touches the original), a new local project `id`, and the
 * name suffixed ' (रीमिक्स)' (lang 'hi', default) or ' (Remix)' ('en').
 * The 80-char schema name cap is respected by trimming the base name.
 *
 * Note: schema v1 has no `id` field — the id here is the local project
 * id for storage.saveProject(copy, { id: copy.id }); transfer/share
 * sanitisation strips it, so it never leaks into exported/shared games.
 * Options: { lang = 'hi', idGen } (idGen injectable for tests).
 * Throws TypeError on a non-object game; otherwise returns the copy
 * (validate with validateGame() if the source was untrusted — a copy
 * of a decodeShareHash() result is already sanitised and valid).
 */
export function remixCopy(game, { lang = 'hi', idGen } = {}) {
  if (typeof game !== 'object' || game === null || Array.isArray(game)) {
    throw new TypeError('remixCopy: game must be an object');
  }
  const { game: copy } = sanitizeGame(game);
  const suffix = lang === 'en' ? ' (Remix)' : ' (रीमिक्स)';
  const baseName = typeof copy.name === 'string' && copy.name ? copy.name : 'मेरा गेम';
  copy.name = baseName.slice(0, MAX_NAME_CHARS - suffix.length).trimEnd() + suffix;
  copy.id = typeof idGen === 'function' ? idGen() : defaultRemixId();
  return copy;
}

/** Confirm messages per language, keyed by shareFlow() method. */
export const SHARE_MESSAGES = triTable({
  native: ["✅ शेयर हो गया — दोस्त को भेज दिया!", "✅ Shared — sent to your friend!", "✅ Share ho gaya — dost ko bhej diya!"],
  copy: ["✅ लिंक कॉपी हो गया — दोस्त को भेजो!", "✅ Link copied — send it to a friend!", "✅ Link copy ho gaya — dost ko bhejo!"],
  manual: ["📋 लिंक कॉपी नहीं हो पाया — नीचे वाले डिब्बे से कॉपी करके दोस्त को भेजो।", "📋 Could not copy the link — copy it from the box below and send it to a friend.", "📋 Link copy nahi ho paya — neeche wale dabbe se copy karke dost ko bhejo."],
  cancelled: ["शेयर रद्द कर दिया — कोई बात नहीं, लिंक नीचे वाले डिब्बे में है।", "Share cancelled — no problem, the link is in the box below.", "Share radd kar diya — koi baat nahi, link neeche wale dabbe me hai."],
});

function shareLang(lang) {
  return lang === 'en' || lang === 'hinglish' ? lang : 'hi';
}

/**
 * Share `url` (with optional `title`/`text`) the easiest way available.
 *
 *   const { method, message } = await shareFlow({
 *     navigator: window.navigator,   // optional; defaults to global
 *     clipboard: navigator.clipboard, // optional; defaults to navigator.clipboard
 *     url, title, text, lang,         // lang: 'hi' (default) | 'en' | 'hinglish'
 *   });
 *
 * Order: navigator.share (native sheet) -> clipboard copy -> manual.
 * Returns { method, message } where method is one of:
 *   'native'    native share sheet completed
 *   'copy'      link copied to the clipboard
 *   'manual'    nothing worked; show the link box for hand-copying
 *   'cancelled' user dismissed the native sheet (AbortError) — this is
 *               NOT an error and does not silently fall back to copying
 * Never throws: missing APIs, clipboard denial, bad input, even a
 * throwing getter all resolve to 'manual' (or 'cancelled' above).
 * Call it directly from the click/tap handler so the browser still
 * counts it as a user gesture for navigator.share.
 */
export async function shareFlow(input = {}) {
  const opts = input && typeof input === 'object' ? input : {};
  const messages = SHARE_MESSAGES[shareLang(opts.lang)];
  const done = (method) => ({ method, message: messages[method] });
  try {
    const url = typeof opts.url === 'string' ? opts.url.trim() : '';
    const title = typeof opts.title === 'string' ? opts.title : '';
    const text = typeof opts.text === 'string' ? opts.text : '';
    if (!url && !text) return done('manual');

    const nav =
      opts.navigator !== undefined ? opts.navigator : globalThis.navigator;
    const clipboard =
      opts.clipboard !== undefined ? opts.clipboard : nav?.clipboard;

    if (nav && typeof nav.share === 'function') {
      const payload = {};
      if (title) payload.title = title;
      if (text) payload.text = text;
      if (url) payload.url = url;
      let canShare = true;
      if (typeof nav.canShare === 'function') {
        try {
          canShare = nav.canShare(payload) !== false;
        } catch {
          canShare = false;
        }
      }
      if (canShare) {
        try {
          await nav.share(payload);
          return done('native');
        } catch (error) {
          if (error && error.name === 'AbortError') return done('cancelled');
        }
      }
    }

    const target = url || text;
    try {
      if (typeof clipboard === 'function') {
        await clipboard(target);
        return done('copy');
      }
      if (clipboard && typeof clipboard.writeText === 'function') {
        await clipboard.writeText(target);
        return done('copy');
      }
    } catch {
    }

    return done('manual');
  } catch {
    return done('manual');
  }
}
