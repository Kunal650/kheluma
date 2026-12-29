# Count Form Aur Jagah — Wave 42 Task 274

> **Wave 45 sweep note:** neeche wali count-form jaanch ke baad range copy ke kinare mile — ulti minute range aur `1024 KB`/`formatBytes` seema — Wave 44 Task 284 mein fix hue (`docs/COUNT-RANGE-WAVE44.md`). Ye doc us samay ka record hai, current seema nahi.

Wave 39 mein tutorial/verify/import (`docs/COUNT-FORM-WAVE39.md`),
Wave 40 mein baaki repo aur kuch tools
(`docs/COUNT-FORM-WAVE40.md`), Wave 41 mein `tools/` ke CLI output
(`docs/COUNT-FORM-CLI-WAVE41.md`) jaanche gaye the. Is task mein
CLI ke alawa woh kinare jaanche jo abhi tak pin nahi the: `src/`
ke status/error sandesh, pilot pages ke inline script sandesh,
exporter/verify ke baaki sandesh, aur board snapshot tools ka
baaki output. Count=0, 1, 2+ teeno jahan lage, teeno bhasha
(hi/en/hinglish) jahan lage; ank hamesha Latin, sankhya kabhi
invent nahi, 2+ ke purane sahi roop byte-barkarar.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone
UNTESTED.** Saboot Node unit test + source sweep hai
(`test/count-form-wave42.test.mjs`, 20 test).
BOARD/LEDGER/README/CHANGELOG/sw.js/board numbers nahi chhue,
push nahi kiya — coordinator integrate karega. Deferred
104/106/107 nahi chhue, claim/pricing/outreach nahi badla.

## Jaanch ka natija: 1 jagah asal copy bug mila, fix hua

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| Remix validator gate (`src/remix.js`) | 1 nayi validator error par bhi `introduced validator errors: GOAL_UNREACHABLE` | `introduced validator error: GOAL_UNREACHABLE` (1 par); 2+ par purana `errors:` roop byte-barkarar; naya exported `remixValidatorErrorMessage`, `startRemix` wahi use karta hai. Sankhya nahi jodi — code list hi sach hai |

## Baaki jaanch: sahi nikli, ab pin hai

| Kinara | Haal |
|---|---|
| Feedback invalid (`src/feedback.js`) | `Invalid feedback: rating (rating-invalid)` — 1 ya 2 field, list aati hai, count-shabd invent nahi hota |
| `formatErrors` / rules notice (`src/error-messages.js`) | 0 par fallback line (khaali `⚠️ ` nahi), duplicate code ek baar, cap `100` teeno bhasha mein ek; koi rule-loss nahi to notice `null` — "0 niyam" wala sandesh banta hi nahi |
| Schema/storage cap | `chars`/`bytes`/`entities` ke saath aane wali har seema 2+ hai (`80 chars`, `524288 bytes`, `2000`), isliye bahuvachan sahi jagah; `exactly one start entity required, got N`; `project limit reached (50); delete a project first` — label count + ekvachan |
| Strings count=0 | `अभी यूज़र 0 हैं` / `Users are 0` / `Abhi user 0 hain` — 0 par bahuvachan kriya teeno bhasha mein sahi, ank Latin |
| Onboarding/editor status | `कदम 1 / 1` / `Step 1 of 1` / `Kadam 1 / 1`; cursor `कॉलम 1, पंक्ति 1` / `column 1, row 1` — label roop, 1 par sahi |
| Exporter cycle | `runtime modules have an import cycle` — missing-check pehle chalta hai, isliye yahan hamesha poora required set (8 module) hota hai; "modules" jhooth nahi. Asal cyclic sources se pin |
| Exporter unsupported/cap | Har unsupported sandesh ek cheez ki baat karta hai (`default export is not supported`); runtime cap `8388608 chars` seema 2+, asal sankhya ke saath |
| Verify 0-roop | `no tap targets measured…`, `no frame timestamps measured yet…` — 0 par bahuvachan sahi; cache mein 1 missing par `missing from cache: <1 url>` list roop, count-shabd invent nahi; summary label count (`PASS 1 · FAIL 1 · UNTESTED 2`); manifest PASS `icons listed` (3 listed) |
| Pilot tracker inline | Verdict wajah `publish से पहले 1 बार मदद मिली` / `2 बार…` — बार aparivartit, मिली मदद se milti hai count se nahi; inline copy aur `src/` ek hi line |
| Scorecard inline | `पूरे हुए criteria: 1 / 5` label roop hai (count colon ke baad), `(1 और चाहिए)` mein चाहिए aparivartit |
| Print-QR inline | `payloadBytes + ' bytes'` — allowlist ka sabse chhota link bhi `http://127.0.0.1` (16 bytes) hai, 1-byte roop banta hi nahi, bahuvachan sahi jagah |
| Pilot-backup restore | `रीस्टोर हो गया:` / `Restored:` / `Restore ho gaya:` ke peeche section list aati hai; label mein count-vaakya nahi, 1 section par bhi roop sahi (confirm ekvachan Wave 40 se barkarar) |
| Board snapshot baaki | Duplicate/malformed sandesh ek row/week ki baat karte hain (`duplicate date hai`, `duplicate week hai`, `CSV row malformed hai`); upsert ke baad kam-se-kam 1 row, `kul 0 rows` banta hi nahi; inconsistent header mein count-shabd nahi, 1 problem par bhi roop sahi aur sankhya invent nahi |
| Static sweep | Poore `src/*.js` + saare `*.html` + `tools/*` mein static `1 + bahuvachan` (badhi hui shabd-soochi), sangya ke peeche `(s)` placeholder, aur Devanagari ank (०-९) kahin nahi — ank hamesha Latin |
| Placeholder leak | Fix/pin hue sandeshon mein `{count}`/`{n}`/`%s`/`undefined`/`NaN`/`(s)` nahi |

## Seema / note

- Fix hua module (`remix`) export runtime mein nahi jaata
  (`EXPORT_REQUIRED_MODULES` mein nahi), export size par asar
  nahi (`test/export-shrink.test.mjs` pass).
- Pilot inline sandesh source-pin hain, asal page browser mein
  chalakar nahi dekhe; asal phone par copy rendering
  **UNTESTED** hai.
- Board snapshot ke asal CSV/board files nahi chhui — jaanch
  function-level fixture par hai; CLI `kul 1 row / 2 rows`
  Wave 41 se pin hai.

## Chhue gaye file

- `src/remix.js` — `remixValidatorErrorMessage` exported helper,
  `startRemix` wahi use karta hai.
- `test/count-form-wave42.test.mjs` — naya, 20 test.
- Ye doc.

## Chalaye gaye test

- `test/count-form-wave42.test.mjs` — 20/20 pass.
- Sambandhit batch (`remix`, `feedback`, `exporter`, `verify`,
  `count-form-wave39/40`, `count-form-cli-wave41`,
  `board-snapshot`, `board-weekly-snapshot`, `pilot-backup`,
  `pilot-time-tracker`, `scorecard-tally`, `print-qr`,
  `wave7-error-messages`, `onboarding`, `editor-keys`,
  `storage`, `schema`, `export-shrink`) — 268/268 pass.

Push nahi kiya. Pilot gate 0/10, users 0, revenue ₹0, real
phone UNTESTED.
