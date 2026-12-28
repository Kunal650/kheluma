# Kheluma — Big-Map Editor Performance (Wave 20, Task 164)

Editor operations measured on the biggest level size, **bada 48×16**
(`LEVEL_SIZES` in `src/editor.js`; chhota 20×12, beech 32×14), with a
dense map. Enforced by `test/big-map-perf.test.mjs` on every test run.

**Real phone: UNTESTED.** Every number below is Node on the dev VM.
Nothing here proves how a low-end phone (₹10k / 2 GB class) feels;
that check is still owed before the pilot, same as in
`docs/PERF-GATE.md`.

## Fixture (what "bhara hua" means here)

Built in the test file, deterministic, schema-valid:

- 48×16 = 768 cells/layer; background and foreground fully painted
  (768/768 each), solid floor + 4 platform rows (172/768).
  Non-zero tiles total **1,708 / 2,304**.
- **327 entities** (~1 per 2.3 tiles; schema cap is 2,000):
  168 coin, 34 enemy, 28 hazard, 24 checkpoint, 23 signboard (with
  Hindi+English text), 12 each key / door / switch / movingPlatform,
  1 start, 1 goal. Plus 20 rules and full settings
  (theme/music/HUD/end text).
- The ground row is a clear start→goal spine, so `validateLevel`
  really explores the graph (reachableTiles 547, solutionLength 45,
  ok=true, 11 warnings) instead of bailing at a blocked spawn.
- Game JSON 28,301 bytes; share URL 7,165 chars (under the 8,000
  warn cap, `overCap:false`); single-file HTML export 168,827 bytes
  (under the 2 MiB cap).

This is denser than a pilot creator's map is likely to be — that is
the point: budgets should hold with headroom, not just on a demo.

## Measured (2026-12-28, Node v24.22.1, linux x64, shared/throttled VM)

Ranges over 3 runs of `node --test test/big-map-perf.test.mjs`
(diagnostics printed by the test). The VM is noisy (shared CPU), so
treat these as order-of-magnitude, not precise benchmarks. Per-op =
batch ÷ batch size.

| Op (batch) | Measured batch | Per op | Budget asserted |
| --- | ---: | ---: | ---: |
| `paintTile` ×50 (drag stroke) | 208–382 ms | ~4–8 ms | < 5 s |
| `fillTiles` whole layer, 768 cells ×10 | 14–100 ms | ~1–10 ms | < 2 s |
| `placeEntity` ×25 | 84–185 ms | ~3–7 ms | < 2 s |
| `undo` ×50 | 115–221 ms | ~2–4 ms | < 5 s |
| `redo` ×50 | 94–268 ms | ~2–5 ms | < 5 s |
| `validateGame` (schema) ×20 | 80–198 ms | ~4–10 ms | < 2 s |
| `validateLevel` ×1 (cold, incl. JIT) | ~2.8 s | ~2.8 s | < 10 s |
| `exportJSON` ×20 | 3–8 ms | < 0.5 ms | < 2 s |
| `exportGameJSON` ×10 | 78–173 ms | ~8–17 ms | < 2 s |
| `encodeShareLink` ×5 | 183–466 ms | ~37–93 ms | < 5 s |
| `decodeShareHash` ×5 | 20–103 ms | ~4–21 ms | < 2 s |
| `buildExportHtml` ×2 | 475–983 ms | ~0.24–0.49 s | < 5 s |

Notes: `buildExportHtml` timing excludes reading/fetching runtime
sources (precached in the browser; read outside the timer in the
test), so it is transform + minify + embed only. Warm
`validateLevel` (repeated calls in one process, probe script):
~1.0–1.3 s/call.

Budgets are deliberately whole seconds and generous: they catch an
order-of-magnitude regression (accidental O(n²), per-tile full-game
stringify, explore blow-up) without flaking on noisy CI. Honest
limit: a mere 2× slowdown will **not** fail these budgets.

## Slow-op flags for the coordinator (no fix in this task)

1. **`validateLevel` > 1 s on a dense bada map** (~1.0–1.3 s warm,
   ~2.8 s cold on this VM; phone UNTESTED, likely slower). In
   `src/app.js` it runs only on the validate button tap, so this is
   a freeze-on-tap, not per-paint jank — but a creator will feel it.
   Single-run ablation (noisy, approximate): removing the 12 moving
   platforms → ~0.48 s; removing doors/keys (one explore phase
   instead of two) → ~0.38 s; floor-only solid layer → ~0.09 s.
   Drivers: platform pose nodes + door-phase re-explore + dense
   standing cells, each expansion simulating trajectories tick by
   tick. A fix (explore caching, fewer pose nodes, inner-loop
   optimisation, or async/worker with progress) is **not** a small
   safe change, so it was not attempted here — coordinator decision.
2. **Snapshot undo cost + memory.** Every paint/erase/fill/
   placeEntity/undo/redo deep-copies the whole game
   (`recordUndo`/`undo`/`redo` in `src/editor.js`), and drag-paint
   calls `paintTile` per tile with no stroke coalescing
   (`src/app.js` pointermove). On this fixture that is ~2–8 ms per
   tile on the VM, and a heap probe (`--expose-gc`, 200 paints)
   showed **+14.1 MiB retained** in the undo stack (~70 KiB per
   snapshot); at the 1,000-snapshot cap that extrapolates to
   ~70 MiB on a map this dense. Whether that janks or pressures a
   2 GB phone is UNTESTED. Stroke coalescing or diff-based undo
   would fix it but changes undo semantics everywhere — again a
   coordinator decision, not a small safe fix.

No other op exceeded 1 s; the next slowest, `buildExportHtml`
(~0.24–0.49 s) and `encodeShareLink` (~37–93 ms), are one-tap
actions with acceptable Node timings.

## Honest limits

- **No real-device measurement (UNTESTED):** paint-stroke feel,
  validate freeze, undo memory, and export time on a low-end phone
  are all unproven. Node VM numbers do not transfer directly.
- Shared/throttled VM + JIT make single numbers noisy; ranges above
  are 3 runs, not a benchmark suite.
- Fixture is one dense shape (platform rows, ground spine). A map
  with e.g. 12 switch-started platforms, chained key/door phases, or
  ~2,000 entities (schema cap) could be slower, especially in
  `validateLevel`; not measured here.
- Canvas render/draw cost during editing is not measured by this
  test (pure logic ops only); see `docs/PERF-GATE.md` frame budget.
