# Kheluma — Rule Dangling Kinare Aur (Wave 42, Task 271)

> **Wave 45 sweep note:** neeche wale preview dangling fix ke baad preview/add mel aur kinare jaanche gaye (`docs/RULE-PREVIEW-WAVE43.md`) aur Wave 44 Task 281 mein text clamp grapheme-safe hua (`test/rule-text-grapheme.test.mjs`). Ye doc us samay ka record hai. Real phone ab bhi UNTESTED hai.

Wave 41 Task 266 mein picker ka dangling when-ref
`UNKNOWN_TARGET` error nigal jaata tha — rule "koi bhi
switch" bankar jud jaata tha, woh fix hua
(`docs/RULE-ENTITY-REF-WAVE41.md`). Is task mein dangling
refs ke aur kinare test hue: then-side dangling target,
when+then dono dangling, entity delete ke baad bacha rule,
import/share se aaya dangling ref, undo/redo ke baad
dangling, rule edit karke target hataana, aur
duplicate/dangling mix. Enforced by
`test/rule-dangling-wave42.test.mjs` on every test run.

**Real phone: UNTESTED.** Saare number Node/fake-DOM on the
dev VM hain. Users 0, revenue ₹0 — ye sirf editor/rules sahi
rakhne ka kaam hai, koi user ya kamai ka daava nahi. Pilot
gate 0/10 waisa hi hai, koi scope expansion nahi.

## Teen asal bug mile + fix hue

### 1. Preview dangling ref chupke se gira deta tha

Add rukna Wave 41 mein fix hua tha, lekin rule preview
(`src/app.js` `updateRulePreview`) `currentDraft()` ke
errors phenk deta tha aur bache hue draft ka sentence
dikhaata tha. Fake-DOM mein saabit, fix se pehle:

- when-side dangling switch chuna ho to preview
  "जब बटन दबे तो दरवाज़ा खुले (door-1)" — bilkul "koi bhi
  switch" jaisa, jo user ne chuna hi nahi tha.
- then-side dangling darwaza ho to preview
  "जब बटन दबे (switch-1) तो दरवाज़ा खुले" — bina darwaze ke.
- dono dangling hon to preview bilkul saaf sentence tha,
  jabki add dabane par `UNKNOWN_TARGET` rukta tha.

Fix: galti ho to preview wahi `formatErrors` sandesh
dikhaata hai jo add bolega — `UNKNOWN_TARGET` copy teeno
bhasha (hi/en/hinglish) mein pehle se thi, nayi copy nahi
lagi. Asal ref par sentence exact waisa hi hai, aur khaali
when ("koi bhi") ka sentence dangling se ab saaf alag hai.

### 2. Game badalne par picker purane game ke dangling choice dikhaata tha

`adoptGame()` (import/share-link/new-game/remix/template/
project-load sab raaste) rules list to nayi banata tha,
lekin rule picker ke param form purane game ke entities
par atke rehte the. Share-link se khula game bhi demo ke
`door-1`/`switch-1` offer karta tha jo us game mein the hi
nahi — chuno to add par `UNKNOWN_TARGET` rukta tha, par
picker khud dangling choice de raha tha. Blank naya game
banane par bhi purane choice bache rehte the.

Fix `src/app.js` mein hai: `adoptGame()` ab picker naye
game ke entities se dobara bharta hai (`ruleParamsReady`
jhanda boot se pehle ke adopt ko bachata hai). Test pin:
share game mein `darwaza-9`/`button-9` picker mein hain,
demo ke `door-1`/`switch-1` nahi; naya blank game purane
choice nahi rakhta. Share se aaya dangling rule khud exact
bachta hai (neeche dekho).

### 3. `validateRuleParams` pattern-galti par do virodhi error deta tha

Context ke saath 129-char ya bad-charset ref par
`validateRuleParams` `BAD_PARAM` + `UNKNOWN_TARGET` dono
deta tha ("id galat hai" aur "game mein nahi mila" ek
saath), jabki `coerceRuleParams` sirf `BAD_PARAM` deta
tha. Fix `src/rules.js` mein hai: pattern sahi ho tabhi
`UNKNOWN_TARGET` jaanch hoti hai. Pattern-sahi dangling/
wrong-type par `UNKNOWN_TARGET` waisa hi hai. Koi sim
semantics nahi badli, `simHash`/hash pins barkarar — test
mein dangling aur duplicate-dangling hash control jaisa pin
hai.

