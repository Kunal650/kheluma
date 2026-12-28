# Rules Warning Copy — Wave 35 Task 239

Wave 33–34 mein aaye rules cap/import warning ki Hindi
(Devanagari) + English + Hinglish copy ki jaanch: saaf matlab,
kitne rule chhoote, kya karna hai, koi jhootha daava nahi,
placeholder (seema number) sahi.

**Honest state: real phone UNTESTED, users 0, revenue ₹0.**
Saboot fake-DOM boot sim + Node unit test hai
(`test/rules-warning-copy.test.mjs`, 12 test). Board/README/
index/LEDGER/CHANGELOG/sw.js/strings is task mein nahi chhue —
coordinator integrate karega.

## Kaunsi copy jaanchi

| Satah | Kahan | Haal |
|---|---|---|
| Editor cap (100 par naya rule mana) + validate (>100) | `TOO_MANY_RULES`, `src/error-messages.js` + `src/validator.js` ki dohari table | **FIX** (neeche C) |
| Import par rule chhootne ka notice | pehle `src/app.js` inline, ab `formatRulesImportNotice` (`src/error-messages.js`) | **FIX** (neeche A, B, D) |
| Andar ke sanitiser warning message (English, developer ke liye) | `src/transfer.js` (`INVALID_RULE_DROPPED`, rules `TRUNCATED`) | User ko dikhte nahi (app sirf code dekhta hai); `TRUNCATED` message mein ab chhoote ki sankhya bhi hai |
| Share-link landing par rule chhootna | `src/landing.js` warnings app UI mein dikhte nahi | Player ke liye hai, creator notice wahan galat hoga; copy nahi jodi — haal jaisa tha waisa, ye seema yahan likhi hai |

## Mile copy bug aur fix

### A. Jhootha daava: "बाकी गेम ठीक है"

Purana notice: *"⚠️ कुछ नियम नहीं आए — 100 से ज़्यादा या खराब
नियम छूट गए, बाकी गेम ठीक है।"* Sanitiser import par naam saaf
karna, anjaan key/layer hataana jaisi aur cheezein bhi gira
sakta hai, isliye "बाकी गेम ठीक है / the rest of the game is
fine / baaki game theek hai" jhooth ho sakta tha. Daava hata;
notice ab sirf rules ki baat karta hai. Test teeno bhasha mein
daave ki anupasthiti pin karta hai.

### B. Kitne chhoote, kaaran, aur kya karein — teeno gayab the

- Purana notice sankhya nahi batata tha. Ab `src/transfer.js`
  pehle rule-loss warning par sahi `count` deta hai — kharab +
  duplicate + seema-bahar sab jodkar, warnings-cap (100) ki
  baadh mein bhi (ginati warnings list se nahi hoti, isliye
  kam nahi padti). Report phir bhi bounded hai.
- Duplicate rule "खराब" nahi hota; copy ab teenon kaaran
  bolti hai: खराब / दोहरे / 100 की सीमा से बाहर.
- Kya karna hai ab saaf hai: *"नियमों की सूची देखकर ज़रूरी
  नियम फिर बनाओ।"*
- 1 chhoote par ekvachan: *"1 नियम नहीं आया"*, *"1 rule did
  not come in"*, *"1 niyam nahi aaya"*.

Naya notice (3 chhoote par):

- Hindi: `⚠️ 3 नियम नहीं आए — खराब, दोहरे या 100 की सीमा से बाहर के नियम छूट जाते हैं। नियमों की सूची देखकर ज़रूरी नियम फिर बनाओ।`
- English: `⚠️ 3 rules did not come in — broken, duplicate, or over-the-100-limit rules are left out. Check the rules list and make any rules you still need again.`
- Hinglish: `⚠️ 3 niyam nahi aaye — kharab, dohre ya 100 ki seema se bahar ke niyam chhoot jaate hain. Niyamon ki list dekhkar zaroori niyam phir banao.`

### C. Cap copy cap par hi jhooth thi, seema number gayab tha

Purani: *"बहुत ज़्यादा नियम हैं — कुछ नियम हटाओ।"* Thik 100 par
niyam zyada nahi hote, seema poori hoti hai — aur seema kitni
hai ye copy bolti hi nahi thi. Ab (Wave 33 entities-cap copy
wala hi dhang):

- Hindi: `एक गेम में ज़्यादा से ज़्यादा 100 नियम रह सकते हैं — कुछ नियम हटाओ, फिर नया नियम जोड़ो।`
- English: `A game can hold at most 100 rules — remove some rules, then add the new one.`
- Hinglish: `Ek game me zyada se zyada 100 niyam reh sakte hain — kuch niyam hatao, phir naya niyam jodo.`

Wording cap par (=100, jod mana) aur cap ke upar (>100,
validate fail) dono par sach hai. `100` = `MAX_RULES`
(`src/rules.js` = `src/transfer.js`, test dono ki barabari aur
copy ka number pin karta hai; copy mein seema ke alawa koi
number nahi). Error-messages aur validator ki dohari table
ek jaisi rehna bhi test pin karta hai.

### D. Sankhya jaanna mumkin na ho to number invent nahi

`rules` list hi na ho (string/object/null…) to kitne rule the
ye jaanna mumkin nahi. Wahan alag imaandaar line, bina number:

- Hindi: `⚠️ नियम नहीं आए — फ़ाइल के नियम पढ़े नहीं जा सके। नियमों की सूची देखकर ज़रूरी नियम फिर बनाओ।`
- English: `⚠️ The rules did not come in — the rules in the file could not be read. Check the rules list and make any rules you still need again.`
- Hinglish: `⚠️ Niyam nahi aaye — file ke niyam padhe nahi ja sake. Niyamon ki list dekhkar zaroori niyam phir banao.`

Bogus `count` (0, negative, dashamlav, string) par bhi number
invent nahi hota — aam line aati hai. Saaf import ya rules se
alag warning par notice `null` hai (status par kuch nahi
dikhta), hostile warnings input par throw nahi.

## Placeholder jaanch

- Notice mein number sirf do: chhoote ki sankhya aur seema
  `100` (test `match(/\d+/g)` se pin).
- Cap copy mein number sirf `100`.
- Hindi copy Devanagari mein, English/Hinglish mein
  Devanagari nahi, teeno copy ek-doosre ki nakal nahi —
  `test/hindi-copy-guard.test.mjs` bhi chalaya, pass.

## Chhue gaye file

- `src/transfer.js` — rule-loss `count`, `TRUNCATED` message
  mein sankhya.
- `src/error-messages.js` — `TOO_MANY_RULES` copy,
  `formatRulesImportNotice` helper.
- `src/validator.js` — `TOO_MANY_RULES` dohari copy barabar.
- `src/app.js` — inline notice ki jagah helper.
- `test/rules-warning-copy.test.mjs` — naya, 12 test.
- `test/rules-import-edges.test.mjs`,
  `test/editor-rules-cap.test.mjs` — purani exact copy ke pin
  nayi copy par (warna test jhooth pin karte rehte).
- Ye doc. `docs/EDITOR-RULES-CAP-WAVE33.md` mein purani copy
  itihaas ke taur par quote hai; woh is task mein nahi badli.

Push nahi kiya. Real phone UNTESTED, users 0, revenue ₹0.
