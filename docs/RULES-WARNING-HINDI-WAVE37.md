# Rules Warning Hindi — Wave 37 Task 249

Wave 35 mein rules warning copy (count + kaaran + action) aayi
(`docs/RULES-WARNING-COPY-WAVE35.md`), Wave 36 mein count ki
sachchai pin hui (`docs/RULES-WARNING-COUNT-WAVE36.md`). Is task
mein sirf Hindi copy ke kinare jaanche: ekvachan/bahuvachan
(1 नियम / 2 नियम), Devanagari ank vs Latin ank sangati, badi
sankhya (100+), shunya, teeno bhasha (hi/en/hinglish) mein count
sahi jagah, placeholder leak, lambi line chhoti screen par.

**Honest state: real phone UNTESTED, users 0, revenue ₹0.**
Saboot Node unit test + `styles.css` jaanch hai
(`test/rules-warning-hindi.test.mjs`, 11 test). Board/README/
index/LEDGER/CHANGELOG/sw.js/strings is task mein nahi chhue —
coordinator integrate karega. Push nahi kiya.

## Jaanch ka natija: asal copy bug nahi mila

Copy nahi badli gayi. Har kinara sahi nikla, aur ab test mein
pin hai taaki aage ki copy-badlaav inhe chup-chaap na tode.

| Kinara | Haal |
|---|---|
| Ekvachan (1) | `1 नियम नहीं आया — खराब, दोहरा या … का नियम छूट जाता है।` Kriya (आया/जाता है) aur visheshan (दोहरा) dono ekvachan; bahuvachan roop (नहीं आए/दोहरे/छूट जाते हैं) 1 par kahin nahi. Hinglish bhi waisa hi (`1 niyam nahi aaya … dohra … chhoot jaata hai`), English `1 rule` (rules nahi). |
| Bahuvachan (2–1000) | 2/3/10/11/20/21/99/100/101/1000 sab par `… नियम नहीं आए — खराब, दोहरे या … के नियम छूट जाते हैं।`; ekvachan roop kahin nahi. Cap copy bhi bahuvachan: `100 नियम रह सकते हैं` (सकता है nahi). |
| Ank sangati | Hindi vaakya Devanagari mein, ank Latin — poori app ka dhang hai (`4 से 256`, `2000 चीज़ें`, `100 नियम`). Notice/cap aur saari `ERROR_MESSAGES` Hindi copy mein Devanagari ank (०-९) kahin nahi, isliye ek line mein ३ aur 100 ka mel nahi hota. English/Hinglish notice mein Devanagari bilkul nahi. |
| Badi sankhya (100+) | Asal import se: 201 sahi → `101 नियम नहीं आए`, 1100 sahi → `1000 नियम नहीं आए` (bina comma — `2000 चीज़ें` wala hi dhang), 101 saare kharab → bache 0, count phir bhi 101. Count=100 par dono 100 alag sandarbh mein hain — pehla `नहीं आए` ke saath (chhoote), dusra `100 की सीमा` (seema); poori line teeno bhasha mein exact pin hai. |
| Shunya | 0 chhoote (saaf import / theek cap 100) par notice `null` teeno bhasha — `0 नियम` kabhi dikhta nahi. Bogus `count=0` par bhi 0 sankhya bankar nahi aata; aam line (`कुछ नियम नहीं आए…`, कुछ ke saath bahuvachan sahi) aati hai, sirf seema number `100` ke saath. Sankhya invent nahi hoti. |
| Count sahi jagah | Teeno bhasha mein count shuruaat mein hai (`⚠️ 3 नियम…` / `⚠️ 3 rules…` / `⚠️ 3 niyam…`), shabd se chipka nahi, seema number baad mein sandarbh ke saath (`100 की सीमा से बाहर` / `over-the-100-limit` / `100 ki seema se bahar`). Line mein sirf do number, sahi kram mein. |
| Placeholder leak | Saare variant (counted 1/2/100, aam line, unreadable line, cap copy, status roop) teeno bhasha mein: `{count}`/`%s`/`$`/`undefined`/`NaN`/`[object`/`count` shabd kahin nahi, dohri/aakhri space nahi, vaakya `।`/`.` par band hota hai. |
| Lambi line, chhoti screen | Sabse lambi asal line (count 100000 par bhi) ≤160 grapheme (Hindi 91, English 155, Hinglish 143), sabse lamba shabd ≤20 grapheme. `#status` par `overflow-wrap: break-word` hai aur nowrap/ellipsis/height-clip nahi — line agli line par jaati hai, kat-ti nahi. Status block `<p>` hai. Ye CSS jaanch hai; asal 320px phone par rendering **UNTESTED** hai. |
| Anjaan bhasha | Anjaan/khaali lang = Hindi, ekvachan-bahuvachan dono sahi (baaki copy jaisa dhang). |

## Seema (is task mein nahi badli)

- Share-link landing par rule chhootna app UI mein dikhta nahi —
  Wave 35/36 mein likhi seema waisi hi hai.
- Badi sankhya mein comma nahi hai (`1000`, `100000`) — ye
  jaan-boojh kar ghar ke dhang (`2000 चीज़ें`) se mel khata hai;
  badalna ho to poori app ki ank-shaili ek saath badalni hogi.

## Chhue gaye file

- `test/rules-warning-hindi.test.mjs` — naya, 11 test.
- Ye doc.
- Koi `src/` copy nahi badli — asal bug mila hi nahi.

## Chalaye gaye test

- `test/rules-warning-hindi.test.mjs` — 11/11 pass.
- Sambandhit (`rules-warning-copy`, `rules-warning-count`,
  `editor-rules-cap`, `hindi-copy-guard`) ke saath kul 66/66 pass.

Push nahi kiya. Real phone UNTESTED, users 0, revenue ₹0.
