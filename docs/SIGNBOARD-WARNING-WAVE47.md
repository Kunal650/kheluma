# Signboard Warning Hindi — Wave 47 Task 299

> **Wave 49 sweep note:** neeche "Seema / note" mein likhi export
> wali seema (export JSON/HTML par kata board ki warning user ko
> nahi dikhti) Wave 48 Task 301 mein band hui
> (`docs/EXPORT-SIGNBOARD-WARNING-WAVE48.md`) — sthir
> `export-notice` aria-live par teeno bhasha mein warning aati
> hai. Share link kholne par rules-loss notice wali seema ab bhi
> waisi hai. Ye doc us samay ka record hai. Real phone ab bhi
> UNTESTED hai.

Wave 46 Task 291 ne stored signboard safai pakki ki thi
(`docs/SIGNBOARD-STORED-WAVE46.md`): 280 grapheme cap,
`STRING_CLEANED`/`TRUNCATED` warning code. Is task mein
jaancha ki woh warning user tak teeno bhasha (hi/en/hinglish)
mein imaandaar roop mein pahunchti hai ya nahi — import par,
share link kholne par, editor mein likhte waqt.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real
phone UNTESTED.** Saboot Node unit test hai
(`test/signboard-warning-wave47.test.mjs`, 8 test) — asal
phone par screen-reader (TalkBack/VoiceOver) ghoshna jaanchi
nahi gayi. Board/ledger/README numbers is task mein nahi
chhue — coordinator integrate karega. Commit/push nahi kiya.
PROJECT.md/IDEA-LOCK nahi chhue.

## Asal bug (probe se saabit)

| Raasta | Pehle (galat) | Saboot |
|---|---|---|
| Import | Signboard warning sirf andar ke English code the; app sirf rules notice dikhata tha — board kata/saaf/drop chup-chaap | 300-akshar board import → warning maujood, status mein kuch nahi |
| Share link kholna | `landing.warnings` app padhta hi nahi tha | Handmade/purane link se kata board aaye to koi warning nahi |
| Share link bhejna | Encode par kata purana stored sandesh bhejne wale ko bhi nahi dikhta tha | `link.warnings` status mein judta hi nahi tha |
| Editor naya board | `setSignboardText` ka result fenk diya jaata tha | 200 akshar likho → 120 kata, kuch dikha nahi |
| Editor edit | Sirf "✅ हो गया" — kata/saaf ka zikr nahi; `setSignboardText` result mein truncated jaankari thi hi nahi (`validateSignboardText` mein thi, gir jaati thi) | Result `{ok,text,errors}` |
| Classification jhooth | Raw lambai >280 ho to `TRUNCATED`, chahe sirf kinare ki jagah/control hate hon | 280 akshar + 1 space → `TRUNCATED`; 290 control + "hi" → `TRUNCATED`, stored sirf "hi" |

## Fix

- `src/error-messages.js` naya `formatSignboardImportNotice`:
  warnings se teeno bhasha notice, ya null. Gin-ti alag board
  (entity) ki hai — ek board ke `text`+`textHi` dono katein,
  ya 5000 akshar par generic 1000-kat + 280-kat do `TRUNCATED`
  aayein, board ek hi gina jaata hai. Kata/saaf/drop teeno
  alag sach bolte hain, ekvachan/bahuvachan teeno bhasha mein.
  280 seema boli jaati hai (asal cap), kitna kata ye sankhya
  kabhi nahi. `WARNINGS_TRUNCATED` ho to gin-ti pakki nahi —
  sankhya invent nahi hoti, "कुछ बोर्डों के…" bola jaata hai.
  Doosri jagah ke warning (rules, doosri prop) signboard nahi
  bante; hostile warnings par throw nahi.
- `src/transfer.js` classification imaandaar: `TRUNCATED` sirf
  jab saaf roop cap se lamba asal mein kata ho
  (`cleanSignboardTextInfo` naya `src/signboard.js` mein);
  sirf jagah/control hate to `STRING_CLEANED`.
