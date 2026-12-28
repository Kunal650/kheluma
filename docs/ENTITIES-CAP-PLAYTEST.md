# Kheluma — Entities-Cap Playtest Sim (Task 234)

Bada level (48×16, sabse bada editor size) exactly
`MAX_ENTITIES = 2000` par rakha gaya aur playtest/sim/validate/
share/export naapa gaya. Enforced by
`test/entities-cap-playtest.test.mjs` on every test run.

**Real phone: UNTESTED.** Saare number Node on the dev VM hain
(shared/throttled — ek hi naap runs ke beech 2–5× idhar-udhar
hota hai, isliye ranges diye hain, single number nahi). Low-end
phone (₹10k / 2 GB class) par frame feel, validate freeze aur
canvas paint abhi bhi unproven hain.

## Asal bug mila + fix (sim door scan)

Cap ke worst mix **999 enemy + 999 door** (+ start/goal = 2000)
par sim tick **81–183 ms/tick** tha — render se pehle hi ~12 fps
se neeche, phone par aur bura hota.

Wajah: `src/sim.js` mein `closedDoors()` har clamp call par saare
999 darwaze `filter` karta tha (nayi array samet), aur har enemy
har tick X aur Y dono clamp karta hai — ~2000 full door-list scan
per tick. Wave 29 Task 210 ka rect cache entity rescan rokta tha,
par door-list filter phir bhi per-clamp tha.

Fix: darwaze static hain (sim entities add/move nahi karta), isliye
ab woh tile-cell index (`state._doorIndex`, numeric cell key) mein
hain aur clamp ko sirf apne rect ke paas wale band darwaze milte
hain (`closedDoorsNear`). Ye approximate nahi hai:

- Rect se overlap karne wala darwaza hamesha ek covered cell
  share karta hai (cell range far-edge bina `-EPS` ke hai, taaki
  sub-EPS sliver overlap bhi cell share kare; fractional door
  positions bhi sahi — test mein hash pin hai).
- Extra candidates ko callers ke exact overlap check hata dete
  hain; edge min/max candidate order par nirbhar nahi.
- Dedupe stamp se hai (`door._q`), per-query `Set` nahi — ye
  query cap par ~2000 baar/tick chalti hai.

Vyavhaar identical prove hua: 6 scenario (cap jeet, enemy+door,
platform+door, switch+door, key+door, fractional door) ke
`simHash` fix se pehle aur baad mein bilkul wahi; test unmein se
4 hash pin karta hai.

Naap (300 ticks, right held; ranges throttled VM ke kai runs se):

| Mix (2000 entities) | Fix se pehle | Fix ke baad |
| --- | ---: | ---: |
| 999 enemy + 999 door | 24.3–54.9 s (81–183 ms/tick) | 1.3–5.2 s (4.4–17 ms/tick) |
| 999 platform + 999 door | 1.6–3.0 s (5.2–10 ms/tick) | 0.3–1.0 s (1.0–3.4 ms/tick) |

Baaki bacha tick cost asal physics hai (999 enemy update +
2000-entity check scan), door scan nahi: bina darwaze wala
999 hazard + 999 enemy mix 1.4–3.4 ms/tick tha. 60 fps frame
budget 16.7 ms hai — VM par fix ke baad worst mix uske andar hai,
**phone par UNTESTED**.

## Cap fixture (khelne layak bada level)

48×16, platform rows, zameen ki spine saaf (start→goal), exactly
2000 entities: 1300 coin, 200 enemy, 150 hazard, 98 movingPlatform,
50-50 checkpoint/signboard/key/switch/door, 1 start, 1 goal.
Game JSON **112,456 bytes** (512 KiB cap ka ~21%), schema-valid.

| Naap | Result (ranges, throttled VM) |
| --- | --- |
| `validateGame` | ok; ~4–21 ms/call |
| `validateLevel` | ok, solutionLength 45, reachableTiles 427, 313 warnings, 263 unreachable; ~0.2–2.9 s/call (cold/warm + load) |
| Sim jeet (right held) | won tick 386, score 46, jaan 99/99; ~1.9–4.9 ms/tick |
| Sim idle 600 ticks | zinda, ~0.8 ms/tick |
| Sim haar (spine hazard, 1 jaan) | dead tick 71, wajah `lives`, score 9 |
| `drawGame` 800×450 fake ctx | 1,137 entities drawn (stacked hain), ~9.5–14 ms/frame JS-side; asli canvas paint UNTESTED |
| Share link | **19,317 chars** — 8,000 warn cap se upar, `overCap:true`, `qrFits:false`, warning `long`; link phir bhi banta hai aur decode roundtrip poora 2000 entities laata hai |
| Export JSON | ok, 223,857 bytes (pretty-printed) |
| Export HTML (single file) | ok, ~203 KB (2 MiB cap ka ~10%) |

Warnings zyada hain kyunki upar stacked coins/platforms
unreachable/unmodelled hain — cap par bhi validator gin kar
report karta hai, crash/hang nahi. `validateLevel` ka ~1–3 s
freeze-on-tap pehle se known hai (`docs/BIG-MAP-PERF.md`), cap par
bhi wahi order hai, naya blow-up nahi.

## Cap ke paar / kinare ka vyavhaar

- **2001 entities:** `validateGame` → `TOO_MANY_ENTITIES` (sirf
  yahi error), editor `placeEntity` cap par `null` deta hai aur
  count 2000 hi rehta hai.
- **Entities cap ke andar, JSON cap ke paar:** 1998 signboard
  lambe text ke saath (text editor ke 120 char/lang cap se chhota
  hai) = 571,394 bytes JSON → `TOO_LARGE`; share bhi wahi code
  dekar rukta hai. Matlab cap-valid count hote hue bhi game
  invalid ho sakta hai — chupchaap kuch kata nahi jaata, par
  creator ko wajah sirf validate/share par dikhti hai. Editor
  mein live size warning nahi hai (coordinator ke liye note,
  is task mein fix nahi).
- Baaki worst mixes schema-valid rahe aur share link bana, sab
  `overCap:true` / QR-fit nahi: coin×1998 link 17,022 chars,
  key+door 30,805, switch+door 23,973, hazard+enemy 19,952.
  Cap ke paas ke game ke liye QR share vyavhaar mein band hai;
  link copy ya HTML export hi raasta hai (warning yahi kehti hai).

## Honest limits

- **Real phone UNTESTED:** sim tick, draw/paint, validate freeze,
  share-link khulna — sab Node VM numbers hain.
- VM throttling se ranges bade hain; test budgets whole-second
  generous hain (order-of-magnitude regression guard), 2× slowdown
  nahi pakdenge. Door-index ka deterministic guard (index bana +
  999×4 entries + hash pin) timing se alag hai.
- Fixture stacked entities wala hai (2000 entities 768 cells mein
  ghuse hain) — asal creator map itna ghana shayad na ho; ye
  jaan-boojh kar worst-case hai.
- Editor ops cap par halke naape gaye (probe, test mein nahi):
  `entityAt` ×1000 ~27–36 ms, `removeEntityAt` ×100 ~34–61 ms,
  cap par place mana — koi naya editor blow-up nahi mila.
