// Kheluma share links + remix — Wave 1 Tasks 21 (share) / 22 (remix copy).
// Compress a game into a URL hash so a link alone carries the whole game:
// no server, no account, works offline once the page is loaded.
//
// Codec: pure JS, no dependencies, synchronous, deterministic — identical
// in browser and Node (no CompressionStream, whose async API and output
// vary by engine). Pipeline:
//   game -> validate + sanitise (transfer.js) -> JSON -> UTF-8 bytes
//        -> LZ77 (or stored raw when that is smaller) -> frame -> base64url
//
// Hash format:  #g=g1.<base64url(frame)>
// Frame bytes:  [0x4B 'K', version=1, method (0=raw, 1=lz77),
//                varint originalLength, crc32(original) big-endian x4,
//                payload...]
// LZ77 tokens are grouped 8 per flag byte (bit=1 literal byte,
// bit=0 match: offset u16 BE (1..65535), length code byte where
// length = code + 3, code 255 escapes to a varint extra length).
//
// Decode is a hostile-input boundary, same policy as transfer.js:
//   - payload char cap is checked BEFORE base64 decoding;
//   - originalLength cap (MAX_JSON_BYTES) is checked from the frame
//     header BEFORE decompressing, and the decompressor never writes
//     past originalLength (no zip-bomb allocation);
//   - CRC32 catches truncation/corruption; strict base64url alphabet;
//   - the recovered JSON still goes through importGameJSON(), so
//     sanitisation + schema validation are identical to file import.
// Named error codes: SHARE_EMPTY, SHARE_TOO_LARGE, SHARE_BAD_FORMAT,
// SHARE_BAD_ENCODING, SHARE_CORRUPT, SHARE_BAD_UTF8, plus schema /
// BAD_JSON codes propagated from importGameJSON().
//
// Vanilla JS, no dependencies, browser + Node compatible.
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
const FRAME_VERSION = 1;
const METHOD_RAW = 0;
const METHOD_LZ77 = 1;
const MAX_NAME_CHARS = 80;

function err(code, message) {
  return { code, path: '', message };
}

function byteLength(text) {
  return new TextEncoder().encode(text).length;
}

// ---------------------------------------------------------------- CRC32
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

// ------------------------------------------------------------- base64url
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
  // Tolerate canonical padding, but nothing else outside the alphabet.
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
  // Leftover bits must be zero padding, not smuggled data.
  if (accBits > 0 && (acc & ((1 << accBits) - 1)) !== 0) return null;
  return pos === out.length ? out : out.slice(0, pos);
}

// ---------------------------------------------------------------- varint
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

// ------------------------------------------------------------------ LZ77
const LZ_WINDOW = 65535;
const LZ_MIN_MATCH = 3;
const LZ_HASH_BITS = 15;
const LZ_HASH_SIZE = 1 << LZ_HASH_BITS;
const LZ_MAX_CHAIN = 32;

function lzHash(bytes, i) {
  const v = (bytes[i] << 16) ^ (bytes[i + 1] << 8) ^ bytes[i + 2];
  return (v * 2654435761 >>> 0) >> (32 - LZ_HASH_BITS);
}

/**
 * Greedy LZ77 with hash chains. Deterministic: same input, same output,
 * on every engine. Game JSON (long tile runs, repeated keys) compresses
 * well; incompressible input is stored raw by the caller instead.
 */
