// Wave 22 Task 172: big-map phone simulation (throttled estimate).
//
// Wave 21 made validateLevel ~12x faster (Task 166, dense bada warm
// median ~1995ms -> ~168ms) and undo diff-based (Task 167, ~71.7KiB
// snapshot -> ~50-105B per paint entry). This test guards those wins
// at phone scale on the biggest level size ('bada' 48x16) with the
// same dense fixture shape as test/big-map-perf.test.mjs, so numbers
// stay comparable with docs/BIG-MAP-PERF.md:
//   - validateLevel timing: 1 cold call + median of 7 warm calls
//   - 200 paints + 200 undos + 200 redos: time + undo-entry memory
//   - 200 paint/undo/redo triplets (finger-tap pattern)
//   - throttled-simulation estimate: measured VM time x CPU throttle
//     factors (4x mid, 8x pessimistic low-end/thermal)
//
// Budgets are deliberately generous (whole seconds / large multiples
// of the measured medians): this VM is shared and noisy and
// `node --test` runs files in parallel, so a tight budget would
// flake. The point is catching an order-of-magnitude regression
// (validate back to ~2s median, snapshot undo back to whole-game
// copies), not millisecond policing. Honest limit: a mere 2x
// slowdown will NOT fail these budgets.
//
// REAL PHONE: UNTESTED. The throttle factors are an arithmetic
// estimate, not a device measurement: they do not model a phone
// browser's JS engine/GC, canvas render, touch handling, thermal
// throttling, or low-RAM memory pressure. See
// docs/BIG-MAP-PHONE-SIM.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyGame, validateGame } from '../src/schema.js';
import {
  createEditor,
  paintTile,
  undo,
  redo,
  gameHash,
  LEVEL_SIZES,
} from '../src/editor.js';
import { validateLevel } from '../src/validator.js';

const W = 48;
const H = 16;
// CPU throttle factors for the phone simulation estimate. 4x is the
// usual mobile-emulation throttle; 8x is a pessimistic low-end /
// thermally-throttled phone vs one VM core. Estimates only — see the
// header and docs/BIG-MAP-PHONE-SIM.md (real phone UNTESTED).
const THROTTLE_FACTORS = [4, 8];

// Dense-but-traversable bada map: same construction as
// test/big-map-perf.test.mjs bigGame() (background/foreground fully
// painted, platform rows, clear ground spine start->goal, 327
// entities, 20 rules) so validate really explores the whole graph
// and timings compare directly with docs/BIG-MAP-PERF.md.
function bigGame() {
  const g = createEmptyGame({ name: 'बड़ा भरा नक्शा — perf जाँच', width: W, height: H });
  const idx = (x, y) => y * W + x;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      g.layers.background[idx(x, y)] = 3 + ((x + y) % 7);
      g.layers.foreground[idx(x, y)] = 3 + ((x * 3 + y) % 7);
      g.layers.solid[idx(x, y)] = 0;
    }
  }
  for (let x = 0; x < W; x++) g.layers.solid[idx(x, 15)] = 1;
  [12, 9, 6, 3].forEach((y, row) => {
    const off = row % 2 ? 6 : 0;
    for (let seg = 0; seg < 4; seg++) {
      for (let x = off + seg * 12; x < Math.min(W, off + seg * 12 + 8); x++) {
        g.layers.solid[idx(x, y)] = x % 5 === 4 ? 2 : 1;
      }
    }
  });

  const entities = [
    { id: 'start-1', type: 'start', x: 1, y: 14 },
    { id: 'goal-1', type: 'goal', x: 46, y: 14 },
  ];
  const counts = {};
  const add = (type, x, y, props) => {
    counts[type] = (counts[type] || 0) + 1;
    const e = { id: `${type}-${counts[type] + 1}`, type, x, y };
    if (props) e.props = props;
    entities.push(e);
  };
  for (let x = 0; x < W; x++) add('coin', x, 14);
  for (const y of [11, 8, 5, 2, 0]) for (let x = 0; x < W; x += 2) add('coin', x, y);
  for (let x = 5; x < W; x += 2) {
    add('enemy', x, 14, { variant: ['normal', 'flyer', 'guardian'][x % 3] });
  }
  for (let x = 1; x < W; x += 4) add('enemy', x, 11, { variant: 'flyer' });
  for (let x = 0; x < W; x += 3) add('hazard', x, 11);
  for (let x = 2; x < W; x += 4) add('hazard', x, 8);
  for (let x = 0; x < W; x += 4) add('checkpoint', x, 14);
  for (let x = 2; x < W; x += 4) add('checkpoint', x, 5);
  for (let x = 2; x < W; x += 2) {
    add('signboard', x, 14, {
      textHi: `यह बोर्ड नंबर ${x} है — आगे ख़तरा है, संभलकर चलो!`,
      textEn: `Signboard ${x}: danger ahead, walk carefully!`,
    });
  }
  for (let i = 0; i < 12; i++) {
    const x = 1 + i * 4;
    add('key', x, 14);
    add('door', x + 1, 11);
    add('switch', x + 2, 14);
    add('movingPlatform', x, 7, { wTiles: 3, distance: 2, active: true });
  }
  g.entities = entities;
  g.settings = {
    lives: 5,
    timeLimitSec: 300,
    theme: 'mela',
    music: 'mela-dhun',
    musicVolume: 0.6,
    hud: { scoreLabel: 'सिक्के' },
    endText: { win: 'जीत गए!', lose: 'फिर कोशिश करो' },
  };
  g.rules = Array.from({ length: 20 }, (_, i) => ({
    id: `rule-${i + 1}`,
    when: { event: 'coinCollected', count: i + 1 },
    then: { action: 'addLife', n: 1 },
  }));
  return g;
}

