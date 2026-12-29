# Sim Seema Aur — Wave 49 Task 308

> **Wave 51 sweep note:** neeche platform `active` band-flag
> sirf `false/'false'/0` tak likha hai — Wave 50 Task 313 mein
> `'False'/'FALSE'/' false '/'0'/'off'/'no'` roop bhi band
> platform hue, aur boolean kinare (won/dead, input, door/
> switch props) bhi band hue (`docs/SIM-BOOLEAN-WAVE50.md`).
> Ye doc us samay ka record hai. Real phone ab bhi UNTESTED hai.

Wave 47–48 (`docs/SIM-DT-SEEMA-WAVE47.md`,
`docs/SIM-COORD-SEEMA-WAVE48.md`) ke baad bache kharab maan:
gravity/jump/friction, enemy speed, platform, rules params — hang,
god-mode, ya jhoothi jeet na dein. Niyam wahi: kharab seema/default
par gire, normal game ka simHash/behaviour byte-identical, ank Latin,
sankhya invent nahi.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone
UNTESTED.** Saboot Node unit test hai
(`test/sim-seema-more.test.mjs`, 8 test, 8/8 pass; saath mein
sim-coord-wave48 + sim-dt-wave47 + sim + sim-hardening + gameplay +
rules + templates + tutorial-levels + export-play-sim + exporter +
door-index/door-ghost/door-stacked + entities-cap-playtest + schema
260/260 pass). Board/ledger/README numbers is task mein nahi chhue —
coordinator integrate karega. Push/commit nahi kiya.

## Jaanch ka natija: asal bug mile, fix hue

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| Kharab boolean state (`src/sim.js` `sanitizeState`) | `dead='false'` tick freeze, `won=1` **jhoothi jeet**, `onGround=1` hawa mein jump, `_hazardGrace=1` hazard par **amar (god-mode)**, enemy `alive='false'` phir bhi maarta tha | Sirf asal `true` sach hai; kharab boolean `false` par |
| Kharab container state | `enemies=null`, `platforms=42/[null]`, `collected/keys/activeSwitches` non-Set, `player=null`, `respawnPoint=null` (hurt par) — har tick TypeError, khel crash/freeze; entities array baad mein 2 lakh ho jaye to tick O(n) freeze (~0.9s/10 tick naapa) | Non-array khaali, non-object entry hata, Set dobara banta hai (array wala `openedDoors` khula darwaza bacha kar), player/spawn/respawn default, entities 2000 cap state par bhi |
| Platform `active` kharab import | `props.active='false'/0` schema-pass tha phir bhi platform chalta tha; validator use model karke jhootha PASS de sakta tha | `false/'false'/0` band platform (sim + validator ek jaisa); switch use shuru kar sakta hai |
| Rules huge array (`src/rules.js` `validateRules`) | 2 lakh rule poora scan/validate ~1.4s, bada array hang; schema pehle hi slice karta tha, seedha `createRuleEngine` nahi | `TOO_MANY_RULES` ke saath sirf pehle 100 jaancho (schema jaisa); 10 lakh rule ~3ms naapa |
| Rule context kharab maan | `coins=1e308` / `score=1e308` context **jhoothi jeet** deta tha (Infinity pehle se rukta tha, bada finite nahi) | Coins/stomps 0..2000, score 0..1e12 (sim/entities cap jaisa) — usse bada kharab maan 0 par; asal maan waisa hi |
| `addScore`/`addLife` baar-baar fire | Score 1e12 aur lives 99999 ki sim seema paar ho jaati thi (100 fire par 100499 lives naapa) | Wahi seema par cap; kharab purana maan 0 se shuru |

## Baaki jaanch: sahi nikli, test mein pin hai

| Kinara | Haal |
|---|---|
| Gravity/jump/moveSpeed/friction kharab settings se | Game data mein hai hi nahi — `PHYSICS` frozen constant; `gravity=0/-1800/NaN`, `jumpVelocity=1e308/0`, `moveSpeed=0`, `friction=NaN/-1` par hash control ke barabar. Friction hai hi nahi: input chhodte hi vx 0 |
| Enemy speed/range kharab props | Speed 0..400 (guardian 40), range 0..256 tile, string/NaN/Infinity default par — position finite, hang nahi |
| Platform speed/distance/wTiles/axis kharab props | Speed 0..400, distance/wTiles 256 tile cap, axis kharab par 'x' — finite, hang nahi |
| Rule param kinare + timerBelow context | Max param (scoreAtLeast 100000, addScore 1000, timerBelow 3600, addLife 5) valid; `timeLeft=1e308/-5/NaN/Infinity/'5'` par jeet nahi, asal 5s par jeet hai |
| Normal behaviour | 180 tick mila-jula run (enemy + platform + timer + jump) hash `32c708e1` Wave48 pin ke barabar; door hash pin bhi pass |

## Seema / note

- Schema/share raasta kharab rules count pehle hi rokta hai; ye fix
  sim/rules-level defense hai taaki seedha kharab data/state mile to
  bhi hang/freeze/god-mode/jhoothi jeet na ho — Wave 46–48 wala
  pattern. Platform `active` wala case schema se bhi aa sakta tha.
- Seema asal khel se badi hain (coins/stomps 2000 = entities cap,
  score 1e12, lives 99999) taaki normal khel/hash kabhi na badle;
  sirf kharab maan girta hai.
- Asal phone vyavhaar **UNTESTED** hai; jaanch Node test hai.

## Chhue gaye file

- `src/sim.js` — `sanitizeState` boolean/container/type seema,
  entities cap, platform `active` kharab maan, `OpenedDoorSet`
  iterable constructor
- `src/rules.js` — `validateRules` kaam cap, context maan seema,
  `addScore`/`addLife` cap
- `src/validator.js` — band platform (`active='false'/0`) model nahi
- `test/sim-seema-more.test.mjs` — naya, 8 test
- `docs/SIM-SEEMA-WAVE49.md` — ye doc
