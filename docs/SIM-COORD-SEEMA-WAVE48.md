# Sim Coord Seema Aur — Wave 48 Task 303

> **Wave 49 sweep note:** neeche "Seema / note" mein likha
> shell headroom pin fail (33739 B, "coordinator ko shrink
> karna hoga") integration se pehle ki haalat hai — Wave 48
> integration par coordinator ne comment condense karke
> headroom pin wapas pass kiya, cap nahi badhaya; current
> naap `docs/PERF-GATE.md` ke Wave 48 re-naap mein hai. Ye
> doc us samay ka record hai. Real phone ab bhi UNTESTED hai.

Wave 46–47 (`docs/NAN-SEEMA-WAVE46.md`, `docs/SIM-DT-SEEMA-WAVE47.md`)
ke baad baaki coord/velocity/size field: player/enemy velocity,
gravity/jump, entity w/h, camera, lives/timer/score, rule param
sankhya, theme/music index — import/share ya seedha kharab state se
jo hang, freeze, ya jhootha PASS/jeet de sakta hai. Niyam wahi:
kharab seema/default par gire, normal game ka simHash/behaviour
byte-identical, ank Latin, sankhya invent nahi.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone
UNTESTED.** Saboot Node unit test hai
(`test/sim-coord-seema-wave48.test.mjs`, 8 test; fix se pehle
`vy=-1e308` wale case timeout se hang saabit hue, fix ke baad 8/8
pass; saath mein sim-dt-wave47 + nan-wave46 + sim + sim-hardening +
gameplay + renderer + sfx + rules + door-index 154/154 aur
exporter/export-play-sim/app/wave9/wave10/door-ghost/door-stacked/
entities-cap-playtest/perf-wave5 107/108 — ek fail shell headroom
pin hai, neeche seema mein). Board/ledger/README numbers is task
mein nahi chhue — coordinator integrate karega. Push/commit nahi
kiya.

## Jaanch ka natija: asal bug mile, fix hue

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| Player/enemy velocity (`src/sim.js` `sanitizeState`, `updateEnemies`) | `vy=-1e308` par y itna bada negative ki tile-loop mein `ty++` float par aage hi nahi badhta — **hang** (timeout se saabit, player + enemy dono); `vy=NaN` player hamesha freeze, maut bhi nahi | vx/vy `[-900, 900]` (maxFall) seema, kharab par 0; position `±600*tileSize` bandha, spawn/respawn point bhi |
| Entity w/h (player/enemy/platform state) | `w=1e9` tile-loop arabon chakkar (freeze); `h=NaN` collision toota | Player/enemy w/h 1..256 kharab par default (24/28, guardian 44); platform w `tileSize..256*tileSize`; tile range index `±4096` + span 64 bandha (`boundedRange`, `closedDoorsNear`) — float-increment hang ka raasta hi band |
| Invuln/coyote/buffer | `invuln=NaN/Infinity` par `invuln <= 0` kabhi sach nahi — **hamesha god-mode** | Invuln 0..10s, coyote/buffer 0..1s, kharab par 0 |
| Lives/timer/score state | `lives=NaN/Infinity` hazard par amar; `timeLeft=NaN/Infinity` timer kabhi khatm nahi; `score=NaN` coin ke baad bhi NaN | Lives integer 0..99999 kharab par 3; timeLeft kharab par timer hata (settings wala default), huge 3600 cap; score 0..1e12 kharab par 0 — Infinity score se rule jeet pehle bhi nahi hoti thi, pin hai |
| Enemy/platform baaki field | Enemy speed/range/dir/phase/hp kharab par x/y NaN ya guardian `hp=NaN` amar; platform offset NaN par x hamesha NaN (freeze) | Speed/range/dir/phase/hp/variant/behaviour aur platform offset/speed/distance/axis/origin seema par — kharab platform control ke barabar chalta hai (test pin) |
| Entities ginti (`createSim`) | Seedha 5000+ entity data par har tick O(n) freeze; schema cap 2000 sirf import par tha | `createSim` mein bhi 2000 cap; state enemies/platforms bhi 2000 bandhe |
| Camera/viewport (`src/renderer.js`) | Viewport `w=1e12` backdrop loop freeze; negative viewport camera map se bahar; `tileSize=1e308`/width huge par range/draw toota; entity coord NaN par entitiesDrawn jhootha gina jaata tha | Viewport 0..8192 (draw) / 0..16384 (camera), tileSize 8..256, map dim 0..256, camera finite bandha, NaN entity draw skip |
| Theme/music index | `theme='__proto__'/'constructor'/'toString'` par toota theme (sky/label undefined); `soundForEvent('__proto__')` object deta tha, music/sound lookup prototype par girta tha | `Object.hasOwn` lookup — kharab index gali theme / koi awaaz nahi; `midiToFreq` huge midi par Infinity freq ki jagah 0..127 seema |

## Baaki jaanch: sahi nikli, test mein pin hai

| Kinara | Haal |
|---|---|
| Gravity/jump/moveSpeed kharab game data se | Game data mein hai hi nahi — `PHYSICS` frozen constant; `settings.gravity=NaN, jumpVelocity=Infinity` par hash control ke barabar |
| Entity props w/h/vx/vy import se | Sim ignore karta hai, size constant/variant se — pin hai |
| Baaki entity coord (goal/coin/hazard/key/switch/signboard/checkpoint `1e308`/NaN) | Overlap kabhi sach nahi — jhoothi jeet/score/maut nahi, hang nahi |
| Rule param sankhya (addScore/addLife/scoreAtLeast/timerBelow/coinCollected huge/NaN/negative) | `validateRules` BAD_PARAM, engine band — koi jeet/score/life nahi |
| Theme/music sahi id, musicVolume | Sahi id waisa hi; volume pehle se finite clamp tha |
| Normal behaviour | 180 tick mila-jula run (enemy + platform + timer + jump) hash `32c708e1` fix se pehle naapa, fix ke baad wahi; door-index hash pin (9b0c9844 aadi) bhi pass |

## Seema / note

- Schema/share raasta kharab theme/music/lives/timer/coord pehle
  hi rokta hai; ye fix sim/renderer/sfx-level defense hai taaki
  seedha kharab data/state mile to bhi hang/freeze/god-mode na ho
  — Wave 46–47 wala pattern.
- Seema jaanboojh kar asal khel se badi hain (position 600 tile,
  invuln 10s, lives 99999, score 1e12) taaki normal khel/hash kabhi
  na badle; sirf kharab maan girta hai.
- Shell headroom pin (`test/perf-wave5.test.js`, total >= 50 KiB)
  is task se pehle bhi fail tha (Wave 46 doc mein 41237 B naapa
  gaya); is task ke baad 33739 B naapa gaya — cap nahi badhaya,
  coordinator ko shrink karna hoga.
- Camera/viewport ka asal phone vyavhaar **UNTESTED** hai; jaanch
  Node test + fake ctx hai.

## Chhue gaye file

- `src/sim.js` — `sanitizeState`, bounded tile range, enemy/platform
  field seema, entities cap
- `src/renderer.js` — theme prototype lookup, camera/viewport/
  tileSize seema, NaN entity skip
- `src/sfx.js` — sound/music prototype lookup, midi seema
- `test/sim-coord-seema-wave48.test.mjs` — naya, 8 test
- `docs/SIM-COORD-SEEMA-WAVE48.md` — ye doc
