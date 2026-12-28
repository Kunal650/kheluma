# Kheluma — Rule Entity-Reference Kinare Aur (Wave 41, Task 266)

> **Wave 43 sweep note:** neeche picker-add wala dangling fix
> poora kinara nahi tha — preview dangling ref chupke se gira
> deta tha, game badalne par picker purane choice dikhaata tha
> aur `validateRuleParams` do virodhi error deta tha; teeno
> Wave 42 Task 271 mein fix hue
> (`docs/RULE-DANGLING-WAVE42.md`). Stored dangling rule valid
> rehne wala faisla barkarar hai. Ye doc us samay ka record
> hai; real phone ab bhi UNTESTED hai.

Wave 40 Task 261 mein rule ke entity-reference param
(`doorId`/`switchId`/`checkpointId`) ka pattern 64 se
128-char hua tha (`docs/ENTITY-ID-HUGE-WAVE40.md`). Is task
mein uske aage ke kinare test hue: lambai 65/127/128/129 har
ref param par, charset kinare, dangling/wrong-type ref,
duplicate (picker choice/entity/rule id/ref), switch ke
`props.targetId` aur key/door ke `props.keyId` lambe, aur
picker/validation/import/export/share/remix/standalone-
export/editor/sim sab raaston par round-trip. Enforced by
`test/rule-entity-ref-wave41.test.mjs` on every test run.

**Real phone: UNTESTED.** Saare number Node/fake-DOM on the
dev VM hain. Users 0, revenue ₹0 — ye sirf editor/rules sahi
rakhne ka kaam hai, koi user ya kamai ka daava nahi. Pilot
gate 0/10 waisa hi hai, koi scope expansion nahi.

## Ek asal bug mila + fix hua

### Picker ka dangling when-ref chupke se "koi bhi" ban jaata tha

App ka `currentDraft()` (`src/app.js`) when aur then dono
side ke param coerce karta tha, lekin sirf then-side ke
errors lautaata tha. Nateeja, fix se pehle fake-DOM mein
saabit: picker mein 128-char switch chuna ho jo ab game mein
nahi hai (entity hata diya gaya, form purana selection rakhe
hai) aur then-side bilkul sahi ho, to rule bina `switchId`
ke jud jaata tha — matlab "koi bhi switch dabne par", jo
user ne chuna hi nahi tha, aur koi status bhi nahi dikhta
tha. Then-side ka dangling ref pehle se rukta tha
(`UNKNOWN_TARGET` status), sirf when-side nigal jaata tha.
Ye kisi bhi lambai ke ref par hota tha, 128-char par bhi.

Fix `src/app.js` mein hai: `currentDraft()` ab dono side ke
errors jodkar lautaata hai, isliye dangling when-ref par
rule nahi judta aur `UNKNOWN_TARGET` status dikhta hai.
Asal 128-char switch maujood ho to rule exact judta hai
(test pin). Koi sim semantics nahi badli, isliye
`simHash`/hash pins par koi asar nahi — test mein dangling
`openDoor` ka hash control jaisa pin hai.

## Kya-kya test hua (kinare)

- **Lambai har param par:** when ke `doorId`/`switchId`/
  `checkpointId` aur then ke `openDoor`/`closeDoor`
  `doorId` — 1/64/65/127/128-char valid, 129-char har jagah
  `BAD_PARAM`: `validateRules`, `coerceRuleParams`,
  `validateRuleParams`, picker choices, form HTML option.
  Required default pehla valid lamba target deta hai
  (invalid pehla chhootta hai), optional ka default param
  gayab ("koi bhi"). Draft raasta 128 par exact, 129 par
  draft unchanged + `BAD_PARAM`.
