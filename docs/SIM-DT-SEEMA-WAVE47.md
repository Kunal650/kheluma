# Sim Dt Seema Aur — Wave 47 Task 297

> **Wave 49 sweep note:** neeche wali dt/coord/tileSize seema ke
> baad baaki field (player/enemy velocity, entity w/h,
> invuln/coyote/buffer, lives/timer/score state, enemy/platform
> field, camera/viewport, theme/music index) Wave 48 Task 303
> mein seema par aaye (`docs/SIM-COORD-SEEMA-WAVE48.md`) —
> kharab velocity/w/h hang aur invuln god-mode wahi band hue.
> Ye doc us samay ka record hai. Real phone ab bhi UNTESTED hai.

Wave 46 (`docs/NAN-SEEMA-WAVE46.md`) ke baad sim dt ki gehri jaanch:
dt=0, negative, bahut chhota/bada, NaN, tab switch ke baad bada dt
jump (spiral of death), accumulator, timer/lives seema, enemy speed
seema, gravity/jump seema kharab game data se. Niyam wahi: kharab
seema default/cap par gire, normal dt par behaviour byte-identical
(simHash pin barkarar), ank Latin, sankhya invent nahi.

**Honest state: pilot gate 0/10, users 0, revenue ₹0, real phone
UNTESTED.** Saboot Node unit test hai
(`test/sim-dt-seema-wave47.test.mjs`, 8 test; fix se pehle kharab
coord wale case timeout se hang saabit hue, fix ke baad 8/8 pass;
saath mein nan-seema-wave46 + sim + sim-hardening + gameplay 74/74
aur door-index/door-ghost/app/exporter/export-play-sim 79/79 pass).
Board/ledger/README numbers is task mein nahi chhue —
coordinator integrate karega. Push/commit nahi kiya.

## Jaanch ka natija: asal bug mile, fix hue

| Kinara | Pehle (galat) | Ab |
|---|---|---|
| Kharab entity coord (`src/sim.js` `createSim`, door rect, checkpoint) | Start/enemy/door coord `1e308` px mein `Infinity` ban kar tile-loop hang karta tha (`tx++` Infinity par kabhi aage nahi badhta) — timeout se saabit, 5 case; coord `NaN` player/enemy ko `NaN` position par freeze karta tha | Tile coord `[-512, 512]` par bandha (`tileCoord`), kharab coord 0; asal map (schema 4..256) ke andar ka coord waisa hi |
| Kharab `tileSize`/`width`/`height` (`createSim`) | `tileSize=1e308` spawn `Infinity` + hang; `tileSize=Infinity/'x'` player `Infinity`/`NaN` freeze; `height=Infinity` fall-death band; `width=Infinity` floor collision toota | `tileSize` kharab par default 32, warna 8..256 clamp; width/height integer 0..256 (`mapDim`), kharab par 0 |
| Tile-loop guard (`overlappedTiles`, `rectTiles`, `closedDoorsNear`, `doorIndex`) | Kharab state (position `Infinity`) seedha aaye to loop hang | Non-finite position par khaali range / koi door nahi — hang nahi, finite raasta waisa hi |
| Timer expiry (`stepOnce`) | Float residual se maut 1 tick der: `timeLimitSec=0.05` par tick 4 (residual `6.9e-18`), `0.1` par 7, `2` par 121, `60` par 3601 | `timeLeft <= EPS` (1e-6s) par expiry — 0.05→3, 0.1→6, 1→60, 2→120, 60→3600 tick exact |
| Accumulator (`src/app.js` + exporter runtime) | Tab-switch bada delta `0.1s` cap par tha (spiral nahi, sahi), par negative delta `acc` ko negative karke khel freeze kar sakta tha (delta `-5` = ~301 frame recovery), `NaN` delta `acc=NaN` hamesha ke liye | Sirf finite positive delta judta hai, `Math.min(0.1, delta)` cap waisa hi — ek frame mein zyada se zyada 6 step |

## Baaki jaanch: sahi nikli, test mein pin hai

| Kinara | Haal |
|---|---|
| dt=0/negative/NaN/Infinity/string/null | Step nahi, tick/elapsed 0 (Wave 46 fix waisa hi) |
| Bahut chhota dt | `dt <= 1e-6` (EPS) remainder samajh kar chhodta hai, tick nahi badhta — pin hai; `1/240`, `1/120` ek partial step, elapsed sahi. Asal raasta hamesha `1/60` hai, isliye khel par asar nahi |
| Bada dt / substep | `1/30`=2, `0.1`=6, `1`=60 fixed step, hash alag-alag call ke barabar; ek call cap 60s (3600 tick), `61`/`3600`/`1e9` wahi natija, hang nahi |
| Timer/lives seema | Lives 0/0.5/negative→1, 2.9→2, string→3, 100→99; timer 0/negative/string→koi timer nahi, 3601→3600 (Wave 46 cap waisa hi) |
| Enemy speed/range | Negative→0, NaN/Infinity→default 60, `1e308`→400 cap, guardian→40 cap, range negative→0; 60 tick baad position finite |
| Gravity/jump kharab data se | Game data mein gravity/jump hai hi nahi — `PHYSICS` frozen constant hai; `settings.gravity=NaN, jumpVelocity=Infinity, physics={...}` daalne par bhi jump velocity aur hash control ke barabar |
| Normal behaviour | 180 tick ka mila-jula run (enemy + platform + timer + jump) hash `a98f8824` fix se pehle aur baad mein wahi; door hash pin test bhi pass |

## Seema / note

- Schema/share raasta kharab coord/`tileSize` pehle hi rokta hai
  (`ENTITY_OUT_OF_BOUNDS`, `BAD_TILE_SIZE`, size 4..256); ye fix
  sim-level defense hai taaki seedha kharab data `createSim` ko mile
  to bhi hang/freeze na ho — Wave 46 wale pattern jaisa.
- Coyote (0.10s) / jump-buffer (0.12s) decrement mein float residual
  se grace 1 tick zyada milta hai — jaanboojh kar chhua nahi, ye
  khiladi ke paksh ki grace hai aur hash pin badal deta.
- Accumulator ka asal phone/tab-switch vyavhaar **UNTESTED** hai;
  jaanch source pin + Node model hai. `performance.now`/rAF
  timestamp aam taur par monotonic hai, negative delta durlabh hai —
  guard sasta hai isliye lagaya.

## Chhue gaye file

- `src/sim.js` — tile coord/size/tileSize seema, tile-loop hang
  guard, timer expiry EPS
- `src/app.js` — accumulator finite-positive delta guard
- `src/exporter.js` — exported runtime accumulator wahi guard
- `test/sim-dt-seema-wave47.test.mjs` — naya, 8 test
- `docs/SIM-DT-SEEMA-WAVE47.md` — ye doc
