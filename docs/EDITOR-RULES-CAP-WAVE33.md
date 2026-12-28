# Editor Rules Cap — Wave 33 Task 229

Sach pehle: Kheluma ke users **0** hain, revenue **₹0** hai, pilot gate
**0/10** hai, aur **real phone par ye sab UNTESTED hai**. Ye jaanch
code padhkar + Node test (`test/editor-rules-cap.test.mjs`, fake-DOM
boot sim + unit) se ki gayi hai. Wave 32 Task 224 mein rule-add par
`MAX_RULES = 100` cap laga tha (`docs/EDITOR-MEMORY-LEAK-AUDIT.md`);
ye task usi cap ke kinaron ki gehri jaanch hai.

Test result: **naye 14 test, 14 pass**; saath mein
`test/editor-memory-leak.test.mjs` ke **10 test, 10 pass** (kul
chalaye **24/24 pass**). Poora suite coordinator chalayega.

## Asal bug mile aur FIX hue (3)

### A. Rule hatane ke baad jodne par duplicate id — game invalid

Rule-add ka id `rule-(length+1)` banta tha. Cap par (ya kahin bhi)
beech wala rule hatao to length ghat jaati aur naya id purane id se
takraata tha. Probe (fix se pehle): 100 rules, pehla hatao (99),
ek jodo → ids `… rule-99, rule-100, rule-100`, `validateGame`
**DUPLICATE_ID** se fail. Matlab autosave, draft, export, share,
play — sab band, aur creator ko wajah kahin dikhti bhi nahi thi
(jod "safal" lagta tha). Import se aaya game jisme akela `rule-2`
ho, wahan bhi pehla jod duplicate banata tha.

Fix: `src/rules.js` mein `nextRuleId(rules)` — length+1 se shuru
karke khaali `rule-N` tak badhta hai (kadam maujooda ids se zyada
nahi), hostile list par throw nahi. App ka rule-add wahi use karta
hai. Test: cap par pehla aur beech wala (index 50) rule hataakar
phir jodna — 100 rules, ids unique, game valid; `rule-2` wale game
par jod bhi unique.

### B. Import pehle kaat-ta tha, phir kharab hataata tha

`sanitizeRules` pehle list ko 100 par kaat-ta tha, phir invalid
rules hataata tha. Probe (fix se pehle): 101 rules jisme pehla
kharab → import ok par sirf **99 rules**, sahi 101st bhi gaya.
Aur duplicate id pehle 100 ke andar ho to akela-akela validate
hone se duplicate nikal jaata tha, phir poora import
**DUPLICATE_ID** se gir jaata tha (game null).

Fix: pehle kharab/duplicate chhootte hain
(`INVALID_RULE_DROPPED` warning), phir pehle 100 sahi unique
bachte hain; usse zyada sahi hon to ek `TRUNCATED` warning.
100 bharte hi scan ruk jaata hai. Ab upar wale dono probe:
**100 rules, sahi 101st bacha, game valid**.

### C. Import mein rule chhootna chup-chaap tha

Import warnings UI par kahin dikhte nahi the — 101 rules wali file
laao to 100 aate, 1 chup-chaap gayab. Fix: import handler
`TRUNCATED` (rules) ya `INVALID_RULE_DROPPED` warning par status
mein teeno bhasha mein notice deta hai ("⚠️ कुछ नियम नहीं आए — 100
से ज़्यादा या खराब नियम छूट गए, बाकी गेम ठीक है।" / English /
Hinglish). Draft-save-fail wali zyada zaroori khabar ko ye nahi
dabata. Saaf import par notice nahi aata (test pin hai).

## Jaanch — jo sahi mila (naapkar/test se prove)

### Kinare 99 / 100 / 101
- Boot sim mein demo ke 1 rule se click karke: **99 par jod chala,
  100th juda, 101st mana**, 20 baar aur dabane par bhi theek 100,
  game har kadam valid, ids unique.
- Rules list mein 100 remove button bane, aakhri `data-rule-remove="99"`.
- `validateRules`/`validateGame`: 99 ok, 100 ok, 101 sirf
  `TOO_MANY_RULES`. **10,000 rules** par bhi error list sirf **1**
  (schema detail jaanch 100 par kaat-ti hai) — crash/phulav nahi.
- Rule engine: 100 par `ok`, 101 par band (`ok:false`, fire khaali),
  crash nahi.

