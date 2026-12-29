# Kheluma — Rule Preview Aur (Wave 43, Task 276)

> **Wave 45 sweep note:** neeche wala 280-char clamp varnan (surrogate pair girna, stored 279) ab current nahi hai — Wave 44 Task 281 mein clamp grapheme-safe hua (`test/rule-text-grapheme.test.mjs`); poora grapheme fit ho tabhi bachta hai. Ye doc us samay ka record hai. Real phone ab bhi UNTESTED hai.

Wave 42 Task 271 mein preview dangling ref par wahi
`UNKNOWN_TARGET` bolne laga jo add bolta hai. Is task mein
preview/add ka mel aur sentence ki sachchai aur kinaron par
test hui: checkpoint/door when-dangling, closeDoor
then-dangling, wrong-type ref, case-badla ref, padded ref,
cap (100 rules) par preview, clamp hue number/text ka
preview, aur saare event×action×bhasha sentence combo.
Enforced by `test/rule-preview-wave43.test.mjs` on every
test run (8 tests).

**Real phone: UNTESTED.** Saare number Node/fake-DOM on the
dev VM hain. Users 0, revenue ₹0 — ye sirf editor/rules sahi
rakhne ka kaam hai, koi user ya kamai ka daava nahi. Pilot
gate 0/10 waisa hi hai, koi scope expansion nahi.

## Chaar asal bug mile + fix hue

### 1. showText ka sandesh preview sentence mein badal jaata tha

`fillPhrase` (`src/rules.js`) placeholder bharne ke **baad**
`()` aur whitespace saaf karta tha — safai template ki thi,
par user ke sandesh par bhi lagti thi:

- sandesh `"( )"` preview se poora gayab
  (`संदेश दिखे: ""`), jabki khel mein wahi dikhta.
- `"hello () world"` ka `"()"` ud jaata tha.
- `"a  b"`, tab/newline sikud kar ek space ban jaate the.

Fix: value exact rakhi jaati hai; khaali optional id ke
koshthak template se hi hat-te hain, isliye "koi bhi
darwaza" wala sentence waisa hi saaf hai. Preview aur rule
card sandesh exact quote karte hain (card mein escaped
bhi); rules list summary ek-line hai isliye wahan
whitespace sikudta hai, par `"()"` wahan bhi bachta hai.

### 2. playSound sentence English id bolta tha

Picker mein "सिक्का" chuno, preview bolta tha
"आवाज़ बजे (coin)" — Hinglish mein bhi `(coin)`. Sentence
ab picker wala label bolta hai (hi सिक्का, en coin,
hinglish sikka; saari 6 awaaz × 3 bhasha test mein exact).
Stored rule mein id (`coin`) waisa hi rehta hai, sim/export
semantics nahi badli.

### 3. Cap par preview saaf sentence dikhata tha, add rukta tha

100 rules ho jaane par bhi preview naya rule ka saaf
sentence dikhata rehta tha, add dabane par
`TOO_MANY_RULES` rukta tha — Wave 42 wala "preview wahi
bole jo add bolega" usool yahan tootta tha. Fix
`src/app.js` `updateRulePreview` mein: param/dangling error
pehle, phir cap — add ke hi kram mein. 100va rule judte hi
preview cap bolta hai, ek rule hat-te hi sentence wapas
(add/remove dono par preview refresh). Saath mein preview
ka woh fallback bhi gaya jo `draftToRule` fail hone par
bhi saaf sentence bana deta tha — ab wahi error dikhta hai
jo add bolega.

### 4. showText ka 280-char clamp emoji beech se kaat deta tha

Sandesh 280 akshar se lamba ho aur 280vi jagah emoji ka
aadha hissa (surrogate pair) pade, to stored text mein
lone surrogate bachta tha aur preview mein toota akshar
dikhta tha. Ab pair poora girta hai (stored 279 akshar),
rule valid rehta hai.

## Kya-kya test hua (kinare)

- **Sentence combo:** 9 event × 8 action × 3 bhasha = 216
  default sentence — placeholder/`undefined`/`NaN`/khaali
  koshthak/double-space kahin nahi, "agar" sirf
  coin/enemy count-threshold par, har combo ka rule valid.
- **Dangling aur:** checkpoint/door when-ghost, closeDoor
  then-ghost, wrong-type (switch ki jagah door id, door ki
  jagah checkpoint id), case-badla `DOOR-1`, padded ghost —
  sab `UNKNOWN_TARGET` sahi path ke saath. Padded asal ref
  (`" door-1 "`) trim hokar asal banta hai, khaali when
  "koi bhi" jaayaz hai, draft par dangling lagane se draft
  unchanged. App mein checkpoint-dangling preview/status
  ek raay, rule nahi judta.
- **Clamp preview = stored:** addScore `0`/`-5` → 1,
  `2.5` → 3, `99999` → 1000 — preview stored number hi
  bolta hai. 300-akshar sandesh 280 par kata, preview mein
  stored text exact. Emoji/flag/family kinare par kataav
  pair nahi todta.
- **Cap preview/add:** 99 par sentence, 100va judte hi
  preview cap, dangling+cap par param error pehle (add
  status bhi wahi), dangling theek karne par cap wapas,
  rule hatane par sentence wapas.
- **Preview = stored:** app mein showText `"( ) a  b"` aur
  playSound coin jodkar stored rule ka sentence preview ke
  barabar, stored sound id `coin` hi.

## Honest limits

- **Real phone UNTESTED** — upar ke saare number Node/dev
  VM ke hain, app wala hissa fake-DOM hai. Asal phone par
  preview ka feel unproven hai.
- Clamp chupke se hota hai (99999 → 1000) — preview stored
  number sach bolta hai, par "tumhara number kata" alag se
  nahi bolta; form ka range hint pehle se hai. Ye jaan-
  boojh kar is task mein nahi badla.
- Dangling stored rule jaan-boojh kar valid rehta hai
  (Wave 41/42 wala faisla barkarar); preview sirf naye
  rule ke liye sach bolta hai.
- Users 0, revenue ₹0. Koi naya feature, user ya kamai ka
  daava is task se nahi banta.
