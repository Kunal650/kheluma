# Kheluma — Entity Id Huge/Weird Kinare (Wave 40, Task 261)

Wave 39 ke door-id fix (`docs/DOOR-ID-REUSE-WAVE39.md`:
`nextEntityId` BigInt + cap fallback) ke aage baaki saare
entity types (start/coin/key/checkpoint/goal/hazard/enemy/
movingPlatform/signboard/switch) aur baaki raaston
(import/share/remix/template/undo-redo/keyboard place/cap
2000/sim/validator/rules) par huge/weird id kinare: huge ank,
negative, leading zeros, unicode/emoji id, duplicate huge.
Enforced by `test/entity-id-huge-wave40.test.mjs` on every
test run.

**Real phone: UNTESTED.** Saare number Node on the dev VM
hain. Users 0, revenue ₹0 — ye sirf editor/sim sahi rakhne
ka kaam hai, koi user ya kamai ka daava nahi. Pilot gate
0/10 waisa hi hai, koi scope expansion nahi.

## Ek asal bug mila + fix hua

### Editor-mint 65+ char darwaza rule target ban nahi sakta tha

Entity id cap schema mein 128 chars hai, aur editor import
ki lambi suffix ke baad 65..128-char id khud mint karta hai
(misaal: import ki 65-char `door-999…9` ke baad naya darwaza
66-char `door-1000…0`). Lekin rule ke entity-reference param
(`doorId`/`switchId`/`checkpointId`) 64-char pattern par
rukte the. Nateeja, fix se pehle saabit:

- `ruleTargetChoices` us darwaze ko picker mein dikhata hi
  nahi tha (choices khaali), `defaultRuleParams` `{}` deta
  tha, `coerceRuleParams`/`validateRules` `BAD_PARAM` dete
  the.
- Us darwaze wala rule jodte hi poora game schema-invalid ho
  jata tha aur share encode fail hota tha.
- Wahi game import karne par rule chupke se drop ho jata tha
  (`INVALID_RULE_DROPPED` warning ke saath, game bina rule ke
  khulta tha).

Fix `src/rules.js` mein hai: entity-reference param ka
pattern ab entity cap tak hai (`ENTITY_ID_PATTERN`,
`[A-Za-z0-9_-]{1,128}`) — `validateParams`,
`ruleTargetChoices` aur `coerceRuleParams` teeno jagah.
Charset waisa hi hai (`../etc` ab bhi `BAD_PARAM`), rule ki
apni id cap 64 hi rehti hai (65-char rule id ab bhi
`BAD_ID`). Koi sim semantics nahi badli, isliye
`simHash`/hash pins par koi asar nahi — test mein huge/
unicode game ka hash control jaisa pin hai. Behaviour
badlav sirf itna hai: 65..128-char entity-reference ab valid
hai, jo pehle galti se reject/drop hota tha.

## Kya-kya test hua (kinare)

- **Har type, weird suffix:** `1e+21`, negative (`-5`),
  leading zeros (`0007` → `…-8`), `0`, Devanagari/Arabic/
  fullwidth ank, emoji suffix, ` 5`/`+5`/`5.0`/`0x10`/
  `Infinity`/`NaN`/`1_000` — atakna nahi, naya id unique aur
  valid; start har baar purane ko hata kar `start-1`.
- **Har type, 2^53:** `…-9007199254740991` → `…992` → `…993`
  (BigInt). Prefix gin-ti hai, type nahi: coin ke paas
  `door-<huge>` ho to darwaza uske aage mint hota hai; coin
  ke paas `start-<huge>` ho to naya start bhi uske aage.
- **Har type, 128-char id:** import/share decode/remixCopy/
  landing-remix mein id exact, naya place fallback `<type>-1`
  (movingPlatform samet). Cap kinare: 127-char all-9 se
  128-char agla, 128-char `1`+zeros se wahi lambai `+1`,
  128-char leading-zero value se chhota number; leading-zero
  parivaar (`coin-1/01/001/0001`) chaaro alag id, agla
  `coin-2`; fallback ke chhote number dusri type ke paas hon
  to uske aage (`coin-3`).
