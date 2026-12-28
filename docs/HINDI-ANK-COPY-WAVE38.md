# Hindi Ank Copy — Wave 38 Task 254

Wave 37 mein rules warning ka count Hindi mein pin hua
(`docs/RULES-WARNING-HINDI-WAVE37.md`). Is task mein poori app ki
ank/sankhya wali copy jaanchi: Devanagari ank (०-९) vs Latin ank
(0-9) sangati, ekvachan/bahuvachan har count wali string mein,
badi sankhya format (1000/1,000/१०००), pratishat, samay
(minute/second), score/coin/lives HUD.

**Honest state: real phone UNTESTED, users 0, revenue ₹0.**
Saboot Node unit test + source sweep hai
(`test/hindi-ank-copy-wave38.test.mjs`, 12 test).
Board/README/LEDGER/CHANGELOG/sw.js is task mein nahi chhue —
coordinator integrate karega. Push nahi kiya.

## Jaanch ka natija: asal copy bug mila, fix hua

Rule vaakya (`src/rules.js` `ruleSentence`, jo niyam-soochi,
builder preview aur hatao-confirm teeno mein dikhta hai) count=1
par bahuvachan bolta tha, aur `addLife` mein 2+ par ekvachan
reh jaata tha:

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| Dushman count=1 | `अगर कुल 1 दुश्मन दबे हों` / `if 1 enemies are stomped` / `agar kul 1 dushman dabe hon` | `अगर कुल 1 दुश्मन दबा हो` / `if 1 enemy is stomped` / `agar kul 1 dushman daba ho` |
| Sikka count=1 | `अगर सिक्के 1 या ज़्यादा हों` / `agar sikke 1 ya zyada hon` | `अगर सिक्का 1 या ज़्यादा हो` / `agar sikka 1 ya zyada ho` (English `coins reach 1` samanya bahuvachan sahi tha, waisa hi) |
| Ank n=1 | `1 अंक मिलें` / `add 1 points` / `1 ank milen` | `1 अंक मिले` / `add 1 point` / `1 ank mile` |
| Jaan n=1 | `add 1 lives` (Hindi/Hinglish sahi the) | `add 1 life` |
| Jaan n=2–5 | `2 जान मिले` / `2 jaan mile` (ekvachan kriya) | `2 जान मिलें` / `2 jaan milen` (English `add 2 lives` sahi tha) |
| Samay seconds=1 | `below 1 seconds` (Hindi `1 सेकंड`/Hinglish `1 second` aparivartit, sahi the) | `below 1 second` |

Fix `sentenceParts` mein chhota `countForm` hai: bhare hue
vaakyaansh mein sirf woh shabd badalte hain jahan sankhya se
kriya/sangya badalni chahiye; count>1 ke purane roop waise ke
waise hain (purane pin hue vaakya — `सिक्के 5 … 50 अंक मिलें` —
nahi badle). Ek purana test buggy roop pin kar raha tha
(`test/wave7-rule-delete.test.js` mein `add 1 lives`), woh sahi
roop par update hua.

## Baaki jaanch: sahi nikli, ab pin hai

