# Kheluma — Performance Re-measure (Wave 29, Task 210)

Re-measured 2026-12-28 on the dev VM (Node v24.22.1, linux x64,
shared/throttled — timing ranges below are several runs, and other
waves were editing files the same day, so byte sizes drifted a
little between runs; ranges show that). Dense-map fixture is the
same bada 48×16 construction as `docs/BIG-MAP-PERF.md` (327
entities, 20 rules, game JSON 28,301 B, `validateLevel`
reachableTiles 547, solutionLength 45 — identical, so numbers
compare directly).

**Real phone: UNTESTED.** Every number is Node/files on this VM.
No low-end phone load time, FPS, validate freeze, paint feel, or
export time has been measured on a device, and none is claimed.
Users 0, revenue ₹0, cost ₹0.

## Verdict pehle

- **Koi timing regression nahi mila.** validateLevel, paint/undo,
  share encode — sab purani ranges ke andar ya behtar hain.
- **Ek asal slow-op mila aur fix hua:** sim tick dense map par
  ~0.7 ms/tick tha (demo par 0.009 ms/tick naapa gaya tha, dense
  kabhi naapa hi nahi tha). Wajah: `closedDoors()` har enemy clamp
  par saari 327 entities rescan karta tha (~68 scan/tick). Door
  rects ab per-sim cache hote hain; simHash pehle/baad byte-identical.
- **Size growth flag:** single-file export runtime badh raha hai —
  demo export 104.4 KiB (Task 51 shrink ke baad) se ~143 KiB ho gaya
  hai, 160 KiB gate se sirf ~15 KiB headroom bacha hai. Ye bada fix
  hai (runtime shrink), is task mein nahi kiya — neeche flag hai.
- **Teen naye budget tests** jode gaye jahan gate nahi tha:
  precache total size, dense export size, dense share-link length
  (+ sim door-cache guard) — `test/perf-remeasure.test.mjs`.

## Naap table (purane numbers se muqabla)

### Boot graph aur shell (size, deterministic)

| Gate | Budget/cap | Pehle | Ab (2026-12-28) | Verdict |
| --- | ---: | ---: | ---: | --- |
| Boot raw (`load-time-budget`) | ≤ 650 KiB | 608,567 B (Task 176) | 612,480–614,961 B | PASS (+~1%) |
| Boot gzip-sum | ≤ 216 KiB | 202,149 B | 201,402–202,467 B | PASS |
| Boot requests | ≤ 40 | 37 | 38 | PASS (+1 module) |
| Import depth | ≤ 8 edges | 7 | 7 | PASS |
| Initial shell raw (`perf-wave5`) | ≤ 700 KiB | 638.1 KiB (Wave 24) | 635.9–638.3 KiB | PASS |
| Initial shell gzip-sum | ≤ 245 KiB | 218.8 KiB | 217.0–218.1 KiB | PASS |
| Total shell incl. lazy | ≤ 920 KiB | 899.9 KiB | 883.1–885.6 KiB | PASS (behtar) |
| **SW precache total (NAYA budget)** | ≤ 1,240 KiB raw / 405 KiB gzip / 72 entries | budget nahi tha | 65 entries, 64 files, 1,131–1,143 KiB raw, 368–372 KiB gzip-sum | PASS |

Boot ke sabse bade files ab: `src/app.js` ~68.7 KB (Task 176 par
66.4 KB), `src/rules.js` 42.5 KB (44.1 KB se kam), `src/share.js`
32.6 KB. Precache pehle kisi gate mein nahi tha — boot budget
`sw.js` ko bahar rakhta hai aur shell cap pilot pages/modules nahi
ginata, jabki precache woh sab download karta hai. Slow data par
pehli visit ke baad ~1.14 MiB background download asal cost hai,
isliye ab budget hai (measured + ~9–10%).

### validateLevel, dense bada map

| Naap | Pehle | Ab | Budget (maujooda test) |
| --- | ---: | ---: | ---: |
| Cold, fresh process ×3 | 0.70–0.90 s quiet, 1.71–2.69 s loaded (Wave 22) | 0.82 / 0.95 / 1.47 s | < 10 s |
| Warm median (×7) | 100–227 ms quiet, 291–471 ms loaded; Task 166 par 168 ms | 178 / 191 / 278 ms (3 batches) | < 2,500 ms |
| Warm min | 30–117 ms quiet | 34–218 ms | < 1,000 ms |

Wave 21 ki ~12× speed fix (1,995 ms → 168 ms median) ab bhi khadi
hai. Koi regression nahi.

### Editor paint/undo, dense bada map

| Op | Pehle | Ab |
| --- | ---: | ---: |
| `paintTile` ×50 | 208–382 ms (Wave 20, snapshot undo) | 0.9–6.3 ms |
| `paintTile` ×200 | 0.1–2.5 ms (Wave 22, diff undo) | 0.5–1.1 ms |
| `undo` ×200 / `redo` ×200 | 0.1–8.3 / 0.1–2.0 ms | 0.6–1.9 / 0.1–0.2 ms |
| Undo entries ×200 own-data | 10,090 B | 10,090 B (exact wahi) |
| `fillTiles` whole layer ×10 | 14–100 ms | 5.2–16.4 ms |
| `placeEntity` ×25 | 84–185 ms | 4.2–64.7 ms (VM noise) |
| `validateGame` ×20 | 80–198 ms | 9.3–87.8 ms |

Diff-undo win (Task 167) barkarar hai. Canvas render/touch cost
is naap mein nahi hai — woh phone par UNTESTED hai.

### Share encode/decode, dense bada map