### Cap par status — Hindi / English / Hinglish
- Teeno bhasha mein exact `⚠️` + `TOO_MANY_RULES` message
  (हिन्दी: "बहुत ज़्यादा नियम हैं — कुछ नियम हटाओ।"), anjaan lang
  (`fr`) par Hindi fallback. Edit mode mein frame draw nahi karta,
  isliye status agle canvas action tak bana rehta hai (code padhkar;
  asal phone par UNTESTED).

### Hatane ke baad phir jodna
- Upar bug A. Confirm ke saath UI delete (index 0 aur 50) ke baad
  jod chala, cap phir 100, valid.

### Import / share se 100 se zyada
- Import **101 aur 1000 rules**: ok, pehle 100 (`rule-1…rule-100`),
  `TRUNCATED` warning, valid, dobara export chala. 99/100 par koi
  truncation warning nahi. Import 1000 rules probe mein **~19 ms**.
- Kharab-heavy file (3000 kharab + 100 sahi, 236,860 bytes):
  import ok, 100 sahi bache, **~189 ms** — scan 512 KB size cap se
  bandha hai, par muft nahi; ye naapa gaya number hai.
- Share encode: **100 ok**, decode par 100 ke 100 wapas; **101
  encode saaf mana** (`TOO_MANY_RULES`, crash nahi) — matlab app se
  bana share link 100 se zyada la hi nahi sakta. Decode raasta
  `importGameJSON` hi hai, isliye haath-bana link bhi 100 par
  kat-ta hai.
- Export JSON: 100 ok, 101 mana `TOO_MANY_RULES`.
- Remix copy: 101 → 100, valid copy (sanitize se guzarta hai).

### Undo cap ke aas-paas
- Rules undo stack mein nahi hain (jaan-boojhkar; delete par confirm
  isiliye hai). Cap (100) par tile/entity/setting/resize ke
  undo+redo se rules **100 ke 100, ids unique** bane rahe —
  resize undo bhi rules nahi hilata.
- Boot mein cap bharne ke baad undo/redo button: paint ulta-seedha
  hua, rules 100 rahe. Rule hatane ke baad paint-undo se hata rule
  **wapas nahi aaya**; rule jodne se redo stack **saaf nahi hua**
  (redo phir bhi chala).

### Autosave cap state
- Boot sim: cap bharne par draft (localStorage) mein **100 rules**,
  save-status "सेव हो गया". Mana hue 101st (5 click) ke baad draft
  waisa hi 100, save indicator na atka na error. Hatao+phir-jodo ke
  baad draft phir 100 unique ids, save safal.
- Storage unit: `saveProject` 100 save/load 100 ke 100; 101
  `INVALID_GAME` se mana. Autosaver cap state flush safal,
  `lastError` null.
- Draft recovery: `noteDraft` 100 likha, restore 100; 101 mana aur
  purana sahi draft nahi mita. Planted 101-rules draft parse par
  `null`, crash nahi.

## Bache hue risk / UNTESTED

- **Real phone UNTESTED**: asli browser mein 100-rule list ka
  scroll/render, status kitni der dikhta hai, kamzor phone par
  import scan — kuch naapa nahi gaya. Fake-DOM sim sirf
  count/status/state prove karta hai.
- Share-landing aur remix raaste par truncation ka notice nahi hai:
  app se bana link 100 se zyada la nahi sakta (encode mana karta
  hai), isliye ye sirf haath-bane link/file par hota hai. Landing
  play mode mein status har frame HUD se badalta hai, notice wahan
  ek frame chamkega — isliye wahan aadha fix nahi lagaya.
- Rule delete undo se wapas nahi aata (design; confirm hai). Cap
  par galti se hataaya rule haath se phir banana padega.
- Kharab-heavy import scan (~189 ms probe) kamzor phone par zyada
  lag sakta hai; size cap (512 KB) seema bandhta hai.

## Files badli

- `src/rules.js` — `nextRuleId` naya export.
- `src/app.js` — rule-add `nextRuleId` use karta hai; import par
  rule-chhootne ka tri-bhasha notice.
- `src/transfer.js` — `sanitizeRules`: kharab/duplicate pehle
  chhoote, phir pehle 100 sahi unique; header comment update.
- `test/editor-rules-cap.test.mjs` — naya, 14 test.
- `docs/EDITOR-RULES-CAP-WAVE33.md` — ye file.

Board/README/LEDGER/CHANGELOG/push-staging number nahi badle gaye,
push nahi kiya gaya.
