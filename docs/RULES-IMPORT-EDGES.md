# Rules Import Edges — Task 231

Sach pehle: Kheluma ke users **0** hain, revenue **₹0** hai, pilot
gate **0/10** hai, aur **real phone par ye sab UNTESTED hai**. Ye
jaanch Wave 33 Task 229 (`docs/EDITOR-RULES-CAP-WAVE33.md`) ke
rules cap/import fixes ke aage ki hai: kharab/duplicate/
missing-field rules, cap se zyada, galat type, bade payload,
notice tri-bhasha. Code padhkar + Node test
(`test/rules-import-edges.test.mjs`, fake-DOM boot sim + unit).

Test result: **naye 13 test, 13 pass**; saath mein
`editor-rules-cap` + `transfer` + `security-wave5` + `share`
ke **64 test, 64 pass** (kul chalaye **77/77 pass**). Poora suite
coordinator chalayega.

## Asal bug mile aur FIX hue (3) — rule chup-chaap chhoot-ta tha

Task 229 ne import notice lagaya tha, par notice sirf
`INVALID_RULE_DROPPED` / rules-`TRUNCATED` warning par aata hai.
Teen raaste us code ko bypass karte the:

### A. Non-object rule entry

`rules: [null, sahiRule]` (ya string/number/bool/array entry) —
kharab entry `DROPPED_VALUE` warning ke saath chhoot-ti thi,
notice nahi aata tha. Fix: `sanitizeRules` ab
`INVALID_RULE_DROPPED` deta hai.

### B. `rules` hi galat type

`rules: "junk"` / object / null / number — saare rule gayab,
game import ok, notice nahi (wahi `DROPPED_VALUE`). Fix: wahi,
`INVALID_RULE_DROPPED` path `rules` par.

### C. Warnings-cap ki baadh notice daba deti thi

Warnings list 100 par cap hai aur rules sabse aakhir mein
sanitize hote hain. File mein 150 junk top-level keys + 101
rules (ya 1 kharab rule) ho to cap pehle bhar jaata tha,
rule-loss warning record hi nahi hota tha — sirf
`WARNINGS_TRUNCATED` bachta tha, notice gayab. Fix: `warn()`
pehla rule-loss warning har kind ka (`INVALID_RULE_DROPPED`,
rules-`TRUNCATED`) cap bharne ke baad bhi record karta hai.
Report phir bhi bounded hai (zyada se zyada cap + marker + 2).

Teeno fix `src/transfer.js` mein hain; app ka notice code
badalna nahi pada. Boot sim mein teeno raaston par exact
tri-bhasha notice pin hai (हिन्दी / English / Hinglish), saaf
import par notice nahi.

## Jaanch — jo sahi mila (test se pin)

- **Missing-field / galat type**: no id/when/then, khaali object,
  id number/Hindi/65-akshar, when string, then array, `n`
  string/float/0/999/missing, extra key/param, text 281, galat
  sound — sab chhoote, sahi sibling bacha, rule-loss warning
  aaya. Kinare ke sahi (id 64 akshar, text 280) bache, jhootha
  notice nahi.
- **Duplicate**: pehla jeet-ta hai (alag action wala pehla raha,
  baad ke 2 duplicate report hue); pehla usi id ka kharab ho to
  sahi dusra bachta hai; case alag (`Rule-1` vs `rule-1`) = id
  alag, dono bache.
- **Cap interplay**: 99 sahi + kharab + sahi = poore 100,
  `TRUNCATED` nahi; 100 sahi ke baad kharab bhi `TRUNCATED`
  deta hai; 100 sahi + 5000 kharab par warnings bounded, ek hi
  `TRUNCATED`, crash nahi.
- **Bada payload**: theek 512 KB (space-padded) import chala,
  cap+1 `TOO_LARGE` + game null; Hindi text akshar mein cap ke
  andar par UTF-8 bytes mein paar ho to bhi `TOO_LARGE`. Cap ke
  andar 400K-akshar text wala rule, 150-junk-keys wala rule
  (keys pehle ya baad mein), gehri nesting wala rule — chhoote,
  sibling bacha. Rule ke andar `__proto__`: key drop, rule
  bacha, pollution nahi, jhootha rule-loss nahi. `n=1e999`
  (Infinity) wala rule chhoota.
- **Saaf raaste**: saare kharab = `rules: []` par valid game,
  export chala, teeno chhootna report hua; khaali rules par
  zero warning; gande import ke baad export → dobara import
  par koi rule-loss nahi (notice dobara nahi aayega).

## Bache hue risk / UNTESTED

- **Real phone UNTESTED**: asli browser mein file-picker import
  aur status notice kitni der dikhta hai — fake-DOM sim sirf
  status text/state prove karta hai.
- Share-landing/remix raaste par truncation notice ab bhi nahi
  hai (Task 229 wala jaana hua risk, waisa hi hai): app se bana
  link 100 se zyada la nahi sakta, ye sirf haath-bane
  link/file par hota hai. Warnings ab wahan bhi sahi code
  dete hain, par landing UI unhe dikhaata nahi.
- `rules` galat type ho to poora rules khaana jaata hai
  (merge/repair nahi hota) — ab kam se kam notice aata hai.

## Files badli

- `src/transfer.js` — non-object/non-array rules par
  `INVALID_RULE_DROPPED`; `warn()` rule-loss warning ko
  warnings-cap ki baadh mein bhi record karta hai; comments.
- `test/rules-import-edges.test.mjs` — naya, 13 test.
- `docs/RULES-IMPORT-EDGES.md` — ye file.

Board/README/LEDGER/CHANGELOG number nahi badle gaye, push
nahi kiya gaya.