| Naap | Pehle | Ab |
| --- | ---: | ---: |
| Share URL length | 7,165 chars (Wave 20, pre-compression) | **4,708 chars** (hash 4,676) |
| `encodeShareLink` ×5 | 183–466 ms | 205–302 ms |
| `decodeShareHash` ×5 | 20–103 ms | 107–176 ms |

Task 182 compression ka fayda barkarar hai (−34% length); ab ispar
5,200-char budget test hai (purana encoder fail hota). Decode batch
purani range se thoda upar aaya, lekin per-decode ~21–35 ms one-tap
action hai aur VM us samay loaded tha — regression ka saboot nahi,
sirf note hai. Decode roundtrip entities exact mile.

### Export size aur time

| Naap | Pehle | Ab |
| --- | ---: | ---: |
| Dense bada export | 168,827 B (Wave 20) | 170,858 B (166.9 KiB, +1.2%), gzip 44,866 B |
| `buildExportHtml` dense ×2 | 475–983 ms | 686–1,190 ms (noise + bada runtime) |
| Demo export | 104.4 KiB, gzip 30.0 KiB (`PERF-GATE.md`, Task 51 ke aas-paas) | 146,626 B (143.2 KiB), gzip 42,184 B |
| Sabse bada template export | 106.4 KiB (Bazaar) | 148,785 B (145.3 KiB, pahadi-rasta) |
| Export external requests | 0 | 0 |

Dense export par ab 185 KiB raw / 50 KiB gzip budget hai (pehle
sirf 2 MiB product cap tha). **Flag:** demo/template export Task 51
shrink ke baad ~40 KiB badh gaya hai kyunki export runtime modules
(sim/rules/renderer/strings/sfx) features ke saath bade hue hain.
160 KiB gate se headroom ~15 KiB hai — kuch aur waves mein gate
bite karega. Fix bada hai (runtime se strings/rules ke hisse
kaatna, ya export-only slim runtime) aur behaviour-risk wala hai,
isliye is task mein nahi kiya; coordinator decision chahiye gate
hit hone se pehle. `docs/PERF-GATE.md` ke 104.4/106.4 KiB numbers
ab stale hain — asal number ye table hai.

### Sim tick, dense bada map (NAYA naap + fix)

Pehle sirf demo game ka sim naapa gaya tha (0.009 ms/tick,
`docs/PERF-GATE.md`). Dense bada map (327 entities, 34 enemies,
12 doors, 12 platforms) par idle sim:

| Naap | Fix se pehle | Fix ke baad |
| --- | ---: | ---: |
| Idle 600 ticks, min-of-5 batches | 416 ms (0.69 ms/tick) | 33–215 ms (0.05–0.36 ms/tick, VM load par nirbhar) |
| simHash (idle + right-run, har 60 tick) | — | pehle se byte-identical |

Ablation (interleaved, min): enemies hataye to tick cost ~khatam
(600 tick ~17 ms), doors hataye to ~30% kam — driver enemies the,
kyunki har enemy ke `clampRectX/Y` mein `closedDoors()` saari
entities scan karke door objects dobara banata tha. Fix
(`src/sim.js`): door rects pehli baar bana kar `state._doorRects`
mein cache; `closedDoors()` sirf 12 cached rects par
`openedDoors` filter karta hai. Sim ke dauraan entities
add/move nahi hote (`createSim` game deep-copy karta hai), isliye
behaviour identical hai — hash se verify kiya. Regression guard:
test cache array ki identity assert karta hai (rescan wapas aaya
to fail), saath mein loose timing budget (min-of-3 idle 600 tick
< 1,500 ms, flaky nahi).

Bacha hua cost: `checkEntities()` ab bhi har tick ~3 baar saari
entities scan karta hai (coins/keys/goal/hazard). Node par tick ab
frame-budget sim slice (2 ms) ke andar hai, lekin phone par
(4–8× throttle estimate) dense map ka tick ~0.2–2.9 ms ho sakta
hai — spatial index wala fix tabhi karna jab asal phone par jank
dikhe; abhi flag hai, fix nahi. Phone tick cost UNTESTED hai.

## Naye tests (`test/perf-remeasure.test.mjs`)

1. Precache total: raw ≤ 1,240 KiB, gzip ≤ 405 KiB, entries ≤ 72,
   saari files disk par, budget drift guard (≤ measured × 1.2).
2. Dense export size: ≤ 185 KiB raw, ≤ 50 KiB gzip, 0 external.
3. Dense share length: URL ≤ 5,200 chars + decode roundtrip.
4. Sim door-cache identity + idle 600-tick loose timing budget.
5. Fixture comparability (327 entities, 28,301 B) aur ye doc guard.

Jo pehle se budgeted tha (boot graph, shell caps, validate/paint/
undo/share timings, demo/template export gate) woh duplicate nahi
kiya gaya. Size budgets deterministic hain isliye ~10% headroom
flaky nahi hoga; ekmatra timing assert min-of-3 par 1,500 ms hai,
measured se kai guna upar.

## Honest limits

- **Real phone UNTESTED:** load time, FPS, sim tick, validate
  freeze, paint feel, precache download time — kuch bhi device par
  naapa nahi gaya. Throttle estimates arithmetic hain, saboot nahi.
- VM shared/noisy hai: ek hi batch 3–10× tak idhar-udhar gaya
  (masalan `validateGame` ×20: 9–88 ms). Timing conclusions sirf
  order-of-magnitude hain; size numbers exact hain.
- Gzip figures per-file sums hain, served response nahi; GitHub
  Pages asal compression unmeasured hai.
- Fixture ek dense shape hai; 2,000-entity (schema cap) map ya
  chained key/door phases naape nahi gaye.
- Canvas render cost editor/play dono mein unmeasured hai.

Run: `node --test test/perf-remeasure.test.mjs` (diagnostics mein
live numbers aate hain).
