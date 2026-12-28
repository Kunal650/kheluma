# Rules Warning Count — Wave 36 Task 244

Wave 35 mein rules warning copy mein chhoote ki sankhya +
kaaran + action aaya (`docs/RULES-WARNING-COPY-WAVE35.md`),
Wave 33/34 mein import notice. Is task mein sirf sankhya
(count) ke kinare test hue: 0/1/2/many chhoote, cap (100)
paar, warnings-cap (100) bharne par count, teeno bhasha
(hi/en/hinglish) ekvachan/bahuvachan, sankhya kabhi
invent/galat nahi.

**Honest state: real phone UNTESTED, users 0, revenue ₹0.**
Saboot Node unit test hai (`test/rules-warning-count.test.mjs`,
14 test). Board/README/index/LEDGER/CHANGELOG/sw.js/strings
is task mein nahi chhue — coordinator integrate karega.
Push nahi kiya.

## Jaanch ka natija

Asal producer raasta sahi nikla. 240 seeded mile-jule cases
(kharab/duplicate/sahi shuffle kram mein) + kinare cases mein
har baar `count == input rules − bache rules`, aur notice ka
pehla number wahi count, dusra sirf seema `100`.

| Kinara | Haal |
|---|---|
| 0 chhoote (khaali list, 99 sahi, theek 100 sahi, rules key hi nahi) | Notice `null` teeno bhasha, count kahin invent nahi |
| 1 chhoota har kaaran se (kharab / duplicate / 101 sahi / cap ke baad kharab / 99+kharab+1) | Ekvachan exact teeno bhasha (`1 नियम नहीं आया` / `1 rule did not come in` / `1 niyam nahi aaya`), count 1 |
| 2 chhoote (2 kharab, cap+2, kharab+duplicate, kharab+cap+1) | Bahuvachan exact teeno bhasha, count 2 |
| Many (7 = 3 kharab + 2 duplicate + 2 cap-bahar) | Exact notice teeno bhasha, count 7 |
| Cap paar (101/102/200/201/1100 sahi) | Count = paar wale (1/2/100/101/1000), bache theek 100; dropped=100 par notice ke dono number 100, sahi kram mein |
| Saare kharab (300) | Bache 0, count 300, warnings bounded |
| Warnings-cap kinare (98/99/100/101/150 junk key × 7 loss-kind) | Har baar count sahi, report ≤ 103, flood >100 par `WARNINGS_TRUNCATED` marker; saaf/theek-cap par baadh mein bhi jhootha notice nahi |
| Kharab rule khud cap bhar dein (150 kharab + 105 sahi) | Count 155 (150 + 5 cap-bahar), bounded |
| Baadh doosre raaston se (entities ke 150 junk key; pehle rule ke andar 150 hostile key) | Count sahi (3 aur 3) |
| Round-trip (53 chhoote → export → import) | Dusri baar count nahi, notice `null` teeno bhasha |

## Mila kinara aur fix

Asal import mein ye haalat banti nahi thi (producer
`src/transfer.js` count sirf pehle rule-loss warning par
deta hai, aur count hamesha record hue loss warnings se kam
nahi hota), lekin helper `formatRulesImportNotice`
(`src/error-messages.js`) contradictory warnings par galat
sankhya bol sakta tha:

- Do counted warning alag-alag count dein to pehla jeet-ta
  tha — dusra sahi ho to sankhya galat.
- `count=1` ke saath do loss warning record hon (kharab +
  truncation) to sankhya provably galat thi, phir bhi bolti thi.
- Rules list hi na ho (sankhya jaanna mumkin nahi, Wave 35
  ki imaandaar line bani hai) par count maujood ho to invent
  number aa jaata tha.
- Galat path (`settings`, ya path hi nahi) wale
  `INVALID_RULE_DROPPED` ka count bhi maan liya jaata tha.

Fix: sankhya tabhi boli jaati hai jab saare counted warning
ek hi count par sahmat hon, count record loss warnings se
kam na ho, path asal rule-loss wala ho (`rules[<n>]` ya
rules `TRUNCATED`), aur rules-unreadable haalat na ho. Warna
number invent nahi — aam line (`कुछ नियम नहीं आए…`) ya
imaandaar unreadable line aati hai, sirf seema number `100`
ke saath. Ek hi count do jagah ek jaisa ho to chalega
(virodh nahi). Hostile count (0, negative, dashamlav,
string, NaN, Infinity, Symbol path) par throw nahi — ye
bhi pin hai.

## Seema (is task mein nahi badli)

- Share-link landing par rule chhootna app UI mein dikhta
  nahi — Wave 35 mein likhi seema waisi hi hai.
- Import par storage khulne mein fail ho to `pendingStatus`
  mein storage warning notice se pehle rehti hai
  (`src/app.js` adoptGame) — count galat nahi hota, notice
  us baar dikhta nahi. Is task ke scope se bahar, yahan
  sirf sach likha hai.

## Chhue gaye file

- `src/error-messages.js` — `formatRulesImportNotice` mein
  count ki sahmati/jaanch (upar fix).
- `test/rules-warning-count.test.mjs` — naya, 14 test.
- Ye doc.

## Chalaye gaye test

- `test/rules-warning-count.test.mjs` — 14/14 pass.
- Sambandhit: `rules-warning-copy`, `rules-import-edges`,
  `editor-rules-cap`, `rules.test.js` ke saath kul 76/76
  pass; `hindi-copy-guard` ke saath 29/29 pass.

Push nahi kiya. Real phone UNTESTED, users 0, revenue ₹0.
