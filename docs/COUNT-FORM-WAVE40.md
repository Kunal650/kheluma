# Count Form Aur Jagah — Wave 40 Task 264

Wave 38 mein rule vaakya ka ekvachan/bahuvachan `countForm` se
fix hua tha (`docs/HINDI-ANK-COPY-WAVE38.md`), Wave 39 mein
tutorial progress, verify detail aur import warning
(`docs/COUNT-FORM-WAVE39.md`). Is task mein baaki poori repo
dobara jaanchi: `strings.js`, saare `src`, HTML pages, pilot
tools, export HUD/error, validate sandesh, scorecard/tracker/
backup — count=1 par bahuvachan ya 2+ par ekvachan, teeno
bhasha (hi/en/hinglish), ank Latin, sankhya kabhi invent nahi,
2+ ke purane sahi roop barkarar.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone
UNTESTED.** Saboot Node unit test + source sweep hai
(`test/count-form-wave40.test.mjs`, 10 test).
Board/README/LEDGER/CHANGELOG/PROJECT/IDEA-LOCK is task mein
nahi chhue — coordinator integrate karega. Push nahi kiya.
Board number bhi nahi badla (sirf board-check tool ke sandesh
ka roop theek hua).

## Jaanch ka natija: 5 jagah asal copy bug mile, fix hue

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| Exporter missing module (`src/exporter.js`) | `missing runtime module source(s): sim` (count jaante hue bhi `(s)`) | `missing 1 runtime module source: sim` / `missing 2 runtime module sources: …` |
| Exporter unresolved import | `unresolved import(s): extra -> nope` | `unresolved 1 import: …` / `unresolved 2 imports: …` |
| Exporter external ref | `export would load external resources: <1 finding>` | `export would load 1 external resource: …` / `2 external resources` |
| Verify manifest (`src/verify.js`) | `missing PNG icons: 512 maskable` (1 missing par bhi icons) | `missing 1 PNG icon: 512 maskable` / `missing 3 PNG icons: …` |
| Pilot-backup confirm, 1 section (`src/pilot-backup.js` + `pilot-backup.html`) | `इन हिस्सों में … बदल जाएगा` / `for these parts` / `in hisson me` | `इस हिस्से में …` / `for this part` / `is hisse me` (page `plan.length === 1` dekhkar roop chunta hai; 2+ par purana bahuvachan waisa hi) |
| Board-check tool (`tools/check-board.mjs`) | `PASS rows 1 hain …`, `duplicate task numbers 3` (1 duplicate par) | `PASS row 1 hai …` / `PASS rows 2 hain …`; `duplicate task number 3` / `duplicate task numbers 2, 3` |
| Sample-pack CLI (`tools/build-sample-pack.mjs`) | `1 files, 1 bytes` ban sakta tha | `samplePackSummaryLine`: `1 file, 1 byte` / `25 files, 4096 bytes` |

Ek purana test galat roop pin kar raha tha
(`test/board-check.test.js` mein `duplicate task numbers 3`),
woh sahi ekvachan roop par update hua.

## Baaki jaanch: sahi nikli, ab pin hai