function median(sorted) {
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

// Time fn once, assert the generous budget, return {result, ms} so
// callers assert correctness too — fast-but-wrong must still fail.
function measure(t, label, budgetMs, fn) {
  const started = performance.now();
  const result = fn();
  const ms = performance.now() - started;
  t.diagnostic(`${label}: ${ms.toFixed(1)}ms (budget ${budgetMs}ms)`);
  assert.ok(
    ms < budgetMs,
    `${label} took ${ms.toFixed(1)}ms, budget ${budgetMs}ms — ` +
      'order-of-magnitude regression? See docs/BIG-MAP-PHONE-SIM.md'
  );
  return { result, ms };
}

// Report the throttled phone estimate for a measured VM time and
// assert it against a generous ceiling. This is arithmetic on a VM
// number, NOT a phone measurement (real phone UNTESTED).
function throttledEstimate(t, label, vmMs, ceilingMsAt8x) {
  for (const factor of THROTTLE_FACTORS) {
    const estimateMs = vmMs * factor;
    t.diagnostic(
      `${label} phone-sim estimate @${factor}x CPU throttle: ` +
        `${estimateMs.toFixed(2)}ms (VM ${vmMs.toFixed(3)}ms x ${factor}; ` +
        'estimate only, real phone UNTESTED)'
    );
    assert.ok(
      estimateMs < (ceilingMsAt8x * factor) / 8,
      `${label} @${factor}x estimate ${estimateMs.toFixed(1)}ms over ` +
        `${(ceilingMsAt8x * factor) / 8}ms ceiling — see docs/BIG-MAP-PHONE-SIM.md`
    );
  }
}

test('fixture: bada 48x16 dense map, schema-valid (phone-sim base)', () => {
  const bada = LEVEL_SIZES.find((s) => s.id === 'bada');
  assert.deepEqual({ width: bada.width, height: bada.height }, { width: W, height: H });

  const game = bigGame();
  const nonzero = ['background', 'solid', 'foreground'].reduce(
    (sum, layer) => sum + game.layers[layer].filter((v) => v !== 0).length,
    0
  );
  assert.ok(nonzero >= 1700, `nonzero tiles ${nonzero} of ${3 * W * H}`);
  assert.ok(game.entities.length >= 300, `entities ${game.entities.length}`);
  assert.equal(validateGame(game).ok, true);
});

test('validateLevel on dense bada: cold + warm median in budget, really explores', (t) => {
  const game = bigGame();

  // Cold call includes JIT warm-up of the validator paths. Measured
  // ~0.7-0.9s unloaded, 2.7s under parallel-wave load on this VM
  // (2026-12-28), so the budget matches big-map-perf's 10s single
  // call: cold timing here only catches a catastrophic blow-up.
  // The regression guard is the warm min/median below.
  const cold = measure(t, 'validateLevel cold x1', 10000, () => validateLevel(game));
  assert.equal(cold.result.ok, true);
  assert.ok(cold.result.reachableTiles > 400, `reachableTiles ${cold.result.reachableTiles}`);
  assert.notEqual(cold.result.solutionLength, null);

  // Warm runs x7, two guards: MIN < 1000ms is the regression guard
  // (measured min ~30-200ms even under load; the pre-Task-166 code
  // ran ~1995ms median, so reverting the 12x fix fails on min,
  // while load spikes cannot flake it — one unpreempted run is
  // enough). MEDIAN < 2500ms is the typical-case guard (measured
  // median ~100-210ms unloaded, 471ms under parallel-wave load;
  // Wave 21 Task 166: ~168ms) with >5x headroom over the loaded
  // median so parallel `node --test` cannot flake it.
  const runsMs = [];
  let last;
  for (let i = 0; i < 7; i++) {
    const started = performance.now();
    last = validateLevel(game);
    runsMs.push(performance.now() - started);
  }
  const sorted = [...runsMs].sort((a, b) => a - b);
  const medianMs = median(sorted);
  const minMs = sorted[0];
  t.diagnostic(
    `validateLevel warm runs ms: ${runsMs.map((x) => x.toFixed(1)).join(', ')} ` +
      `(min ${minMs.toFixed(1)}ms budget 1000ms, median ${medianMs.toFixed(1)}ms budget 2500ms)`
  );
  assert.ok(
    minMs < 1000,
    `validateLevel warm min ${minMs.toFixed(1)}ms over 1000ms budget — ` +
      'Task 166 speed fix regressed? See docs/BIG-MAP-PHONE-SIM.md'
  );
  assert.ok(
    medianMs < 2500,
    `validateLevel warm median ${medianMs.toFixed(1)}ms over 2500ms budget — ` +
      'Task 166 speed fix regressed? See docs/BIG-MAP-PHONE-SIM.md'
  );
  // Deterministic + still correct at speed (fast-but-wrong fails).
  assert.deepEqual(last, cold.result);

  // Phone-sim estimate from the warm median: at the measured
  // ~100-210ms unloaded (471ms loaded) this estimates ~0.4-1.9s
  // @4x and ~0.8-3.8s @8x for the validate tap. Ceilings are the
  // median budget x factor, so this adds no extra flake beyond
  // the median assertion above.
  throttledEstimate(t, 'validateLevel warm median', medianMs, 2500 * 8);
});

test('200 paint + 200 undo + 200 redo on dense bada: time + memory budgets', (t) => {
  const game = bigGame();
  const gameBytes = Buffer.byteLength(JSON.stringify(game), 'utf8');
  const ed = createEditor(game);
  const hashBefore = gameHash(ed.game);
  const heapBefore = process.memoryUsage().heapUsed;

  // Drag-paint stroke of 200 tiles. Diff undo (Task 167) measured
  // ~0.1-2.5ms for the whole batch on this VM; 1000ms budget is
  // >100x headroom. (Snapshot undo was ~4-8ms PER paint.)
  const painted = measure(t, 'paintTile x200', 1000, () => {
    let changed = 0;
    for (let i = 0; i < 200; i++) {
      const cur = ed.game.layers.solid[i];
      if (paintTile(ed, 'solid', i % W, Math.floor(i / W), (cur % 9) + 1)) changed++;
    }
    return changed;
  });
  assert.equal(painted.result, 200);
  assert.equal(ed.undoStack.length, 200);
  const hashPainted = gameHash(ed.game);
  assert.notEqual(hashPainted, hashBefore);

  // Memory budget (deterministic): own-data bytes of the 200 undo
  // entries, shared live-game reference excluded — same measure as
  // test/undo-diff.test.mjs. Measured 10,090B total (~50.5B/entry).
  // Budget 200x160B; extrapolated to the 1000-entry cap that is
  // <160,000B, vs ~70MiB for whole-game snapshots on this fixture.
  const ownBytes = (entry) =>
    JSON.stringify(entry, (k, v) => (k === 'game' ? undefined : v)).length;
  const totalOwnBytes = ed.undoStack.reduce((sum, e) => sum + ownBytes(e), 0);
  const heapDeltaMiB = (process.memoryUsage().heapUsed - heapBefore) / 1048576;
  t.diagnostic(
    `undo entries x200 own-data: ${totalOwnBytes}B ` +
      `(${(totalOwnBytes / 200).toFixed(1)}B/entry, budget ${200 * 160}B); ` +
      `game JSON ${gameBytes}B, snapshot stack would be ~${200 * gameBytes}B; ` +
      `heap delta ${heapDeltaMiB.toFixed(2)}MiB (diagnostic only, GC-noisy)`
  );
  assert.ok(
    ed.undoStack.every((e) => e.kind === 'tile' && !('layers' in e)),
    'entries are tile diffs, not whole-game snapshots'
  );
  assert.ok(
    totalOwnBytes < 200 * 160,
    `200 paint entries own-data ${totalOwnBytes}B over ${200 * 160}B budget — ` +
      'diff undo regressed to snapshots? See docs/BIG-MAP-PHONE-SIM.md'
  );
  assert.ok(
    totalOwnBytes < 0.02 * 200 * gameBytes,
    `undo own-data ${totalOwnBytes}B is >=2% of snapshot stack ~${200 * gameBytes}B`
  );
  assert.ok(totalOwnBytes * 5 < 160000, '1000-entry cap extrapolation over 160,000B');

  const undone = measure(t, 'undo x200', 1000, () => {
    let n = 0;
    for (let i = 0; i < 200; i++) if (undo(ed)) n++;
    return n;
  });
  assert.equal(undone.result, 200);
  assert.equal(gameHash(ed.game), hashBefore, 'undo x200 restores exact pre-paint state');

  const redone = measure(t, 'redo x200', 1000, () => {
    let n = 0;
    for (let i = 0; i < 200; i++) if (redo(ed)) n++;
    return n;
  });
  assert.equal(redone.result, 200);
  assert.equal(gameHash(ed.game), hashPainted, 'redo x200 restores exact painted state');

  // Phone-sim estimate per painted tile (the per-finger-move cost,
  // logic only — canvas render/touch not included, UNTESTED).
  // Ceiling: 100ms/tile @8x, far above the measured sub-ms estimate
  // and far below anything a creator could feel as paint lag.
  throttledEstimate(t, 'paintTile per tile', painted.ms / 200, 100);
  throttledEstimate(t, 'undo per step', undone.ms / 200, 100);
  throttledEstimate(t, 'redo per step', redone.ms / 200, 100);
});

test('200 paint/undo/redo triplets on dense bada stay in budget', (t) => {
  const ed = createEditor(bigGame());
  // Finger-tap pattern: paint one tile, undo it, redo it, repeat
  // across 200 distinct tiles. Final state must equal painting all
  // 200 tiles straight (each redo reapplies its paint).
  const reference = createEditor(bigGame());
  for (let i = 0; i < 200; i++) {
    const cur = reference.game.layers.solid[i];
    paintTile(reference, 'solid', i % W, Math.floor(i / W), (cur % 9) + 1);
  }

  const triplets = measure(t, 'paint+undo+redo triplet x200 (600 ops)', 2000, () => {
    let ok = 0;
    for (let i = 0; i < 200; i++) {
      const cur = ed.game.layers.solid[i];
      if (paintTile(ed, 'solid', i % W, Math.floor(i / W), (cur % 9) + 1)) ok++;
      if (undo(ed)) ok++;
      if (redo(ed)) ok++;
    }
    return ok;
  });
  assert.equal(triplets.result, 600);
  assert.equal(gameHash(ed.game), gameHash(reference.game));

  throttledEstimate(t, 'paint+undo+redo triplet', triplets.ms / 200, 100);
});