- **Charset:** `-`/`_`/`__proto__`/`constructor`/`prototype`
  aur 128-char `-`/`_` valid; `.`/`/`/`\`/space/newline/
  Devanagari/emoji/quote/`<>`/`=`/`:`/`;`/`,`/`#`/`?`/`&`/
  `%`/`+`/`~`/`@`/`!`/`$`/bracket/`|`/`^`/`*`, `../etc`,
  zero-width/bidi nishan — coerce aur validate dono reject,
  ek raay. Form trim kinare-space wala 128-char ref saaf
  karke exact banata hai; stored rule mein wahi space
  `BAD_PARAM` hai aur strict `validateRuleParams` trim nahi
  karta. Non-string (`42`/bool/object/array) stored aur form
  dono mein `BAD_PARAM`; khaali/null optional form mein
  "koi bhi" (param gayab), stored mein `BAD_PARAM`.
  `__proto__` naam ka darwaza rule se asal mein khulta hai,
  prototype nahi bigadta.
- **Dangling/wrong-type:** 127-char prefix, switch id door
  ki jagah, door id switch ki jagah — context ke saath
  coerce/`validateRuleParams` `UNKNOWN_TARGET`, context bina
  sirf pattern jaanch. Stored dangling rules (darwaza
  delete, rule reh gaya) game mein valid rehte hain aur
  import/share unhe exact rakhte hain, bina warning.
  Engine dangling 128-char door ko ghost nahi banata
  (`openedDoors` khaali, hash control jaisa). Form mein
  dangling current value selected option bankar dikhta hai,
  chupke se gayab nahi hota.
- **Duplicate:** picker choices duplicate/invalid/129-char
  id dedup-drop karti hain (`{targets}` context bhi wahi);
  duplicate 128-char entity id import/share reject
  (`DUPLICATE_ID`); duplicate rule id validate mein
  `DUPLICATE_ID`, import mein dusra drop + warning, pehla
  exact; duplicate ref alag rule id ke saath jaayaz hai.
  Cap 100 rules sab 128-char ref ke saath export→import aur
  share round-trip exact.
- **Round-trip:** 128-char door/switch/checkpoint id, switch
  `props.targetId` aur key/door `props.keyId` (128-char) ke
  saath poori game — export→import (hash waisa hi), share
  encode→decode, remixCopy, sentence/card, aur standalone
  export HTML mein saare lambe ref exact. 129-char ref wali
  game export/share reject, import woh rule drop karke
  warning deta hai aur sahi rule bacha rehta hai.
- **Sim/editor:** 128-char checkpoint/key/switch/door wali
  game bot se jeet-ti hai (key mili, darwaza khula,
  checkpoint exact), validator saaf. Engine ref exact string
  hai — 127-char prefix ya bade-akshar wala switch nahi
  chalta, `closeDoor` 128-char par exact. Editor mein lamba
  darwaza hatao to rule dangling bachta hai (game valid),
  undo par hash exact wapas, redo par darwaza gaya.
- **App picker (bug sequence):** upar wala fix poori tarah —
  dangling 128-char switch par rule nahi judta +
  `UNKNOWN_TARGET` Hindi status, then-side dangling bhi
  rukta hai, asal 128-char switch ho to rule exact judta hai.

## Honest limits

- **Real phone UNTESTED** — upar ke saare number Node/dev
  VM ke hain, app wala hissa fake-DOM hai. Asal phone par
  picker ka feel (128-char option ki lambai) unproven hai.
- Emoji/unicode entity id rule param mein ab bhi nahi
  chalti — charset `[A-Za-z0-9_-]` hi hai (Wave 40 wala
  faisla barkarar). Wahi darwaza switch `props.targetId` se
  sim mein khulta hai, rule se nahi. Editor khud hamesha
  ASCII id mint karta hai, isliye aam raasta poora theek hai.
- Dangling stored rule jaan-boojh kar valid rehta hai
  (entity delete par rule chupke se nahi jaata); picker se
  naya rule jodte waqt dangling ref ab rukta hai. Purane
  dangling rule ko UI mein alag se dikhana is task ke scope
  se bahar hai.
- Users 0, revenue ₹0. Koi naya feature, user ya kamai ka
  daava is task se nahi banta.