- `src/signboard.js`: `setSignboardText`/`validateSignboardText`
  result mein `truncated` + `cleaned` bhi. `cleaned` sirf jab
  nishaan asal mein hatein (`<>`, control, akela surrogate) —
  sirf kinare/zyada jagah theek hone par warning ka shor nahi.
  Naya `signboardWriteWarning(result, lang)`: kata (120 seema
  sach, kata kitna nahi), saaf, aur sirf-nishaan-likhe par
  "बोर्ड खाली रहा" — teeno bhasha, hostile result par null.
- `src/app.js` wiring:
  - Import: rules + signboard dono notice ek saath
    `pendingStatus` mein (pehle wala pending bhi nahi girta).
  - Share link khulna: warning landing notice ke neeche sthir
    `role="status"` paragraph mein — play mein status line har
    frame HUD se badal jaati hai, wahan warning ek frame mein
    ghayab ho jaati. Bhasha badalne par warning nayi bhasha
    mein phir banti hai; naya game adopt hone par purani
    warning saaf.
  - Share bhejna: encode warning status mein judti hai.
  - Editor: naya board kata/saaf ho to warning; edit par
    "✅ हो गया" ke saath warning, sirf-nishaan par khaali
    wala sach.
- Aria-live: import/editor warning `#status`
  (`role="status" aria-live="polite"`) se jaati hai; share
  warning apne `role="status"` paragraph se. Asal
  screen-reader ghoshna **UNTESTED** hai.

## Test

- Naye 8 test (`test/signboard-warning-wave47.test.mjs`):
  import kata teeno bhasha ekvachan + seema sach + kata-kitna
  sankhya nahi; bahuvachan + ek board do key/do warning gin-ti
  1; saaf/drop alag sach, teeno kind ek saath; classification
  imaandaar (space/control wala `STRING_CLEANED`); gin-ti
  pakki na ho to sankhya nahi + hostile/other-path null;
  share encode kata warning; editor kata/saaf/dono/jagah-only/
  sirf-nishaan + label teeno bhasha; app wiring + aria-live
  source pin.
- Purane test update (result shape mein `truncated`/`cleaned`
  jude, label key jude): `test/wave6-share-signboard.test.js`,
  `test/wave7-signboard-edit.test.js`,
  `test/signboard-clamp-wave45.test.mjs`,
  `test/signboard-stored-wave46.test.mjs` — daave wahi, sirf
  naya shape pin.
- Sambandhit set saath chalaya (signboard chaaron, transfer,
  share, share-notice, landing, error-messages, rules-warning
  teeno, rules-import, count-form 39/42, hud-aria-live dono,
  app, integration, exporter, export-regression, i18n, a11y):
  **256/256 pass**. Poora suite nahi chalaya (parallel Wave 47
  kaam chal raha ho sakta hai); coordinator integrate ke baad
  chalaye.

## Seema / note

- Share link aam taur par encode par hi saaf banta hai, isliye
  kholne wale ko warning sirf handmade/purane link par milti
  hai jismein kata board andar ho; bhejne wale ko encode par
  hi warning mil jaati hai.
- Export JSON/HTML par purana stored lamba sandesh katne ki
  warning ab bhi user ko nahi dikhti (is task ke dayre se
  bahar; wahi formatter lag sakta hai).
- Share link kholne par rules-loss notice ab bhi nahi dikhta
  (signboard dayra tha; alag task ban sakta hai).
- Asal phone par warning dikhna/sunna — **UNTESTED**.

## Chhue gaye file

- `src/signboard.js` — `cleanSignboardTextInfo`, result mein
  `truncated`/`cleaned`, `signboardWriteWarning`, warning label
- `src/error-messages.js` — `formatSignboardImportNotice`
- `src/transfer.js` — TRUNCATED classification imaandaar
- `src/app.js` — import/share/editor warning wiring
- `test/signboard-warning-wave47.test.mjs` — naya, 8 test
- `test/wave6-share-signboard.test.js`,
  `test/wave7-signboard-edit.test.js`,
  `test/signboard-clamp-wave45.test.mjs`,
  `test/signboard-stored-wave46.test.mjs` — shape pin update
- `docs/SIGNBOARD-WARNING-WAVE47.md` — ye doc