- **Duplicate huge:** coin-coin, coin-enemy aur emoji id
  duplicate — import reject (`DUPLICATE_ID`, game null),
  share encode bhi reject. `remixCopy` validate nahi karta
  (caller pehle decode karta hai), isliye dup copy valid
  nahi banti aur share phir bhi reject karta hai — pin hai,
  feature ka daava nahi.
- **Unicode/emoji/weird id:** emoji, Devanagari/Arabic/
  fullwidth ank, zero-width/bidi nishan, composed banam
  decomposed, `"><script>…`, `__proto__`/`constructor`,
  kinare space, bade akshar — import/share exact roundtrip,
  agla id saaf `coin-1`. Emoji lambai UTF-16 units mein gini
  jaati hai: 64 emoji = 128 valid, 65 = 130 `BAD_ENTITY_ID`.
  Composed/decomposed/zero-width/`__proto__` coin chaaro
  alag collect hote hain (score 4). Signboard weird id HTML
  mein escaped hai, markup nahi banta; erase raasta emoji id
  exact pehchanta hai.
- **Keyboard place:** har palette choice (enemy flyer/
  guardian samet) Shift+Enter intent se huge maujuda id par
  `<type>-1` deta hai, props bache rehte hain.
- **Template/remix:** har template ki `templateCopy` aur
  `startRemix` copy valid, har type place karne par bhi
  valid-unique.
- **Undo/redo:** 128-char enemy par fallback place →
  undo/redo exact; huge entity remove → undo exact wapas;
  huge start badlav → undo purana huge start, redo naya.
- **Cap 2000:** har type ki 128-char id ke saath cap bhara —
  start ke alawa har place mana aur kuch badla nahi, cap par
  start badlav hota hai, ek coin hatao to huge enemy ke
  bawjood fallback `enemy-1`. Cap par share roundtrip mein
  saari id exact aur export→import par `gameHash` waisa hi.
- **Sim/validator:** emoji coin, 128-char `keyId` wali chaabi,
  scientific checkpoint/platform, HTML-wala signboard id,
  negative switch id se emoji darwaza, huge enemy/hazard —
  game jeet-ti hai, validator saaf, hash control jaisa.
- **Rule bug sequence:** upar wala fix poori tarah — choices,
  default, coerce, validate, share decode aur import mein
  rule exact bachta hai, engine mint darwaza kholta hai;
  128-char door/switch/checkpoint reference chalta hai;
  129-char/`../etc`/emoji/space wala `doorId` ab bhi
  `BAD_PARAM`, 65-char rule id ab bhi `BAD_ID`.

## Honest limits

- **Real phone UNTESTED** — upar ke saare number Node/dev
  VM ke hain. Low-end phone par editor feel ab bhi
  unproven hai.
- Emoji/unicode entity id rule param (`doorId` aadi) mein ab
  bhi nahi chalti — charset `[A-Za-z0-9_-]` hi hai. Wahi
  darwaza switch ke `props.targetId` se sim mein khulta hai
  (test pin), lekin rule se nahi. Ye asangati jaan-boojh kar
  nahi badli gayi: charset kholne se `../etc` jaisi pin
  toot-ti aur rule suraksha jaanch dobara karni padti; editor
  khud hamesha ASCII id mint karta hai, isliye aam raasta
  poora theek hai.
- Id ki pehchan exact string hai: composed/decomposed,
  leading-zero aur zero-width wale roop alag id hain,
  duplicate nahi maane jaate. Normalisation schema badlav
  hoga, is task ke scope se bahar hai.
- Users 0, revenue ₹0. Koi naya feature, user ya kamai ka
  daava is task se nahi banta.
