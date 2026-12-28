# Count Form Sab Jagah — Wave 39 Task 259

> **Wave 41 sweep note:** neeche exporter ke `source(s)`/`import(s)`
> roop ko "sankhya dikhti hi nahi" kehkar chhoda gaya tha — Wave 40
> Task 264 mein woh bhi asal count roop mein fix ho gaya, saath mein
> verify missing icons, pilot-backup confirm ekvachan, board-check
> tool aur sample-pack CLI (`docs/COUNT-FORM-WAVE40.md`). Ye doc us
> samay ka record hai, current seema nahi; real phone UNTESTED hai.

Wave 38 mein rule vaakya ka ekvachan/bahuvachan `countForm` se
fix hua tha (`docs/HINDI-ANK-COPY-WAVE38.md`). Is task mein poore
repo ki har sankhya+shabd wali copy jaanchi: HUD, warnings, caps,
validator, tutorial, pilot pages, export copy — count=1 par
ekvachan, 2+ par bahuvachan, teeno bhasha (hi/en/hinglish), ank
Latin, sankhya invent nahi.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone
UNTESTED.** Saboot Node unit test + source sweep hai
(`test/count-form-wave39.test.mjs`, 16 test).
Board/README/LEDGER/CHANGELOG is task mein nahi chhue —
coordinator integrate karega. Push nahi kiya.

## Jaanch ka natija: 3 asal copy bug mile, fix hue

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| Tutorial progress done=1 (`src/tutorial-progress.js`) | `1/3 पूरे हुए` / `1/3 poore hue` (bahuvachan kriya) | `1/3 पूरा हुआ` / `1/3 poora hua`; English `1/3 completed` aparivartit sahi tha. 0 aur 2+ par purana `पूरे हुए`/`poore hue` waisa hi |
| Verify tap-target detail (`src/verify.js`) | `all 1 tap targets >= 48px` | `all 1 tap target >= 48px`; 2+ par `targets` waisa hi |
| Verify frame detail (`src/verify.js`) | `only 1 frames measured`, `1 frames on this device` | `only 1 frame measured`, `1 frame on this device`; 2+ par `frames` waisa hi |
| Verify cache detail (`src/verify.js`) | `holds all 1 shell entries` | `holds all 1 shell entry`; asal 9-entry list par `entries` waisa hi |
| Import truncated warning (`src/transfer.js`) | `1 rule(s) left out` (count jaante hue bhi `(s)` placeholder) | `1 rule left out` / `5 rules left out` |

Do purane test galat roop pin kar rahe the, sahi roop par update
hue: `test/hindi-ank-copy-wave38.test.mjs` (`1/3 poore hue`) aur
`test/rules-warning-copy.test.mjs` (`5 rule(s) left out`).

## Baaki jaanch: sahi nikli, ab pin hai

| Kinara | Haal |
|---|---|
| Rule vaakya | Wave 38 ka `countForm` barkarar: `1 दुश्मन दबा हो, तो 1 अंक मिले` / `2 दुश्मन दबे हों, तो 2 अंक मिलें`, en/hinglish bhi. Saare event/action ke count kinare (coin/enemy/timer/score, addScore/addLife) dobara jaanche |
| HUD | Label:value roop (`सिक्के: 1 · ❤️ 1 · ⏱ 1`), naam count-vaakya nahi — 1 par bhi wahi label sahi |
| Kadam/samaya | `कदम 1 / 6`, `Step 1 of 1`, `1 मिनट पहले`/`2 मिनट पहले`, `1 min ago`, `1 minute pehle` — मिनट/min/minute aparivartit, dono kinare sahi |
| Caps/validator | Seema hamesha 2+ hai isliye bahuvachan sahi jagah: `2000 चीज़ें`/`2000 things`/`2000 cheezein`, `100 नियम`/`100 rules`/`100 niyam`, feedback `500 अक्षरों`/`500 characters`, `60 aksharon`. Error/validator dono table ek sankhya |
| Rules notice | Import notice pehle se sahi tha: `1 नियम नहीं आया`/`2 नियम नहीं आए`, `1 rule`/`2 rules`, `1 niyam nahi aaya`/`2 niyam nahi aaye` — ab yahan bhi pin |
| Share/QR warning | Warning sirf seema ke paar banti hai (chars > 8000, bytes > 2331), isliye `3000 अक्षर`/`3000 chars`/`3000 akshar`/`3000 bytes` bahuvachan sahi; chhote link par warning hi nahi, 1 wala roop banta hi nahi. Print-QR status ka `bytes` bhi asal share link par hamesha 2+ |
| Pilot pages | `मदद माँगी: 1 बार`/`2 बार` — बार aparivartit; `30 मिनट`, `10 creators`, `≥7 of 10`, `18 साल`, `+1 जान`, `5 सिक्कों पर` sab sahi. Scorecard `पूरे हुए criteria: 1 / 5` label roop hai (count colon ke baad), `(1 और चाहिए)` mein चाहिए aparivartit. Gate count asal, cap nahi |
| Export copy | `EXPORT_UI` teeno bhasha mein koi count-vaakya bug nahi; size report `बाहर से लोड: 0`/`External requests: 0`/`Bahar se load: 0`, size unit `B/KB/MB` aparivartit. Exporter ke `source(s)`/`import(s)` mein sankhya dikhti hi nahi (list aati hai), isliye woh roop chhoda |
| Static sweep | Poore `src/*.js` + saare `*.html` mein static `1 + bahuvachan` (en: `1 coins/seconds/rules/…`, hi: `1 सिक्के/चीज़ें/…`) kahin nahi; Devanagari ank (०-९) kahin nahi — ank hamesha Latin |
| Placeholder leak | Count wali asal stringon mein `{count}`/`{n}`/`%s`/`undefined`/`NaN`/`(s)` nahi |

## Seema / note

- Fix hue module (`tutorial-progress`, `verify`, `transfer`)
  export runtime mein nahi jaate, isliye export size par asar
  nahi.
- Asal phone par copy rendering **UNTESTED** hai.

## Chhue gaye file

- `src/tutorial-progress.js` — progress done=1 ekvachan.
- `src/verify.js` — target/frame/entry ekvachan.
- `src/transfer.js` — `rule(s)` ki jagah asal count roop.
- `test/count-form-wave39.test.mjs` — naya, 16 test.
- `test/hindi-ank-copy-wave38.test.mjs` — ek assertion sahi
  roop par.
- `test/rules-warning-copy.test.mjs` — ek assertion sahi roop
  par.
- Ye doc.

## Chalaye gaye test

- `test/count-form-wave39.test.mjs` — 16/16 pass.
- Sambandhit batch (`hindi-copy-guard`, `hindi-ank-copy-wave38`,
  `hindi-copy`, `tutorial-progress`, `verify`,
  `rules-warning-copy`, `rules-warning-count`,
  `rules-warning-hindi`, `transfer`, `rules`) — 141/141 pass.
- Dusra batch (`exporter`, `pilot-time-tracker`,
  `scorecard-tally`, `onboarding`, `validator`, `validator-hi`)
  — 95/95 pass.

Push nahi kiya. Pilot gate 0/10, users 0, revenue ₹0, real
phone UNTESTED.
