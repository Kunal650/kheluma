# Signboard Clamp Grapheme — Wave 45 Task 286

> **Wave 47 sweep note:** neeche wala clamp fix display/likhne tak tha — stored signboard ke kinare (import/share overlong 280 cap, lone surrogate, non-string sandesh, generic 1000-kat grapheme-safe) Wave 46 Task 291 mein fix hue (`docs/SIGNBOARD-STORED-WAVE46.md`). Ye doc us samay ka record hai. Real phone ab bhi UNTESTED hai.

Wave 44 Task 281 mein `showText` (280) aur `ruleSummary` (319)
clamp grapheme-safe hue the (`src/rules.js` ka
`truncateGraphemes`), signboard scope bahar raha tha. Is task
mein signboard ke dono clamp ki baari: display wala 280
(`cleanSignboardText`) aur likhne wala 120
(`sanitizeSignboardText` / `setSignboardText`).

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone
UNTESTED.** Saboot Node unit test hai
(`test/signboard-clamp-wave45.test.mjs`, 6 test) — asal phone par
emoji/Devanagari rendering jaancha nahi gaya.
Board/ledger/README/CHANGELOG is task mein nahi chhue —
coordinator integrate karega. Push nahi kiya.

## Asal bug (pehle test se saabit, 6 mein 5 fail)

| Clamp | Pehle (galat) | Saboot |
|---|---|---|
| Display 280 (`cleanSignboardText`) | Seedha `slice(0, 280)` — grapheme beech se tootta tha | Kinare par ZWJ family rakho to aadha family + latka ZWJ, kabhi lone high surrogate (`\ud83d`) tak bach jaata tha; flag aadha, skin-tone/combining nishan uda, conjunct par latka virama |
| Likhne wala 120 (`sanitizeSignboardText`) | `slice(0, 120)` + sirf latka high surrogate hat-ta tha | Baaki aadha grapheme stored board par bach jaata tha (aadha family/flag, bina skin-tone wala base, latka virama) |
| `validateSignboardText` ka `truncated` | `text.length >= 119` wala hisaab | Bada grapheme poora girne par text 119 se chhota reh jaaye (family girne par 110) to kata hone par bhi `truncated: false` — jhooth |

## Fix

- `src/signboard.js` ke andar `clampGraphemes` — wahi kaat jo
  Task 281 ne rules mein banayi thi: `Intl.Segmenter('hi',
  { granularity: 'grapheme' })`, UTF-16 budget (280/120 wahi
  purane cap) ke andar **poora grapheme fit ho tabhi bache**,
  warna poora gire. Segmenter na ho to code-point fallback
  (surrogate pair beech se nahi tootta; us haal mein
  ZWJ/flag jaisi jodi phir bhi alag ho sakti hai — purane
  engine ki seema, Task 281 jaisi hi).
- `rules.js` se helper import **nahi** kiya: rules
  `escapeHTML` signboard se leta hai, circular ho jaata.
  Isliye chhota helper yahin dohraaya gaya hai.
- Dono clamp ab yahi helper use karte hain; trim/newline,
  control-char safaai, `<>` hatana, space ek karna — sab
  purana vyavhaar waisa hi. Input mein pehle se latka high
  surrogate kinare par ho to woh bhi nahi bachta.
- `validateSignboardText`: saaf roop (`writeCleaned`, cap se
  pehle) ki lambai 120 se zyada ho tabhi `truncated: true` —
  `<>` hatne/space sikudne ke baad 120 ke andar aane wala
  text kata nahi maana jaata.
- Ek hi grapheme poore budget se bada ho (jaise `a` + 130
  combining nishan = 131 unit) to 120-clamp mein poora girta
  hai, khaali bachta hai — aadha kabhi nahi.

## Test

- Naye 6 test (`test/signboard-clamp-wave45.test.mjs`): paanchon
  case (ZWJ family, flag, skin-tone, Devanagari conjunct,
  combining) par dono clamp exact-fit (poora bache) aur
  one-over (poora gire), card/HTML/stored/read-back raaste,
  `truncated` sach, trim/newline kinare, budget se bada
  grapheme, Segmenter-na-ho fallback, circular-import nahi.
- Sambandhit purane test saath chalaye: `signboard.test.js`,
  `wave6-share-signboard.test.js`, `rule-text-grapheme.test.mjs`,
  `rules.test.js`, `exporter.test.js`, `jam-demo.test.js` —
  kul 87/87 pass (naye 6 samet, compact helper ke baad
  40-test wala mukhya set phir se 40/40).
- Poora suite bhi chalaya: 2494 test, 2490 pass, 4 fail —
  chaaron size/headroom daave hain (`docs-numbers-sweep`,
  `docs-stale-sweep-wave35`, `docs-stale-wave43`,
  `perf-wave5` headroom 49801 B < 50 KiB), jinmein
  `src/share.js` jaisi is task se bahar ki file ka stale
  daava bhi hai — parallel Wave 45 kaam ka asar lagta hai.
  Size daave/board coordinator ke hain, is task mein nahi
  chhue; helper compact rakha hai taaki footprint kam rahe.

## Seema / note

- Cap ab bhi UTF-16 unit mein hain (280/120), grapheme gin-ti
  mein nahi — Task 281 ka hi faisla, taaki purane stored
  text aur size hisaab na badle. Matlab kinare par bada
  grapheme girne se text cap se kuch unit chhota reh sakta
  hai; ye jaan-boojh kar hai, aadha grapheme dikhane se
  behtar hai.
- Asal phone par board card mein emoji/conjunct kaisa dikhta
  hai — **UNTESTED**. Jaanch Node + `Intl.Segmenter` hai.

## Chhue gaye file

- `src/signboard.js` — `clampGraphemes` helper, dono clamp
  grapheme-safe, `truncated` sach
- `test/signboard-clamp-wave45.test.mjs` — naya, 6 test
- `docs/SIGNBOARD-CLAMP-WAVE45.md` — ye doc
