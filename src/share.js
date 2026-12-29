// Wave 58: chipke bare/viram/shabd
import { validateGame, MAX_JSON_BYTES, MAX_NAME_CHARS, cleanGameName } from './schema.js';
import { sanitizeGame, importGameJSON } from './transfer.js';
import { tri, triTable } from './strings.js'; // Task 171
export const SHARE_QR_LIMIT_BYTES = 2331;
export const SHARE_URL_CAP = 8000;
export const MAX_SHARE_PAYLOAD_CHARS = 720000;
export const MAX_SHARE_INPUT_CHARS = MAX_SHARE_PAYLOAD_CHARS + 8192;
const MAX_BASE_URL_CHARS = 8192;
export const SHARE_HASH_PREFIX = '#g=g1.';
const FRAME_MAGIC = 0x4b; // K
const FRAME_VERSION_V1 = 1; // methods 0/1, plain JSON
const FRAME_VERSION_V2 = 2; // methods 2/3/4, dictionary
const METHOD_RAW = 0;
const METHOD_LZ77 = 1;
const METHOD_DICT_RAW = 2;
const METHOD_DICT_LZ77 = 3;
const METHOD_DICT_HUFFMAN = 4;
function err(code, message) {
  return { code, path: '', message };
}
function byteLength(text) {
  return new TextEncoder().encode(text).length;
}
const fail = (errors, warnings = []) => ({ ok: false, game: null, errors, warnings });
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
        if (offset > maxOffset) break;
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
      insert(i);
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
function lzDecompress(payload, expectedLength) {
  const out = new Uint8Array(expectedLength);
  let pos = 0;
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
const HUFF_MAX_OFFSET = 32768;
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
let huffmanTables = null;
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
function huffmanCompress(tokens) {
  const tables = getHuffmanTables();
  if (!tables) return null;
  const out = [];
  let acc = 0;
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
  if (accBits > 0) out.push(acc & 0xff);
  return Uint8Array.from(out);
}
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
/* Build a share link for `game`. */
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
    /[\s\u0000-\u001f\u007f]/.test(baseUrl) ||
    /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(baseUrl) &&
      !/^(?:https?|file):\/\//i.test(baseUrl) ||
    /^[a-z][a-z0-9+.-]*:/i.test(baseUrl) &&
      !/^(?:https?|file):\/\//i.test(baseUrl)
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
const INVISIBLE_RE =
  /[\u0000-\u0008\u000e-\u001f\u007f-\u0084\u0086-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u206f\u3164\uffa0\ufff9-\ufffb\ufe00-\ufe0f\ufeff\u{1bca0}-\u{1bca3}\u{1d173}-\u{1d17a}\u{E0000}-\u{E007F}\u{E0100}-\u{E01EF}]/gu;
const NAMED_ENTITIES = {
  num: '#', equals: '=', period: '.', sol: '/', colon: ':', semi: ';',
  comma: ',', hyphen: '-', lowbar: '_', plus: '+', ast: '*', excl: '!',
  quest: '?', lpar: '(', rpar: ')', lsqb: '[', rsqb: ']', lcub: '{',
  rcub: '}', nbsp: ' ', ndash: '\u2013', mdash: '\u2014', hellip: '\u2026',
  laquo: '\u00ab', raquo: '\u00bb',
  thinsp: ' ', ensp: ' ', emsp: ' ', hairsp: ' ',
};
const DIGIT_BLOCK_ZEROS = [
  0x660, 0x6f0, 0x7c0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66,
  0xbe6, 0xc66, 0xce6, 0xd66, 0xde6, 0xe50, 0xed0, 0xf20,
  0x1040, 0x1090, 0x17e0, 0x1810, 0x1946, 0x19d0, 0x1a80,
  0x1a90, 0x1b50, 0x1bb0, 0x1c40, 0x1c50, 0xa620, 0xa8d0,
  0xa900, 0xa9d0, 0xa9f0, 0xaa50, 0xabf0, 0x104a0, 0x10d30,
  0x11066, 0x110f0, 0x11136, 0x111d0, 0x112f0, 0x11450,
  0x114d0, 0x11650, 0x116c0, 0x11730, 0x118e0, 0x11950,
  0x11c50, 0x11d50, 0x11da0, 0x11f50, 0x16a60, 0x16ac0,
  0x16b50, 0x1d7ce, 0x1d7d8, 0x1d7e2, 0x1d7ec, 0x1d7f6,
  0x1e140, 0x1e2f0, 0x1e4f0, 0x1e950, 0x1fbf0,
];
const DIGIT_ONES =
  DIGIT_BLOCK_ZEROS.map((z) => String.fromCodePoint(z + 1)).join('');
const DIGIT_ONE_RE =
  new RegExp(`([gG]\\s*)[${DIGIT_ONES}]\\p{M}*(?=\\s*[.:])`, 'gu');
const DIGIT_ALL = DIGIT_BLOCK_ZEROS
  .flatMap((z) => [...Array(10)].map((_, i) => String.fromCodePoint(z + i)))
  .join('');
const ND_KEYCAP_RE =
  new RegExp(`([${DIGIT_ALL}])\\ufe0f?\\u20e3`, 'gu');
const ASCII_KEYCAP_MID_RE = new RegExp(
  `([A-Za-z0-9\\-_${DIGIT_ALL}])([0-9])\\ufe0f?\\u20e3` +
  `(?=[A-Za-z0-9\\-_${DIGIT_ALL}])`,
  'gu');
const QP_ONE_RE = new RegExp(
  `([gG1${DIGIT_ONES}])=[ \\t]*\\r?\\n(?=[ \\t]*[1${DIGIT_ONES}.:])`,
  'gu');
function foldDigitOne(s) {
  return s.replace(DIGIT_ONE_RE, '$11');
}
function digitFold(code) {
  for (const zero of DIGIT_BLOCK_ZEROS) {
    if (code >= zero && code <= zero + 9) return String(code - zero);
  }
  return null;
}
function foldCodepoint(code) {
  const digit = digitFold(code);
  if (digit !== null) return digit;
  if ((code >= 9 && code <= 13) || code === 0x85 || code === 160 ||
      code === 0x1680 || (code >= 0x2000 && code <= 0x200a) ||
      code === 0x2028 || code === 0x2029 || code === 0x202f ||
      code === 0x205f || code === 0x2800 || code === 0x3000) {
    return ' ';
  }
  if (code >= 0xff01 && code <= 0xff5e) {
    return String.fromCharCode(code - 0xfee0);
  }
  if (code === 0x3002) return '.';
  if ((code >= 0x200b && code <= 0x200f) ||
      (code >= 0x202a && code <= 0x202e) ||
      (code >= 0x2060 && code <= 0x2064) ||
      (code >= 0x2066 && code <= 0x206f) || code === 0xfeff ||
      code === 0xad || code === 0x34f || code === 0x61c ||
      (code >= 0x180b && code <= 0x180f) || code === 0x115f ||
      code === 0x1160 || code === 0x17b4 || code === 0x17b5 ||
      code === 0x3164 || code === 0xffa0 ||
      (code >= 0xfff9 && code <= 0xfffb) ||
      (code >= 0x1bca0 && code <= 0x1bca3) ||
      (code >= 0x1d173 && code <= 0x1d17a) ||
      (code >= 0xfe00 && code <= 0xfe0f) ||
      (code >= 0xe0000 && code <= 0xe007f) ||
      (code >= 0xe0100 && code <= 0xe01ef)) return '';
  return null;
}
function utf8Fold(bytes) {
  let cp;
  if (bytes.length === 2) cp = ((bytes[0] & 0x1f) << 6) | (bytes[1] & 0x3f);
  else if (bytes.length === 3) {
    cp = ((bytes[0] & 0x0f) << 12) | ((bytes[1] & 0x3f) << 6) |
      (bytes[2] & 0x3f);
  } else {
    cp = ((bytes[0] & 0x07) << 18) | ((bytes[1] & 0x3f) << 12) |
      ((bytes[2] & 0x3f) << 6) | (bytes[3] & 0x3f);
  }
  const min = [0, 0, 0x80, 0x800, 0x10000][bytes.length];
  if (cp < min || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) {
    return null;
  }
  return foldCodepoint(cp);
}
function asciiEntity(code, whole) {
  if (code >= 32 && code <= 126) return String.fromCharCode(code);
  return foldCodepoint(code) ?? whole;
}
export function normalizeSharePaste(input) {
  if (typeof input !== 'string') return '';
  return foldDigitOne(input
    .replace(QP_ONE_RE, '$1')
    .replace(/([gG1\u0967١১੧૧୧௧౧೧൧۱])=[ \t]*\r?\n(?=[ \t]*[1\u0967١১੧૧୧௧౧೧൧۱.:])/g, '$1')
    .replace(/\u001b\]8;;([^\u0007\u001b]*)(?:\u0007|\u001b\\)/g, ' $1 ')
    .replace(/\u001b\][^\u0007\u001b]*(?:\u0007|\u001b\\)/g, ' ')
    .replace(/\u001b\[[0-9;]*[A-Za-z]/g, '')
    .replace(/([gG])1\ufe0f?\u20e3(?=\s*[.:])/g, '$11')
    .replace(/([gG]\s*)1\p{M}+(?=\s*[.:])/gu, '$11')
    .replace(ND_KEYCAP_RE, '$1')
    .replace(ASCII_KEYCAP_MID_RE, '$1$2')
    .replace(/#\ufe0f?\u20e3/g, '#')
    .replace(/[0-9#*]\ufe0f?\u20e3/g, '')
    .replace(INVISIBLE_RE, '')
    .replace(/[\uff01-\uff5e]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/\u3000/g, ' ')
    .replace(/[\u0085\u2800]/g, ' ')
    .replace(/\u3002/g, '.')
    .replace(/&#(\d{1,7});/g, (m, dec) => asciiEntity(Number(dec), m))
    .replace(/&#x([0-9a-f]{1,6});/gi, (m, hex) => asciiEntity(parseInt(hex, 16), m))
    .replace(/&#(\d{1,7})(?![0-9;])/g, (m, dec) => asciiEntity(Number(dec), m))
    .replace(/&#x([0-9a-f]{1,6})(?![0-9a-f;])/gi, (m, hex) => asciiEntity(parseInt(hex, 16), m))
    .replace(/\\u\{([0-9a-f]{1,6})\}/gi,
      (m, hex) => asciiEntity(parseInt(hex, 16), m))
    .replace(/\\u(d[89ab][0-9a-f]{2})\\u(d[c-f][0-9a-f]{2})/gi,
      (m, hi, lo) => asciiEntity(0x10000 +
        ((parseInt(hi, 16) & 0x3ff) << 10) +
        (parseInt(lo, 16) & 0x3ff), m))
    .replace(/\\u([0-9a-f]{4})/gi, (m, hex) => asciiEntity(parseInt(hex, 16), m))
    .replace(/\\x([0-9a-f]{2})/gi, (m, hex) => asciiEntity(parseInt(hex, 16), m))
    .replace(/\\\//g, '/')
    .replace(/\\([!"#$%&'()*+,\-.\/:;<=>?@[\\\]^_`{|}~])/g, '$1')
    .replace(/&(?:amp|#38|#x26);/gi, '&')
    .replace(/&(?:quot|#34|#x22);/gi, '"')
    .replace(/&(?:apos|#39|#x27);/gi, "'")
    .replace(/&(?:lt|#60|#x3c);/gi, '<')
    .replace(/&(?:gt|#62|#x3e);/gi, '>')
    .replace(/&([a-z]+);/gi, (m, name) =>
      NAMED_ENTITIES[name.toLowerCase()] ?? m));
}
function cleanPayload(payload) {
  let s = payload.replace(INVISIBLE_RE, '');
  if (s.includes('%')) {
    s = s.replace(/%([0-9a-f]{2})/gi, (m, hex) => {
      const c = String.fromCharCode(parseInt(hex, 16));
      return /[A-Za-z0-9\-_+/=.~*\s]/.test(c) ? c : m;
    });
  }
  s = s.replace(/\s+/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  if (/^g1\./i.test(s)) {
    return s.slice(0, 3) + s.slice(3).replace(/[^A-Za-z0-9\-_=]+$/, '');
  }
  return s.replace(/[^A-Za-z0-9\-_=]+$/, '');
}
function extractPayload(input) {
  let s = input.trim();
  const hashIndex = s.indexOf('#');
  if (hashIndex >= 0) s = s.slice(hashIndex + 1);
  for (const part of s.split('&')) {
    const p = part.trim();
    if (p.slice(0, 2).toLowerCase() === 'g=') return cleanPayload(p.slice(2));
  }
  return cleanPayload(s);
}
function findShareMarkers(s) {
  const markers = [];
  const regexes = [
    /g\s*=\s*g\s*[1\u0967١]\s*[.:]\s*|g\s*[1\u0967١]\s*[.:]\s*/gi,
    /g\s*=\s*g\s*[১੧૧୧௧౧೧൧۱]\s*[.:]\s*|g\s*[১੧૧୧௧౧೧൧۱]\s*[.:]\s*/gi,
  ];
  for (const re of regexes) {
    let m;
    while ((m = re.exec(s)) !== null) {
      const before = m.index > 0 ? s[m.index - 1] : '';
      if (/[A-Za-z0-9]/.test(before)) {
        re.lastIndex = m.index + 1;
        continue;
      }
      markers.push(m.index + m[0].length);
    }
  }
  return [...new Set(markers)].sort((a, b) => a - b);
}
function structuralPercentDecode(s) {
  return s
    .replace(
      /%(?:ef%b[cd]%[0-9a-f]{2}|f[0-4](?:%[89ab][0-9a-f]){3}|e[0-9a-f](?:%[89ab][0-9a-f]){2}|[cd][0-9a-f]%[89ab][0-9a-f])/gi,
      (m) => {
        const bytes = m.split('%').slice(1)
          .map((hex) => parseInt(hex, 16));
        return utf8Fold(bytes) ?? m;
      })
    .replace(/%(23|3d|26|3f|2e|3a|67|47|31|20|09|0a|0d|0b|0c|a0)/gi,
      (m, hex) => String.fromCharCode(parseInt(hex, 16)));
}
function qpDecode(s) {
  return s
    .replace(/=[ \t]*\r?\n/g, '')
    .replace(/=[ \t]*\r(?!\n)/g, '')
    .replace(
      /=(?:f[0-4](?:=[89ab][0-9a-f]){3}|e[0-9a-f](?:=[89ab][0-9a-f]){2}|[cd][0-9a-f]=[89ab][0-9a-f])/gi,
      (m) => {
        const bytes = m.split('=').slice(1)
          .map((hex) => parseInt(hex, 16));
        return utf8Fold(bytes) ?? m;
      })
    .replace(/=([0-9A-F]{2})/gi, (m, hex) =>
      asciiEntity(parseInt(hex, 16), m));
}
function sharePasteText(input) {
  let s = normalizeSharePaste(input);
  if (findShareMarkers(s).length === 0 && !bareShareLike(s)) {
    for (const decoded of [
      structuralPercentDecode(s),
      qpDecode(s),
      qpDecode(structuralPercentDecode(s)),
    ].map(foldDigitOne)) {
      if (decoded !== s &&
          (findShareMarkers(decoded).length > 0 ||
            bareShareLike(decoded))) {
        s = decoded;
        break;
      }
    }
  }
  return s;
}
function gluedBarePrefix(s, index) {
  const before = s.slice(Math.max(0, index - 32), index);
  return /[A-Za-z]{2,}$/.test(before) ||
    /[A-Za-z]{2,}[0-9]{1,3}$/.test(before) ||
    // Wave 59: chipka ank-akshar
    /(?:^|[^A-Za-z0-9%])(?:[A-Za-z]{1,12}[0-9]{1,6}|[0-9]{1,6}[A-Za-z]{1,12})$/
      .test(before) ||
    /(?:^|[^A-Za-z0-9])(?:[0-9]{1,4}|[A-Za-z]|[ivxIVX]{2,4})$/
      .test(before);
}
function bareGluedMarkers(s, markerEnds) {
  const ends = new Set(markerEnds);
  const bare = [];
  const regexes = [
    /g[1\u0967١]\s*[.:]\s*/gi,
    /g[১੧૧୧௧౧೧൧۱]\s*[.:]\s*/gi,
  ];
  for (const re of regexes) {
    let m;
    while ((m = re.exec(s)) !== null) {
      const end = m.index + m[0].length;
      if (ends.has(end) || bare.includes(end)) continue;
      if (!gluedBarePrefix(s, m.index)) {
        let back = m.index;
        while (back > 0 && m.index - back < 64 &&
            /[A-Za-z0-9\-_+/=]/.test(s[back - 1])) back--;
        const segs = tokenSegments(s,
          skipLeadingPayloadJunk(s, end));
        if (m.index - back < 12 || s[back - 1] === '%' ||
            segs.length === 0 || segs[0].length < 12) continue;
      }
      bare.push(end);
    }
  }
  return bare.sort((a, b) => a - b);
}
function shareCandidates(s) {
  const markers = findShareMarkers(s);
  const bare = bareGluedMarkers(s, markers);
  return { markers, bare, total: markers.length + bare.length };
}
function shareVariantTexts(s) {
  const out = [];
  for (const variant of [
    structuralPercentDecode(s),
    qpDecode(s),
    qpDecode(structuralPercentDecode(s)),
  ].map(foldDigitOne)) {
    if (variant !== s && !out.includes(variant)) out.push(variant);
  }
  return out;
}
export function sharePasteMarkerCount(input) {
  if (typeof input !== 'string' || input.length > MAX_SHARE_INPUT_CHARS) return 0;
  const s = sharePasteText(input);
  let count = shareCandidates(s).total;
  for (const variant of shareVariantTexts(s)) {
    count = Math.max(count, shareCandidates(variant).total);
  }
  return count;
}
function skipLeadingPayloadJunk(s, start, skipDigits = true) {
  let i = start;
  while (i < s.length && i - start < 64) {
    const ch = String.fromCodePoint(s.codePointAt(i));
    if (TOKEN_CHAR.test(ch)) break;
    if (!skipDigits && hindiDigitText(ch) !== '') break;
    if (ch === '%' && /^[0-9a-f]{2}$/i.test(s.slice(i + 1, i + 3)) &&
        PCT_OK.test(String.fromCharCode(parseInt(s.slice(i + 1, i + 3), 16)))) {
      break;
    }
    i += ch.length;
  }
  return i;
}
function bareShareLike(s) {
  const regexes = [
    /g[1\u0967١]\s*[.:]\s*/gi,
    /g[১੧૧୧௧౧೧൧۱]\s*[.:]\s*/gi,
  ];
  let count = 0;
  for (const re of regexes) {
    let m;
    while ((m = re.exec(s)) !== null && count < 8) {
      count++;
      if (!gluedBarePrefix(s, m.index)) continue;
      const { segments, separators } = tokenSegmentsDetailed(s,
        skipLeadingPayloadJunk(s, m.index + m[0].length));
      if (segments.length > 0 && segments[0].length >= 12) return true;
      if (segments.length > 1 && segments[0].length <= 4 &&
          /^(?:[0-9]{1,4}|[A-Za-z]|[ivxIVX]{2,4})$/
            .test(segments[0]) &&
          /^[.)\]:]/.test(separators[0] ?? '') &&
          segments[1].length >= 12) return true;
    }
  }
  return false;
}
export function hasSharePasteMarker(input) {
  if (typeof input !== 'string' || input.length > MAX_SHARE_INPUT_CHARS) return false;
  const s = sharePasteText(input);
  if (findShareMarkers(s).length > 0 || bareShareLike(s) ||
      /(?:^|[^A-Za-z0-9])g\s*=\s*(?:$|[&;?#])/.test(s)) return true;
  for (const variant of shareVariantTexts(s)) {
    if (findShareMarkers(variant).length > 0 || bareShareLike(variant)) {
      return true;
    }
  }
  let peeled = s;
  for (let layer = 0; layer < 4 && /%25/i.test(peeled); layer++) {
    peeled = foldDigitOne(
      structuralPercentDecode(peeled.replace(/%25/gi, '%')));
    if (findShareMarkers(peeled).length > 0 ||
        bareShareLike(peeled)) return true;
  }
  return false;
}
const TOKEN_CHAR = /[A-Za-z0-9\-_+/=]/;
const PCT_OK = /[A-Za-z0-9\-_+/=.~*]/;
function tokenSegmentsDetailed(s, start) {
  const segments = [];
  const separators = [];
  let trailing = '';
  let i = start;
  while (segments.length < 160) {
    let seg = '';
    while (i < s.length) {
      const c = s[i];
      if (TOKEN_CHAR.test(c)) { seg += c; i++; continue; }
      if (c === '%' && /^[0-9a-f]{2}$/i.test(s.slice(i + 1, i + 3))) {
        const decoded = String.fromCharCode(parseInt(s.slice(i + 1, i + 3), 16));
        if (/\s/.test(decoded)) break;
        if (PCT_OK.test(decoded)) { seg += s.slice(i, i + 3); i += 3; continue; }
      }
      break;
    }
    if (seg === '') break;
    segments.push(seg);
    let j = i;
    let sep = '';
    while (j < s.length && sep.length < 64) {
      const c = s[j];
      if (TOKEN_CHAR.test(c)) break;
      if (c === '%' && /^[0-9a-f]{2}$/i.test(s.slice(j + 1, j + 3))) {
        const decoded = String.fromCharCode(parseInt(s.slice(j + 1, j + 3), 16));
        if (!/\s/.test(decoded)) break;
        sep += s.slice(j, j + 3);
        j += 3;
        continue;
      }
      sep += c;
      j++;
    }
    if (sep === '' || j >= s.length) { trailing = sep; break; }
    const next = s[j];
    const nextIsToken = TOKEN_CHAR.test(next) ||
      (next === '%' && /^[0-9a-f]{2}$/i.test(s.slice(j + 1, j + 3)) &&
        PCT_OK.test(String.fromCharCode(parseInt(s.slice(j + 1, j + 3), 16))));
    if (!nextIsToken) { trailing = sep; break; }
    separators.push(sep);
    i = j;
  }
  return { segments, separators, trailing };
}
function tokenSegments(s, start) {
  return tokenSegmentsDetailed(s, start).segments;
}
function tokenVariants(token) {
  const out = [];
  const push = (v) => {
    const c = cleanPayload(v);
    if (c && !out.includes(c)) out.push(c);
  };
  push(token);
  for (let n = 1; n <= 2; n++) {
    if (/[_\-/+]$/.test(token.slice(0, token.length - n + 1))) {
      push(token.slice(0, -n));
    }
  }
  const plus = token.indexOf('+');
  if (plus > 0) push(token.slice(0, plus));
  const slash = token.indexOf('/');
  if (slash > 0) push(token.slice(0, slash));
  if (/=[0-9A-Fa-f]{2}/.test(token)) push(qpDecode(token));
  if (/^[_+\-/=]/.test(token)) {
    push(token.replace(/^[_+\-/=]+/, ''));
    push(token.replace(/^[_+\-/=]+[0-9]+/, ''));
  }
  if (token.includes('_') && token.length <= 4000) {
    push(token.replace(/([0-9])_([0-9])/g, '$1$2'));
    push(token.replace(/_/g, ''));
    const spots = [...token].map((c, i) => (c === '_' ? i : -1))
      .filter((i) => i >= 0);
    if (spots.length <= 8) {
      for (const i of spots) push(token.slice(0, i) + token.slice(i + 1));
    }
    if (spots.length >= 3 && token.length <= 2000) {
      for (const group of [3, 4, 5, 6, 7, 8, 10, 12, 16]) {
        push([...token].filter((c, i) =>
          c !== '_' || i % (group + 1) !== group).join(''));
        push([...token].filter((c, i) =>
          c !== '_' || (token.length - 1 - i) % (group + 1) !== group)
          .join(''));
      }
    }
  }
  return out;
}
function decodePayloadToken(encoded) {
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
function hindiDigitText(text) {
  let out = '';
  for (const ch of text) {
    const digit = digitFold(ch.codePointAt(0));
    if (digit !== null) out += digit;
  }
  return out;
}
function tryShareMarker(s, start) {
  let segStart = start;
  let leadingDigits = '';
  let skippedJunk = false;
  for (;;) {
    const digitStart = segStart;
    while (segStart < s.length) {
      const ch = String.fromCodePoint(s.codePointAt(segStart));
      if (hindiDigitText(ch) === '') break;
      segStart += ch.length;
    }
    leadingDigits += hindiDigitText(s.slice(digitStart, segStart));
    const junkEnd = skipLeadingPayloadJunk(s, segStart, false);
    if (junkEnd === segStart) break;
    if (/[^\s]/.test(s.slice(segStart, junkEnd))) skippedJunk = true;
    segStart = junkEnd;
    if (segStart - start >= 64) break;
  }
  const { segments, separators, trailing } =
    tokenSegmentsDetailed(s, segStart);
  if (segments.length === 0) {
    return fail([err('SHARE_BAD_ENCODING', 'share payload is not valid base64url')]);
  }
  const trailingDigits = hindiDigitText(trailing);
  const joins = [];
  let prefixJoins = [];
  if (segments[0].length > 20000) {
    joins.push(segments[0]);
    prefixJoins.push({ join: segments[0], lastLen: segments[0].length,
      sepAfter: separators[0] ?? trailing });
    if (segments.length > 1 && segments.length <= 128) {
      joins.push(segments.join(''));
      prefixJoins.push({
        join: joins[joins.length - 1],
        lastLen: segments[segments.length - 1].length,
        sepAfter: trailing,
      });
    }
  } else {
    let joined = '';
    for (let k = 0; k < segments.length && k < 32; k++) {
      joined += segments[k];
      joins.push(joined);
      prefixJoins.push({ join: joined, lastLen: segments[k].length,
        sepAfter: separators[k] ?? trailing });
    }
    if (segments.length > 32 && segments.length <= 128) {
      joins.push(segments.join(''));
      prefixJoins.push({
        join: joins[joins.length - 1],
        lastLen: segments[segments.length - 1].length,
        sepAfter: trailing,
      });
    }
    const maxK = Math.min(segments.length, 32);
    for (let k = 2; k <= maxK; k++) {
      joins.push(segments.slice(0, k)
        .map((seg, idx) => (idx < k - 1 ? seg.replace(/[-=]$/, '') : seg))
        .join(''));
    }
    const dashCount = (sep) =>
      (sep.match(/[\u2010\u2011\u2012\u2013\u2015\u2212]/g) || []).length;
    if (separators.some((sep) => dashCount(sep) > 0 || sep.includes('\u2014'))) {
      for (const emDash of ['-', '--']) {
        for (let k = 2; k <= maxK; k++) {
          let joinedDash = segments[0];
          for (let idx = 1; idx < k; idx++) {
            const sep = separators[idx - 1];
            joinedDash += '-'.repeat(dashCount(sep)) +
              (sep.includes('\u2014') ? emDash : '') + segments[idx];
          }
          joins.push(joinedDash);
        }
      }
    }
    if (separators.some((sep) => hindiDigitText(sep) !== '')) {
      for (let k = 2; k <= maxK; k++) {
        let joinedDigit = segments[0];
        for (let idx = 1; idx < k; idx++) {
          joinedDigit += hindiDigitText(separators[idx - 1]) + segments[idx];
        }
        joins.push(joinedDigit);
        let joinedMixed = '';
        for (let idx = 0; idx < k; idx++) {
          let seg = segments[idx];
          if (idx > 0 && hindiDigitText(separators[idx - 1]) !== '') {
            seg = seg.replace(/^[0-9]+/, '');
          }
          if (idx < k - 1 && hindiDigitText(separators[idx]) !== '') {
            seg = seg.replace(/[0-9]+$/, '');
          }
          joinedMixed += seg;
        }
        joins.push(joinedMixed);
      }
    }
    const joinedLen = segments.slice(0, maxK)
      .reduce((n, seg) => n + seg.length, 0);
    const skipBudget = joinedLen > 8000 ? 32 : joinedLen > 2000 ? 128 : 512;
    let skipJoins = 0;
    for (let k = 3; k <= maxK && skipJoins < skipBudget; k++) {
      for (let skip = 1; skip < k - 1 && skipJoins < skipBudget; skip++) {
        for (let run = 1; run <= 4 && skip + run < k && skipJoins < skipBudget; run++) {
          if (run > 1 && !segments.slice(skip, skip + run)
              .every((seg) => seg.length <= 24)) continue;
          joins.push(segments.slice(0, k)
            .filter((_, idx) => idx < skip || idx >= skip + run).join(''));
          skipJoins++;
        }
      }
    }
    for (let drop = 1; drop <= 2 && drop < segments.length; drop++) {
      if (!segments.slice(0, drop).every((seg) => seg.length <= 24)) {
        break;
      }
      let joinedDrop = '';
      for (let k = drop; k < segments.length && k < 32; k++) {
        joinedDrop += segments[k];
        joins.push(joinedDrop);
        prefixJoins.push({
          join: joinedDrop, lastLen: segments[k].length,
          sepAfter: separators[k] ?? trailing,
        });
      }
    }
  }
  if (leadingDigits) {
    for (const { join } of prefixJoins) joins.push(leadingDigits + join);
    for (const { join } of prefixJoins) {
      joins.push(join.replace(/^[0-9]+/, ''));
    }
  }
  if (trailingDigits) {
    for (const { join } of prefixJoins) joins.push(join + trailingDigits);
    for (const { join } of prefixJoins) {
      joins.push(join.replace(/[0-9]+$/, ''));
    }
  }
  let firstError = null;
  const tried = new Set();
  const attempt = (token) => {
    for (const variant of tokenVariants(token)) {
      if (tried.has(variant)) continue;
      tried.add(variant);
      const result = decodePayloadToken(variant);
      if (result.ok) return result;
      if (!firstError) firstError = result.errors;
    }
    return null;
  };
  for (const join of joins) {
    const result = attempt(join);
    if (result) return result;
  }
  const numberingLens = (text, atStart) => {
    const lens = new Set();
    const digit = atStart ? text.match(/^[0-9]+/) : text.match(/[0-9]+$/);
    if (digit && digit[0].length <= 12) {
      for (let n = 1; n <= Math.min(6, digit[0].length); n++) lens.add(n);
    }
    const roman = atStart
      ? text.match(/^[ivxIVX]{2,4}/) : text.match(/[ivxIVX]{2,4}$/);
    if (roman) {
      for (let n = 2; n <= roman[0].length; n++) lens.add(n);
    }
    if (/^[A-Za-z]/.test(atStart ? text : text.slice(-1))) lens.add(1);
    return [...lens];
  };
  for (const { join, sepAfter } of prefixJoins) {
    if (join.length > 20000 || join.length <= 8) continue;
    const prefixLens = [0, ...numberingLens(join, true)];
    if (/^(?:[0-9]{1,6}|[A-Za-z]|[ivxIVX]{2,4})-/.test(join)) {
      prefixLens.push(join.indexOf('-') + 1);
    }
    const suffixLens = [0];
    if (/^[^\s]/.test(sepAfter ?? '')) {
      suffixLens.push(...numberingLens(join, false));
    }
    if (/[0-9A-Za-z]-$/.test(join)) {
      for (const n of numberingLens(join.slice(0, -1), false)) {
        suffixLens.push(n + 1);
      }
    }
    for (const pre of prefixLens) {
      for (const suf of suffixLens) {
        if (pre === 0 && suf === 0) continue;
        if (join.length - pre - suf <= 7) continue;
        const result = attempt(
          join.slice(pre, suf === 0 ? undefined : -suf));
        if (result) return result;
      }
    }
  }
  for (const { join, lastLen, sepAfter } of prefixJoins) {
    // Wave 59: chipka viram
    const viram = /^[^\s]/.test(sepAfter ?? '');
    for (let strip = 2; strip <= 24 && strip < lastLen &&
        strip < join.length - 7; strip++) {
      const suffix = join.slice(-strip);
      const base =
        /^(?:[a-z]{3,12}|[A-Z][a-z]{2,11}|[0-9]{1,6}(?:[a-z]{2,12}|[A-Z][a-z]{1,11}|[A-Z]{2,12})|[0-9]{1,6}(?:[a-z]{2,12}|[A-Z][a-z]{1,11})[0-9]{1,6}|[0-9]{0,6}[gG]1|(?:[-_][0-9]{1,6}|[0-9]{1,6}[-_\/+][0-9]{1,6}|[0-9]{4}[-_\/][0-9]{1,2}[-_\/][0-9]{1,2}|[0-9]{1,2}[-_\/][0-9]{1,2}[-_\/][0-9]{2,4}|[A-Za-z]{2,12}[-_][0-9]{1,6}|[0-9]{1,6}[-_][A-Za-z]{2,12})(?:https?|[gG]1)?)$/
          .test(suffix);
      const viramWala = viram &&
        /^(?:[A-Za-z]{2,12}|[A-Za-z]{1,12}[0-9]{1,6}|[0-9]{1,6}[A-Za-z]{1,12}[0-9]{1,6})$/
          .test(suffix);
      if (!base && !viramWala) continue;
      const result = attempt(join.slice(0, -strip));
      if (result) return result;
    }
  }
  for (const { join } of prefixJoins) {
    if (join.length > 20000 || join.length <= 8) continue;
    const lens = new Set();
    // Wave 59: chipka shabd
    const word = join.match(/^[A-Za-z]{2,12}/);
    if (word) {
      for (let n = 2; n <= word[0].length; n++) lens.add(n);
    }
    const shabdAnk = join.match(/^[A-Za-z]{1,12}[0-9]{1,6}/);
    if (shabdAnk) {
      for (let n = 2; n <= shabdAnk[0].length; n++) lens.add(n);
    }
    const ankShabd = join.match(/^[0-9]{1,6}[A-Za-z]{2,12}/);
    if (ankShabd) {
      const ank = ankShabd[0].match(/^[0-9]+/)[0].length;
      for (let n = ank + 2; n <= ankShabd[0].length; n++) lens.add(n);
    }
    const ankShabdAnk =
      join.match(/^[0-9]{1,6}[A-Za-z]{2,12}[0-9]{1,6}/);
    if (ankShabdAnk) lens.add(ankShabdAnk[0].length);
    const dashShabd = join.match(/^[-_+][A-Za-z]{2,12}/);
    if (dashShabd) {
      for (let n = 3; n <= dashShabd[0].length; n++) lens.add(n);
    }
    const datePrefix = join.match(
      /^(?:[0-9]{4}[-_\/][0-9]{1,2}[-_\/][0-9]{1,2}|[0-9]{1,2}[-_\/][0-9]{1,2}[-_\/][0-9]{2,4})/);
    if (datePrefix) lens.add(datePrefix[0].length);
    for (const pre of lens) {
      if (join.length - pre <= 7) continue;
      const result = attempt(join.slice(pre));
      if (result) return result;
    }
  }
  if (skippedJunk) {
    return fail([err('SHARE_BAD_ENCODING',
      'share payload is not valid base64url')]);
  }
  return fail(firstError);
}
export function decodeShareHash(input) {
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
  const s = sharePasteText(input);
  const candidates = shareCandidates(s);
  const duplicate = () => fail([
    err('LANDING_DUPLICATE_GAME',
      'share text carries more than one game or too many candidates'),
  ]);
  if (candidates.total > 8) return duplicate();
  if (candidates.total >= 1) {
    const successes = new Map();
    let firstError = null;
    let multiCandidate = candidates.total > 1;
    const scan = (text, cand) => {
      for (const marker of [...cand.markers, ...cand.bare]) {
        const result = tryShareMarker(text, marker);
        if (result.ok) successes.set(JSON.stringify(result.game), result);
        else if (!firstError) firstError = result.errors;
      }
    };
    scan(s, candidates);
    for (const variant of shareVariantTexts(s)) {
      const variantCandidates = shareCandidates(variant);
      if (variantCandidates.total <= candidates.total) continue;
      if (variantCandidates.total > 8) return duplicate();
      multiCandidate = true;
      scan(variant, variantCandidates);
    }
    if (successes.size === 1) return [...successes.values()][0];
    if (successes.size > 1 || multiCandidate) return duplicate();
    return fail(firstError);
  }
  if (/(?:^|[^A-Za-z0-9])g\s*=\s*(?:$|[&;?#])/.test(s)) {
    return fail([err('SHARE_EMPTY', 'no share payload found')]);
  }
  const payload = extractPayload(s);
  if (payload.slice(0, 3).toLowerCase() !== 'g1.') {
    return fail([err('SHARE_BAD_FORMAT', 'share payload must start with "g1."')]);
  }
  return decodePayloadToken(payload.slice(3));
}
export function isShareHash(input) {
  if (typeof input !== 'string' || input.length > MAX_SHARE_INPUT_CHARS) {
    return false;
  }
  const s = sharePasteText(input);
  const markers = findShareMarkers(s);
  if (markers.length > 0 &&
      tokenSegments(s, skipLeadingPayloadJunk(s, markers[0])).length > 0) {
    return true;
  }
  return bareShareLike(s);
}
let remixCounter = 0;
function defaultRemixId() {
  remixCounter += 1;
  const rand = Math.floor(Math.random() * 0xffffff).toString(36);
  return `remix-${Date.now().toString(36)}-${remixCounter.toString(36)}-${rand}`;
}
/* Deep-copy `game` as a remix: fresh */
export function remixCopy(game, { lang = 'hi', idGen } = {}) {
  if (typeof game !== 'object' || game === null || Array.isArray(game)) {
    throw new TypeError('remixCopy: game must be an object');
  }
  const { game: copy } = sanitizeGame(game);
  const suffix = lang === 'en' ? ' (Remix)' : ' (रीमिक्स)';
  const baseName = cleanGameName(copy.name, MAX_NAME_CHARS - [...suffix].length) || 'मेरा गेम';
  copy.name = baseName + suffix;
  copy.id = typeof idGen === 'function' ? idGen() : defaultRemixId();
  return copy;
}
export const SHARE_MESSAGES = triTable({
  native: ["✅ शेयर हो गया — दोस्त को भेज दिया!", "✅ Shared — sent to your friend!", "✅ Share ho gaya — dost ko bhej diya!"],
  copy: ["✅ लिंक कॉपी हो गया — दोस्त को भेजो!", "✅ Link copied — send it to a friend!", "✅ Link copy ho gaya — dost ko bhejo!"],
  manual: ["📋 लिंक कॉपी नहीं हो पाया — नीचे वाले डिब्बे से कॉपी करके दोस्त को भेजो।", "📋 Could not copy the link — copy it from the box below and send it to a friend.", "📋 Link copy nahi ho paya — neeche wale dabbe se copy karke dost ko bhejo."],
  cancelled: ["शेयर रद्द कर दिया — कोई बात नहीं, लिंक नीचे वाले डिब्बे में है।", "Share cancelled — no problem, the link is in the box below.", "Share radd kar diya — koi baat nahi, link neeche wale dabbe me hai."],
});
function shareLang(lang) {
  return lang === 'en' || lang === 'hinglish' ? lang : 'hi';
}
/* Share url sabse aasan tareeke se. */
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