| Kinara | Haal |
|---|---|
| Ank sangati | Poori app (`src/*.js` + `index.html`) mein Devanagari ank (०-९) kahin nahi — Hindi vaakya Devanagari mein, ank hamesha Latin (`2D`, `4 से 256`, `2000 चीज़ें`, `100 नियम`). Test source sweep se pin hai, nayi copy mein ३ ghusega to fail hoga. |
| Teeno bhasha, ek sankhya | `STRINGS`, `FEEDBACK_LABELS`, `ERROR_MESSAGES`, `VALIDATOR_MESSAGES` ki har key mein hi/en/hinglish ki digit-kram ek jaisee hai — koi bhasha alag number nahi bolti. |
| Badi sankhya | Bina comma ghar ka dhang hai: `2000 चीज़ें`, rule vaakya mein `100000`/`1000`, share warning mein `(10000 अक्षर)`. Ekmatra apvaad board ka `Ledger N/100,000` hai — woh coordinator ki sach-report hai, is task mein nahi chhua. |
| HUD (score/coin/lives/samaya) | Label:value roop hai (`सिक्के: 1 · ❤️ 1 · ⏱ 1`), naam count-vaakya nahi, isliye 1 par bhi wahi label sahi hai. 0 aur 100000 bhi waisa hi, comma nahi. Samay second mein upar-poora (59.2 → `⏱ 60`), unit nishaan se samajh aata hai. |
| Samay (minute) | Save samay: `1 मिनट पहले`/`59 मिनट पहले`, `1 min ago`, `1 minute pehle` — मिनट/min/minute aparivartit, dono kinare sahi. 60 second se kam par sankhya hi nahi (`अभी-अभी`/`just now`), `0 मिनट` kabhi nahi. |
| Share lambai | Warning asal chars bolti hai (`(3000 अक्षर)` QR, `(10000 अक्षर)` long), teeno bhasha, bina comma; count hamesha seema se bada hai isliye bahuvachan (`अक्षर`/`chars`/`akshar`) sahi jagah hai. |
| Kadam/pragati | `कदम 1 / 6`, `Step 1 of 6`, guide `1/3 पूरे हुए`/`1/3 completed` — count sahi jagah, Latin ank. |
| Pratishat | Khelne/banane wali copy mein `%`/प्रतिशत ka koi number-daava nahi. Scorecard percent sirf tutor bar ki chaudaai hai (100 par cap), asal count kabhi cap nahi hota (25 tried par actual 25, percent 100) — sankhya chhupa/cap karke nahi dikhti. Volume slider par bhi number nahi dikhta. |
| Cap/seema copy | `2000 चीज़ें रह सकती हैं`, `100 नियम रह सकते हैं`, `4 से 256`, rating `1-5`, feedback cap `500 अक्षरों` — sab bahuvachan sahi, teeno bhasha ek sankhya. |
| Placeholder leak | Count wali asal stringon (rule vaakya, HUD, share warning, kadam, pragati) mein `{count}`/`{n}`/`%s`/`undefined`/`NaN` aur dohri space nahi. |

## Seema / note

- `अंक 1 या ज़्यादा हो` ab ekvachan kriya ke saath aata hai
  (scoreAtLeast n=1); `अंक` shabd aparivartit hai.
- Export budget: `test/export-shrink.test.mjs` ka ek test abhi
  fail hai (sabse bada template 104,560 B, pin 104,448 B). Ye
  is task ka nahi hai — rule-vaakya code editor-only hai aur
  shrunk export mein jaata hi nahi (export HTML mein
  `countForm`/`sentenceParts` maujood nahi, jaanch karke
  dekha). Overage dusre Wave 38 runtime kaam ka hai; pin
  badhana/shrink karna coordinator ka faisla hai, is task mein
  pin nahi chhua.
- Asal phone par ank rendering (font mein Latin ank ka roop)
  **UNTESTED** hai.

## Chhue gaye file

- `src/rules.js` — `countForm` + `sentenceParts` mein istemal.
- `test/hindi-ank-copy-wave38.test.mjs` — naya, 12 test.
- `test/wave7-rule-delete.test.js` — ek assertion buggy
  `add 1 lives` se sahi `add 1 life` par.
- Ye doc.

## Chalaye gaye test

- `test/hindi-ank-copy-wave38.test.mjs` — 12/12 pass.
- Sambandhit batch (`rules`, `wave7-rule-delete`,
  `hindi-copy-guard`, `hindi-copy`, `rules-warning-hindi`,
  `share`, `i18n`, `exporter`, `hud-live-text-more`,
  `autosave-wave26`, `onboarding`, `tutorial-progress`,
  `scorecard-tally`, `share-link-length-warning`) — naye test
  samet kul 202 mein se 202 pass.
- `test/export-shrink.test.mjs` — 3/4 pass; budget wala fail
  upar wali seema mein likha hai, is task se nahi aaya.

Push nahi kiya. Real phone UNTESTED, users 0, revenue ₹0.
