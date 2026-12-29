# Sim Boolean Aur — Wave 50 Task 313

Wave 49 (`docs/SIM-SEEMA-WAVE49.md`) mein kharab boolean state fix
hue the (jhoothi jeet/god-mode/hawa-jump). Is wave mein bache
boolean kinare: entity/rule/platform ke boolean fields mein string
`"false"`/1/0/null/object/array, won/lost/dead flags, door
open/closed, switch on/off, checkpoint reached, invulnerable,
gravity flip jaise flags. Niyam wahi: kharab maan seema/default par,
normal game ka simHash/behaviour byte-identical, ank Latin,
sankhya invent nahi.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone
UNTESTED.** Saboot Node unit test hai
(`test/sim-boolean-wave50.test.mjs`, 8 test, 8/8 pass; saath mein
sim-seema-wave49 + sim-coord-wave48 + sim-dt-wave47 + sim +
sim-hardening + gameplay + rules + validator(-hi) + renderer +
input/touch + schema + templates + tutorial-levels +
export-play-sim + exporter + door-index/door-ghost/door-stacked +
entities-cap-playtest + session + share-card/thumbnail
363/363 pass). Board/ledger/README numbers is task mein nahi
chhue — coordinator integrate karega. Push/commit nahi kiya.

## Jaanch ka natija: asal bug mile, fix hue

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| Input boolean (`src/sim.js` `stepOnce`) | `right='false'`/1/object/array dabaa maana jaata tha — khiladi chalta tha, `jump='false'` par kudta tha | Sirf asal `true` dabaa hai; asal input waisa hi |
| Platform `active` band-flag ke roop (sim + validator) | `active='False'/'FALSE'/' false '/'0'/'off'/'no'` schema-pass tha phir bhi platform chalta tha (Wave49 sirf `false/'false'/0` pakadta tha) | Band-flag ke ye roop bhi band platform, sim + validator ek jaisa; baaki kharab maan (`1/'true'/null/object/array`) default chalta platform |
| HUD `showScore/showLives/showTimer` (`hudText`) | `show*='false'/0/'0'` phir bhi HUD dikhta tha | Band-flag chhupata hai; baaki kharab maan default dikhta hai |
| `endTextFor` + `simHash` won/dead | `won='false'`/1/object jeet ka text deta tha aur hash mein jeet ginta tha (step se pehle/bina sanitize) | Sirf asal `true` jeet/haar; normal hash pin barkarar |
| Rule param coerce (`src/rules.js` `coerceRuleParams`) | `count=true` → 1, `count=[5]` → 5 ban jaata tha (`Number()` coercion) | Boolean/array/object ank nahi banta, `BAD_PARAM`; ank-string/number waisa hi |
| Haar ke baad `winGame` rule | Usi tick coin+hazard par dead ke baad coin-rule jeet de sakta tha (won+dead dono) | `dead===true` par `winGame` nahi lagta; jeet ke baad haar ka purana vyavhaar test-pin hai, waisa hi rakha |
| Switch rang (`src/renderer.js`, `src/thumbnail.js`) | Switch `props.active='false'`/1/object par hara (on) dikhta tha | Sirf asal `true` hara, baaki laal (default off) |
| Checkpoint/lost type + enemy `onGround` (`sanitizeState`) | `checkpointId={}`/`lostReason=true` hash/respawn mein ghuste the, enemy `onGround='false'` string rehta tha | String-na-ho to `null`; `onGround` sirf asal `true` sach |

## Baaki jaanch: sahi nikli, test mein pin hai

| Kinara | Haal |
|---|---|
| Door open/closed | Door props `open/opened=true, closed=false` darwaza nahi kholte, player rukta hai; `openedDoors`/`activeSwitches` mein kharab contents (true/1/`'false'`/object/array) asal door/switch nahi kholte |
| Switch on/off | Switch props `on/active='true'` platform shuru nahi karta; asal switch dabane par hi toggle (gameplay test pin) |
| Checkpoint reached | Props `reached=true` respawn nahi badalta, `checkpointId` null rehta hai |
| Invulnerable | `player.invuln='false'/true/object/array/null/'10'` par hazard hurt karta hai (amar nahi); `invulnerable` flag (player/settings/enemy props) ignore, enemy props `alive=false` dushman nahi maarta |
| Gravity flip | Settings `gravityFlip/flipGravity/gravity=-1800` ka koi asar nahi — `PHYSICS` frozen, hash control ke barabar; `lost=true` state freeze nahi karta |
| Rule boolean param/context | `count=true`, extra `enabled=false`/`once=true`, `doorId=true` rule invalid (engine band); context `doorId=true` asal door se match nahi, asal id par jeet hai |
| Settings boolean schema | `music='false'/0/object`, `hud.show*='false'/1` schema reject; `music=false`, `showScore=false` valid |
| Normal behaviour | 180 tick mila-jula run (enemy + platform + timer + jump) hash `32c708e1` Wave48/49 pin ke barabar |

## Seema / note

- Schema entity props mein `active` ka type nahi jaanchta, isliye
  kharab import poora game reject karne ke bajaye sim/validator
  band-flag samajhte hain — Wave49 wala pattern aage badhaya.
  Band-flag roop seemit hain (`false/0/'false'/'0'/'off'/'no'`,
  case/space sahit); anjaan string default par jaati hai taaki
  normal khel/hash kabhi na badle.
- Input sirf asal `true` — saare asal caller (keyboard/touch/app/
  exporter) boolean hi bhejte hain, isliye normal vyavhaar/hash
  byte-identical hai.
- Asal phone vyavhaar **UNTESTED** hai; jaanch Node test hai.

## Chhue gaye file

- `src/sim.js` — `isOffFlag` band-flag, input sirf asal `true`,
  platform `active`/HUD band-flag, `endTextFor`/`simHash` strict
  won/dead/alive/active, checkpoint/lost type, enemy `onGround`
- `src/validator.js` — band platform ke wahi roop model nahi
- `src/rules.js` — coerce mein boolean/array ank nahi, haar ke
  baad `winGame` nahi
- `src/renderer.js`, `src/thumbnail.js` — switch rang sirf asal
  `true` par hara
- `test/sim-boolean-wave50.test.mjs` — naya, 8 test
- `docs/SIM-BOOLEAN-WAVE50.md` — ye doc