## Kya-kya test hua (kinare)

- **Then-side + dono dangling:** coerce dono side ke error
  path ke saath (`when.switchId`/`then.doorId`), draft par
  lagane se asal draft unchanged, app mein add rukta hai +
  ek hi `UNKNOWN_TARGET` Hindi status, preview bhi wahi
  (bug 1). Stored dono-dangling rule game mein valid hai,
  asal switch dabne par nahi chalta, ghost darwaza/pending-
  close nahi banta, hash control jaisa.
- **Entity delete ke baad bacha rule:** `removeEntity` +
  `removeEntityAt` (door + checkpoint) aur resize se gira
  kinare wala darwaza — teeno par rule dangling exact
  bachta hai, game valid rehta hai. Naya darwaza rakho to
  `door-2` maujood hone par `door-3` banta hai, dangling
  `door-1` chupke se naye darwaze par nahi jaata. Resize
  undo par darwaza wapas, rule phir asal.
- **Import/share se aaya dangling:** dono-dangling +
  then-dangling rule import/export/share/remix sab par
  exact, bina warning (jaan-boojh kar: dangling stored rule
  valid hai), hash waisa hi, sentence teeno bhasha mein
  ghost id exact dikhaata hai. Share-link se khulne par
  picker naye game ka hai (bug 2).
- **Undo/redo ke baad dangling:** door+switch delete →
  undo/redo kadam-kadam hash exact, rule har kadam exact.
  Beech mein joda naya (dangling) rule undo par nahi mitta
  (diff-entry sirf entity chhoota hai). Undo ke baad naya
  kaam redo saaf karta hai, dangling haalat redo se chupke
  se wapas nahi aati.
- **Rule edit karke target hataana:** `replaceRule` se
  then-side required target hatao to `MISSING_PARAM`, game
  bilkul unchanged; when-side optional hatao to "koi bhi"
  jaayaz, purana id bana rehta hai. Edit karke dono
  dangling karna stored roop mein jaayaz hai aur edit se
  theek bhi hota hai; duplicate id par edit rukta hai.
  Dangling rule `removeRule` se hat-ta hai, baaki exact.
- **Duplicate/dangling mix:** import mein 98 dangling +
  duplicate-id + invalid (129-char) + extra — 99 bachte
  hain, 2 warning, pehle par kul ginti 2, notice teeno
  bhasha mein "2 niyam nahi aaye". Cap ke upar 101 dangling
  mein 100 bachte, 1 truncated warning. Duplicate rule id
  + dangling par validate `DUPLICATE_ID` aur share encode
  reject; duplicate entity id + dangling rule par import
  reject. Engine mein duplicate dangling ref ke record
  bante hain par ghost state nahi, hash control jaisa. Sim
  mein asal switch dabne par dangling-switch rule nahi
  chalta, "koi bhi" wala chalta hai (score se saabit).

## Honest limits

- **Real phone UNTESTED** — upar ke saare number Node/dev
  VM ke hain, app wala hissa fake-DOM hai. Asal phone par
  preview/picker ka feel unproven hai.
- Entity delete/place ke baad picker form turant dobara
  nahi banta (canvas/keyboard ke kai raaste hain) — purana
  choice form mein reh sakta hai, lekin ab preview aur add
  dono `UNKNOWN_TARGET` saaf bolte hain, chupke se galat
  rule nahi judta. Game badalne wala raasta (adoptGame)
  is task mein fix hua.
- Dangling stored rule jaan-boojh kar valid rehta hai
  (entity delete par rule chupke se nahi jaata) aur import/
  share use bina warning rakhte hain — Wave 41 wala faisla
  barkarar. Purane dangling rule ko UI mein alag se
  dikhana is task ke scope se bahar hai.
- Users 0, revenue ₹0. Koi naya feature, user ya kamai ka
  daava is task se nahi banta.
