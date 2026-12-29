# Share-link compression (Task 182)

Share links carry the whole game in the URL hash (`#g=g1.…`), so
link length decides whether a link fits one QR code (2,331 bytes,
`SHARE_QR_LIMIT_BYTES`) and survives chat apps. Task 182 roughly
halved link length without breaking any previously shared link.

## Measured before / after (hash length, chars)

Base URL `https://kunal650.github.io/kheluma/` adds 35 chars to
every row. "Before" is the pre-Task-182 encoder (frame v1, greedy
LZ77); "after" is the Task 182 encoder. Both measured, not
estimated; `test/share-compression.test.mjs` pins the after-lengths.

| Game | Before | After | Saved | QR fits after? |
| --- | ---: | ---: | ---: | --- |
| monsoon-gali | 1,816 | 945 | 48.0% | yes |
| haveli-escape | 1,902 | 1,032 | 45.7% | yes |
| bazaar-coin-run | 2,158 | 1,158 | 46.3% | yes |
| school-ki-chhat | 1,596 | 849 | 46.8% | yes |
| mela-ki-raat | 1,941 | 1,030 | 46.9% | yes |
| pahadi-rasta | 2,740 | 1,482 | 45.9% | yes (was no) |
| demo game | 1,594 | 784 | 50.8% | yes |
| **Total** | **13,747** | **7,280** | **47.0%** | all six templates + demo |

Every starter template now fits a single QR code; pahadi-rasta
previously triggered the QR-tier length warning. (Wave 28 signboard
grammar fix se pahadi-rasta 1,480 → 1,482 chars; Task 230 sweep mein
ye table dobara pin hua — `test/share-compression.test.mjs` ke
MEASURED se milta hai.)

## What changed (src/share.js only)

The frame gained a version byte distinction. The `#g=g1.` hash tag
is unchanged (landing routing and old links depend on it); the
frame version byte inside distinguishes codec generations:

- **Frame v1 (old, still decoded forever):** method 0 = raw JSON
  bytes, method 1 = LZ77(JSON bytes).
- **Frame v2 (new):** methods 2/3/4 = raw / LZ77 / LZ77+Huffman
  over *dictionary-substituted* JSON bytes.

Three improvements stack:

1. **Dictionary substitution.** 22 common schema fragments
   (`{"id":"`, `","type":"`, `],"solid":[`, …) are replaced by
   single control bytes `\x01`–`\x16` before compression.
   `JSON.stringify` never emits raw control bytes (it escapes
   them) and UTF-8 multibyte sequences are all ≥ 0x80, so this is
   exactly reversible on any game JSON, including signboard text
   that contains a fragment.
2. **Lazy LZ77 matching + longer hash chains** (32 → 128, with a
   good-length early exit and an adaptive chain limit on large
   inputs). Same token format as v1, so this alone would have been
   readable by old decoders.
3. **Static Huffman coding** of the LZ token stream (DEFLATE-style
   literal/length and offset alphabets, bit-packed). Code lengths
   are static — no header cost on small games — derived from token
   frequencies of the six templates + demo game after dictionary
   substitution, with pseudo-count smoothing so every symbol stays
   encodable on unseen games. Stored as one hex digit per symbol
   in `src/share.js`; a Kraft-sum check at runtime disables the
   Huffman candidate if the table were ever broken.

The encoder builds **all** candidates (v1 raw/LZ, v2 raw/LZ/
Huffman) and emits the smallest frame, ties preferring the older
version. A link is therefore never longer than the v1-format
encoding of the same game, and incompressible games degrade to
raw storage exactly as before.

## Compatibility and hostile-input rules

- Old links (frame v1) decode identically; a genuine pre-182 demo
  link is pinned as a fixture in the tests.
- Unknown version/method combinations are rejected
  (`SHARE_BAD_FORMAT`); CRC32, payload caps, and the
  original-length cap are checked before decompression, as before.
- Dictionary expansion is capped at `MAX_JSON_BYTES`: a crafted
  all-token payload cannot balloon ~22× past the JSON limit
  (`SHARE_TOO_LARGE`).
- The Huffman decoder preallocates exactly the declared length,
  bounds-checks every bit read, validates match offset/length
  before copying, requires the end-of-stream symbol, and rejects
  trailing bytes and non-zero padding.
- Recovered JSON still goes through `importGameJSON()`, so
  sanitisation/validation are identical to file import.

## Things measured and not adopted

- **Tile-layer string packing** (layers as digit/alphabet strings
  instead of JSON arrays): mixed results — helped pahadi-rasta,
  hurt school-ki-chhat/bazaar-coin-run/demo, because comma
  structure gives LZ77 alignment anchors. Not adopted.
- **Base85-style packing** instead of base64url: the extra
  URL-fragment-safe characters include `&`/`=` (which split hash
  params) and others chat apps mangle. The ~7% gain is not worth
  the breakage risk. Base64url stays.
- **Dynamic Huffman header:** header cost eats the gain on
  template-sized games; static codes won.

## Cost

Encoding now tokenises twice (plain + dictionary bytes) instead of
once. Measured on this machine: templates ~15–80 ms, a 128×64
random-tile map ~200 ms encode / ~80 ms decode, a 256×256 empty
map ~400 ms encode. Decoding stays single-pass.

## Warning thresholds

`SHARE_QR_LIMIT_BYTES` (2,331) and `SHARE_URL_CAP` (8,000) are
unchanged — they are measured external limits (QR capacity,
per-field URL limits), not codec properties. What changed is how
often real games cross them: no starter template crosses the QR
tier any more.