function lzCompress(bytes) {
  const n = bytes.length;
  const out = [];
  const head = new Int32Array(LZ_HASH_SIZE).fill(-1);
  const prev = new Int32Array(n).fill(-1);
  const insert = (i) => {
    if (i + LZ_MIN_MATCH > n) return;
    const h = lzHash(bytes, i);
    prev[i] = head[h];
    head[h] = i;
  };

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

  let i = 0;
  while (i < n) {
    let bestLen = 0;
    let bestOffset = 0;
    if (i + LZ_MIN_MATCH <= n) {
      let candidate = head[lzHash(bytes, i)];
      let chain = 0;
      while (candidate >= 0 && chain < LZ_MAX_CHAIN) {
        const offset = i - candidate;
        if (offset > LZ_WINDOW) break; // chain is newest-first
        let len = 0;
        const maxLen = n - i;
        while (len < maxLen && bytes[candidate + len] === bytes[i + len]) len++;
        if (len > bestLen) {
          bestLen = len;
          bestOffset = offset;
          if (len >= maxLen) break;
        }
        candidate = prev[candidate];
        chain++;
      }
    }
    if (bestLen >= LZ_MIN_MATCH) {
      beginToken(false);
      out.push((bestOffset >> 8) & 0xff, bestOffset & 0xff);
      const code = bestLen - LZ_MIN_MATCH;
      if (code < 255) {
        out.push(code);
      } else {
        out.push(255);
        writeVarint(out, code - 255);
      }
      for (let j = i; j < i + bestLen; j++) insert(j);
      i += bestLen;
    } else {
      beginToken(true);
      out.push(bytes[i]);
      insert(i);
      i += 1;
    }
  }
  return Uint8Array.from(out);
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

// ----------------------------------------------------------------- frame
function encodeFrame(bytes) {
  const compressed = lzCompress(bytes);
  const useLz = compressed.length < bytes.length;
  const payload = useLz ? compressed : bytes;
  const header = [FRAME_MAGIC, FRAME_VERSION, useLz ? METHOD_LZ77 : METHOD_RAW];
  writeVarint(header, bytes.length);
  const crc = crc32(bytes);
  header.push((crc >>> 24) & 0xff, (crc >>> 16) & 0xff, (crc >>> 8) & 0xff, crc & 0xff);
  const frame = new Uint8Array(header.length + payload.length);
  frame.set(header, 0);
  frame.set(payload, header.length);
  return frame;
}

/** Returns { bytes } or { error } — caps enforced before decompression. */
function decodeFrame(frame) {
  if (frame.length < 4) return { error: err('SHARE_CORRUPT', 'share payload too short') };
  if (frame[0] !== FRAME_MAGIC || frame[1] !== FRAME_VERSION) {
    return { error: err('SHARE_BAD_FORMAT', 'not a Kheluma share payload (bad magic/version)') };
  }
  const method = frame[2];
  if (method !== METHOD_RAW && method !== METHOD_LZ77) {
    return { error: err('SHARE_BAD_FORMAT', `unknown share compression method ${method}`) };
  }
  const lengthField = readVarint(frame, 3);
  if (!lengthField) return { error: err('SHARE_CORRUPT', 'truncated share header') };
  const originalLength = lengthField.value;
  // Size cap from the header, before allocating/decompressing anything.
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
  if (method === METHOD_RAW) {
    if (payload.length !== originalLength) {
      return { error: err('SHARE_CORRUPT', 'share payload length mismatch') };
    }
    bytes = payload;
  } else {
    bytes = lzDecompress(payload, originalLength);
    if (!bytes) return { error: err('SHARE_CORRUPT', 'share payload is corrupt or truncated') };
  }
  if (crc32(bytes) !== expectedCrc) {
    return { error: err('SHARE_CORRUPT', 'share payload checksum mismatch (link damaged?)') };
  }
  return { bytes };
}

// -------------------------------------------------------------- public API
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
  const hash = SHARE_HASH_PREFIX + base64UrlEncode(encodeFrame(jsonBytes));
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
    // Task 178: warn early (QR tier) and louder (long tier), in
    // hi/en/hinglish — but always hand back the working link.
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
  // Hash params: g=<payload> possibly among others (a=1&g=...).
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
  // Whole-input cap before trim/split copies a hostile mega-string.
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
  // Pre-decode size cap: reject before allocating anything sizeable.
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
  // Same sanitisation + validation boundary as JSON file import.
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

// ------------------------------------------------- share flow (Wave 6, Task 75)
// One-tap share for novices (NOVICE-AUDIT F13): phone par native share
// sheet (WhatsApp waghera chun sakte ho), warna link clipboard par copy,
// warna haath se copy karne ka saaf message. Kabhi throw nahi karta —
// har haal mein { method, message } milta hai, message chuni bhasha mein.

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

    // 1) Native share sheet, where the browser offers one.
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
          // User band karke gaya — error nahi hai, chupchaap copy bhi nahi.
          if (error && error.name === 'AbortError') return done('cancelled');
          // Baaki fail (permission, gesture, ...) -> clipboard try karo.
        }
      }
    }

    // 2) Clipboard copy of the link (or the text, if there is no link).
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
      // Copy fail = manual, kabhi throw nahi.
    }

    // 3) Haath se copy — caller link wala dabba dikhaye rakhe.
    return done('manual');
  } catch {
    return done('manual');
  }
}
