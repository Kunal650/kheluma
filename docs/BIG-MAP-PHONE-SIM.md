# Kheluma — Big-Map Phone Simulation (Wave 22, Task 172)

Throttled-estimate check that the Wave 21 speed/memory fixes hold at
phone scale on the biggest level size, **bada 48×16**, with a dense
map: `validateLevel` ~12× faster (Task 166) and diff-based undo
(Task 167). Enforced by `test/big-map-phone-sim.test.mjs` on every
test run. Fixture and base numbers: `docs/BIG-MAP-PERF.md`
(Wave 20, Task 164).

**Real phone: UNTESTED.** Every number below is Node on the dev VM,
plus arithmetic. The "phone-sim" numbers are measured VM time × a
CPU throttle factor — an estimate, **not** a device measurement.
Nothing here proves how a low-end phone (₹10k / 2 GB class) feels;
that check is still owed before the pilot, same as in
`docs/PERF-GATE.md` and `docs/PHONE-CHECK-HINDI.md`.

## Method

- Same dense fixture shape as `test/big-map-perf.test.mjs`: 48×16 =
  768 cells/layer, background/foreground fully painted, solid floor
  + 4 platform rows (1,708/2,304 non-zero tiles), **327 entities**,
  20 rules, clear ground spine so `validateLevel` really explores
  (ok=true, reachableTiles 547, solutionLength 45). Game JSON
  28,301 bytes. Schema-valid.
- `validateLevel`: 1 cold call (includes JIT), then 7 warm calls;
  guards are warm **min** and **median**, not mean, so shared-VM
  load spikes neither flake the test nor hide a regression.
- Undo/redo: 200 paints, then 200 undos, then 200 redos, with exact
  `gameHash` equality after undo-all and redo-all; plus 200
  paint/undo/redo triplets (600 ops) ending hash-equal to painting
  all 200 tiles straight. Fast-but-wrong fails.
- Memory: deterministic own-data bytes of undo entries (shared
  live-game reference excluded, same measure as
  `test/undo-diff.test.mjs`). Heap delta is printed as a diagnostic
  only — it is GC-noisy (observed +1.15 MiB to −6.71 MiB for the
  same work), so asserting on it would flake.
- **Throttle factors: 4×** (usual mobile-emulation CPU throttle)
  and **8×** (pessimistic low-end / thermally-throttled phone vs
  one VM core). Estimate = VM time × factor. This models only
  slower JS execution of the same logic.

## Measured (2026-12-28, Node v24.22.1, linux x64, shared/throttled VM)

Ranges over probe batches and test runs. The VM was sometimes
under parallel-wave load, which roughly tripled validate times;
both states are shown so nobody mistakes the quiet numbers for a
guarantee.

| Op | Measured on VM | Budget asserted |
| --- | ---: | ---: |
| `validateLevel` cold ×1 | 0.70–0.90 s quiet, 1.71–2.69 s loaded | < 10 s |
| `validateLevel` warm ×7, median | 100–227 ms quiet, 291–471 ms loaded | < 2,500 ms |
| `validateLevel` warm ×7, min | 30–117 ms quiet, ~196–202 ms loaded | < 1,000 ms |
| `paintTile` ×200 | 0.1–2.5 ms | < 1,000 ms |
| `undo` ×200 | 0.1–8.3 ms | < 1,000 ms |
| `redo` ×200 | 0.1–2.0 ms | < 1,000 ms |
| paint+undo+redo triplet ×200 (600 ops) | 0.6–75.8 ms | < 2,000 ms |
| Undo entries ×200 own-data | **10,090 B** (50.5 B/entry) | < 32,000 B |

Why these budgets: the warm-min guard (< 1,000 ms) is the
regression guard — pre-Task-166 `validateLevel` ran ~1,995 ms
median on this fixture, so reverting the 12× fix fails on min,
while load spikes cannot flake it (one unpreempted run is enough).
The median guard (< 2,500 ms) has >5× headroom over the loaded
median. Paint/undo/redo budgets are >100× the measured batches.
Honest limit: a mere 2× slowdown will **not** fail these budgets;
they catch order-of-magnitude regressions, not small drift.

## Phone-sim estimate (VM time × throttle — NOT measured on a phone)

| Op | VM basis | @4× estimate | @8× estimate |
| --- | ---: | ---: | ---: |
| `validateLevel` warm (tap) | median 100–227 ms quiet | 0.40–0.91 s | 0.80–1.82 s |
| `validateLevel` warm (tap) | median 291–471 ms loaded | 1.16–1.88 s | 2.33–3.77 s |
| `paintTile` per tile | 0.0004–0.013 ms | ≤0.05 ms | ≤0.10 ms |
| `undo` per step | 0.0006–0.041 ms | ≤0.17 ms | ≤0.33 ms |
| `redo` per step | 0.0003–0.010 ms | ≤0.04 ms | ≤0.08 ms |
| paint+undo+redo triplet | 0.003–0.38 ms | ≤1.5 ms | ≤3.0 ms |

Reading, honestly: **if** a low-end phone's JS is 4–8× slower than
one VM core for this code, the validate tap on a dense bada map
still freezes roughly **0.4–1.9 s** (quiet-VM basis) — felt, but
with the Hindi "जाँच हो रही है…" progress indicator (Task 168)
instead of a dead screen. Paint/undo/redo logic per tile stays
far under a 16 ms frame even at 8×, so editor jank, if any, would
come from canvas render/touch handling, which this test does not
measure. The loaded-VM row is shown only to size VM noise; it is
not a phone prediction.

## Undo memory at phone scale

- 200 paint entries: **10,090 B** own-data (50.5 B/entry), all
  `kind:'tile'` diffs, no `layers` snapshots.
- Extrapolated to the 1,000-entry cap at the measured rate:
  ~50,450 B (~49 KiB). Asserted ceiling: < 160,000 B.
- Snapshot undo (pre-Task-167) on this fixture: 200 × 28,301 B =
  5,660,200 B of JSON, ~14 MiB retained heap measured in Wave 20,
  ~70 MiB extrapolated at the cap. Diff entries are ~0.18% of the
  snapshot JSON size for the same 200 paints.
- This removes the known undo-memory risk on a 2 GB phone **for
  paint entries**. Fill/place/resize entry sizes are bounded in
  `test/undo-diff.test.mjs`; total browser tab memory on a real
  phone is still UNTESTED.

## What this simulation does NOT cover (real phone UNTESTED)

- A phone browser's JS engine and GC (Node V8 ≠ Chrome Android /
  Safari), JIT behaviour, and thermal throttling over a session.
- Canvas render/draw cost while painting, touch/pointer handling,
  and frame pacing — logic ops only, no rendering measured.
- Low-RAM memory pressure: tab eviction, reload-on-return, and
  total tab footprint with the editor open on a dense bada map.
- Battery, network, install/PWA behaviour, and any specific
  device. No device was used; users 0, revenue ₹0.

Owed real-device check (before pilot claims): on a low-end
Android phone, open a dense bada map, time the validate tap,
drag-paint ~200 tiles, undo/redo repeatedly, and note freeze,
jank, and tab reloads — see `docs/PHONE-CHECK-HINDI.md`. Until
then, say "phone-sim estimate", never "phone-tested".

## Run it

```sh
node --test test/big-map-phone-sim.test.mjs
```

Diagnostics print every measured batch and both throttle
estimates, each labelled "estimate only, real phone UNTESTED".