| Kinara | Haal |
|---|---|
| `strings.js` | `3 कदम`/`3 steps`/`3 kadam`, rating `(1-5)`, board label roop — sankhya+shabd sahi, ank Latin, teeno bhasha ek sankhya |
| Rule vaakya | Wave 38 ka `countForm` barkarar (Wave 39 test dobara chala); saare event/action ke count kinare pehle se pin hain |
| Export HUD | Label:value roop (`सिक्के: 1 · ❤️ 1 · ⏱ 1`, export fallback `Coins/Sikke` label), naam count-vaakya nahi — 1 par bhi wahi label sahi. Size report `बाहर से लोड: 0`, unit `B/KB/MB` aparivartit |
| Validate sandesh | Har issue ek cheez ki baat karta hai (`एक सिक्का…`/`A coin…`), cap seema hamesha 2+ hai (`2000 चीज़ें`, `100 नियम`, `4 से 256`) isliye bahuvachan sahi jagah; error/validator dono table ek sankhya |
| Scorecard/tracker | Remaining asal count, cap nahi (`(1 और चाहिए)` mein चाहिए aparivartit; `पूरे हुए criteria: 1 / 5` label roop hai, count colon ke baad); tracker `मदद माँगी: 1 बार`/`2 बार` — बार aparivartit; gate `10 creators`, `30 मिनट`, `≥7 of 10` sahi |
| Backup baaki | Section line label roop hai (rating `1/5`, tally `(1/0/0/0/0)` bina sangya ke); file-naam mein taareekh, koi count-vaakya nahi |
| Pilot/HTML static | `30 मिनट में पहला गेम — 5 कदम`, `18 साल से कम`, `10 creators`, sample-pack `9 tiles, 10 sprites, 11 awaazein, 2 template level`, `25 फ़ाइलें` — sab bahuvachan sahi jagah. Hinglish `30 minute`/`90 second` aparivartit roop hai (1 par bhi `1 minute pehle`), isliye 2+ par ekvachan nahi hai |
| Share/QR/print | Warning sirf seema ke paar banti hai (chars/bytes hamesha 2+), print-QR status ka `bytes` allowlist wale asal link par hamesha 2+ — 1 wala roop banta hi nahi |
| Tools baaki | Board snapshot `row/rows` pehle se sahi; icon/screenshot/thumbnail `bytes` asal PNG par hamesha 2+; `encodePng` ka expected hamesha 4 ka guna hai, isliye `1 byte` wala roop wahan banta hi nahi |
| Static sweep | Poore `src/*.js` + saare `*.html` + `tools/*` mein static `1 + bahuvachan` (en/hi, badhi hui shabd-soochi ke saath), shabd ke peeche `(s)` placeholder, aur Devanagari ank (०-९) kahin nahi — ank hamesha Latin |
| Placeholder leak | Fix hue sandeshon mein `{count}`/`{n}`/`%s`/`undefined`/`NaN`/`(s)` nahi |

## Seema / note

- Fix hue module (`exporter` ka error-hissa, `verify`,
  `pilot-backup`) export runtime mein nahi jaate; export size
  par asar nahi (`test/export-shrink.test.mjs` pass).
- Backup confirm mein 2+ section par purana roop waisa hi hai,
  chahe unmein se kuch hi overwrite hon — woh is task ka
  count-form kinara nahi tha, copy nahi badli.
- Asal phone par copy rendering **UNTESTED** hai.

## Chhue gaye file

- `src/exporter.js` — missing/unresolved/external count roop.
- `src/verify.js` — manifest icon/icons.
- `src/pilot-backup.js` — `confirmOverwriteOne`/`confirmFreshOne`
  label teeno bhasha.
- `pilot-backup.html` — plan ki lambai se confirm roop chunna.
- `tools/check-board.mjs` — PASS row(s)/hai-hain, duplicate
  number(s). Board number nahi badla.
- `tools/build-sample-pack.mjs` — `samplePackSummaryLine` helper.
- `test/count-form-wave40.test.mjs` — naya, 10 test.
- `test/board-check.test.js` — ek assertion sahi roop par.
- Ye doc.

## Chalaye gaye test

- `test/count-form-wave40.test.mjs` — 10/10 pass.
- Sambandhit batch (`count-form-wave39`, `hindi-ank-copy-wave38`,
  `hindi-copy-guard`, `hindi-copy`, `exporter`, `verify`,
  `pilot-backup` teeno, `board-check`, `sample-pack`,
  `scorecard-tally`, `pilot-time-tracker`, `validator`,
  `validator-hi`) — naye test samet 225/225 pass.
- Dusra batch (`export-shrink`, `board-snapshot`,
  `board-weekly-snapshot`, `sample-pack-page`) — 42/42 pass.

Push nahi kiya. Pilot gate 0/10, users 0, revenue ₹0, real
phone UNTESTED.
