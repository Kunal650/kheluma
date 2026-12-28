# Count Form CLI — Wave 41 Task 269

> **Wave 43 sweep note:** ye doc sirf `tools/` CLI output ka
> record hai — CLI ke alawa `src/` status/error, pilot inline,
> exporter/verify aur board-snapshot ke baaki kinare Wave 42
> Task 274 mein jaanche gaye, remix validator error ka
> ekvachan fix samet (`docs/COUNT-FORM-WAVE42.md`). Ye doc us
> samay ka record hai, poori count-form seema nahi; real phone
> ab bhi UNTESTED hai.

Wave 38 mein rule vaakya ka ekvachan/bahuvachan fix hua tha
(`docs/HINDI-ANK-COPY-WAVE38.md`), Wave 39 mein tutorial/verify/
import (`docs/COUNT-FORM-WAVE39.md`), Wave 40 mein baaki repo aur
kuch tools (`docs/COUNT-FORM-WAVE40.md`). Is task mein `tools/` ke
saare 10 CLI scripts ke **output** ki jaanch hui: 1 par ekvachan,
2+ par bahuvachan, 0 par sahi roop, ank Latin, sankhya kabhi
invent nahi, 2+ ke purane sahi roop barkarar.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone
UNTESTED.** Saboot Node unit test + asal CLI spawn + source sweep
hai (`test/count-form-cli-wave41.test.mjs`, 14 test).
Board/ledger/README numbers nahi badle, push nahi kiya —
coordinator integrate karega.

## Jaanch ka natija: 3 jagah asal copy bug mile, fix hue

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| Board-check PASS line (`tools/check-board.mjs`) | `LEDGER PASS rows 1 (DEFERRED 0)` ban sakta tha | `LEDGER PASS row 1 …` / `rows 0` / `rows 267` (2+ purana roop byte-barkarar); naya exported `boardCheckPassLine` |
| Board-check FAIL header | Ek hi problem par bhi `Board check FAIL — mismatches:` | `mismatch:` (1 par) / `mismatches:` (2+ par purana roop); naya exported `boardCheckFailHeader` |
| Poster-QR CLI info line (`tools/verify-poster-qr.mjs`) | Asal poster par hi `blocks 1` bol raha tha (QR sach-much 1 block ka hai) | `block 1` / `blocks 2`; naya exported `qrInfoLine` |
| Poster-QR decoded line | 1-byte payload par `Decoded (1 bytes)` banta tha | `Decoded (1 byte)` / `0 bytes` / `35 bytes`; naya exported `decodedLine` |

Fix ke baad asal CLI output (2026-12-29):

- `Board check PASS: Ledger 267/100,000 · Users 0 · Revenue ₹0 ·
  Cost ₹0 · LEDGER PASS rows 267 (DEFERRED 3) — …` (board number
  nahi badla, 2+ roop waisa hi)
- `QR: version 3, 29x29 modules, EC level M, mask 2, format
  copies BCH-ok 2/2, block 1` aur `Decoded (35 bytes): …`

## Baaki CLI jaanch: sahi nikli, ab pin hai

| CLI | Haal |
|---|---|
| `board-snapshot.mjs` | `kul 1 row` / `kul 2 rows` pehle se sahi (asal CLI spawn se pin, temp CSV par); 0 rows wala roop banta hi nahi kyunki upsert ke baad kam-se-kam 1 row hoti hai; verb ek row ki baat karta hai (`row append hui`) |
| `board-weekly-snapshot.mjs` | Wahi `kul 1 row` roop sahi (dry-run spawn se pin); usage mein `Ek week = ek row`; `Exit codes:` label hai |
| `build-sample-pack.mjs` | Wave 40 ka `1 file, 1 byte` / `25 files, 17668 bytes` barkarar; `0 files, 0 bytes` par bahuvachan sahi; khaali pack par `no files found` (0 par bahuvachan sahi) |
| `make-icons.mjs` | `icon-192.png  N bytes` — PNG signature hi 8 bytes hai, N hamesha 2+; `encodePng` ka expected `width*height*4` hai, isliye `0 bytes`/`4 bytes` banta hai, `1 bytes` kabhi nahi |
| `make-screenshots.mjs` / `make-demo-thumbnail.mjs` | `N bytes` asal PNG par hamesha 2+; `tiles=`/`entities=`/`score`/`tick` label:value roop hai; `whole level WxH tiles` asal template par hamesha 2+; `file 500KB se badi` seema hai |
| `verify-poster-qr.mjs` baaki | `29x29 modules` — module size hamesha 21 ya bada, bahuvachan sahi jagah; `format copies BCH-ok N/2` jode ka label hai; error sandesh ek cheez ki baat karte hain (`module … do baar hai`, `ek se zyada file`), `codewords` ki ginti version 1 par bhi 26 hai |
| `jam-demo.mjs` | CLI nahi, data module hai; notes mein cap `max 80/120/24 akshar` — seema hamesha 2+, bahuvachan sahi jagah |
| `perf.js` | CLI nahi, helper hai; `formatBytes` ka unit aparivartit hai (`0 B`/`1 B`/`2 B`/`1.0 KiB`), bundle table mein bhi wahi roop pin hai |
| Board-check baaki | `Users 0`/`Revenue ₹0`/`DEFERRED 3` label roop hai, count-vaakya nahi; Wave 40 ke `PASS row 1 hai`/`duplicate task number 3` barkarar; har problem ek claim ki baat karta hai (`board claim nahi mila`) |
| Static sweep | Poore `tools/` (10 file) mein static `1 + bahuvachan` (badhi hui shabd-soochi: rows/blocks/modules/copies/mismatches/codewords samet), shabd ke peeche `(s)` placeholder, aur Devanagari ank (०-९) kahin nahi — ank hamesha Latin |
| Placeholder leak | Fix hue CLI sandeshon mein `{count}`/`{n}`/`%s`/`undefined`/`NaN`/`(s)` nahi |

## Seema / note

- `make-screenshots.mjs` aur `make-demo-thumbnail.mjs` asal mein
  chalakar nahi dekhe (woh repo assets likhte hain); unka count
  roop source sweep + PNG-size tark se pin hai. Baaki CLI asal
  spawn se chale (snapshot wale temp CSV par, weekly dry-run mein
  — asal board/CSV files nahi chhui).
- Asal phone par CLI output ka koi matlab nahi (ye dev tools
  hain); phone rendering phir bhi **UNTESTED** hai.

## Chhue gaye file

- `tools/check-board.mjs` — `boardCheckPassLine` +
  `boardCheckFailHeader` exported helper, main unhi ko use karta
  hai. Board number nahi badla.
- `tools/verify-poster-qr.mjs` — `qrInfoLine` + `decodedLine`
  exported helper, main unhi ko use karta hai.
- `test/count-form-cli-wave41.test.mjs` — naya, 14 test.
- Ye doc.

## Chalaye gaye test

- `test/count-form-cli-wave41.test.mjs` — 14/14 pass.
- Sambandhit batch (`board-check`, `board-snapshot`,
  `board-weekly-snapshot`, `poster-qr-verify`, `poster`,
  `sample-pack`, `icons`, `perf`, `jam-demo`, `count-form-wave39`,
  `count-form-wave40`, `hindi-ank-copy-wave38`) — 133/133 pass.

Push nahi kiya. Pilot gate 0/10, users 0, revenue ₹0, real
phone UNTESTED.
