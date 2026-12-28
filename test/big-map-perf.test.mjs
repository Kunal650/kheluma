// Wave 20 Task 164: editor performance on the biggest level size
// ('bada' 48x16, src/editor.js LEVEL_SIZES) with a dense map —
// background/foreground fully painted, platform rows, 327 entities,
// 20 rules. Core editor ops (paint / fill / placeEntity / undo /
// redo / validate / export / share encode+decode) are timed in
// batches and asserted against generous whole-second budgets:
// the point is catching an order-of-magnitude regression (e.g. an
// accidental O(n^2) or a per-tile full-game stringify), not
// millisecond-tight CI flake. Measured numbers + honest limits:
// docs/BIG-MAP-PERF.md. Real phone: UNTESTED (Node numbers only).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEmptyGame, validateGame } from '../src/schema.js';
import {
  createEditor,
  paintTile,
  fillTiles,
  placeEntity,
  undo,
  redo,
  exportJSON,
  LEVEL_SIZES,
} from '../src/editor.js';
import { validateLevel } from '../src/validator.js';
import { encodeShareLink, decodeShareHash } from '../src/share.js';
import { exportGameJSON } from '../src/transfer.js';
import { buildExportHtml, EXPORT_REQUIRED_MODULES } from '../src/exporter.js';

const W = 48;
const H = 16;

// Dense-but-traversable bada map. The ground row (y=14) is a clear
// spine (start -> goal) so validateLevel really explores the whole
// graph instead of bailing at a blocked spawn; doors/hazards sit on
// platform rows, keys/switches on the ground. 327 entities is about
// one entity per 2.3 tiles — far denser than a pilot creator's map,
// still far under the schema cap (2000).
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

// Time a batch, report it as a diagnostic, assert the whole-second
// budget. Returns fn's result so callers can assert correctness too —
// a fast-but-wrong op must still fail.
function measure(t, label, budgetMs, fn) {
  const started = performance.now();
  const result = fn();
  const elapsedMs = performance.now() - started;
  t.diagnostic(`${label}: ${elapsedMs.toFixed(1)}ms (budget ${budgetMs}ms)`);
  assert.ok(
    elapsedMs < budgetMs,
    `${label} took ${elapsedMs.toFixed(1)}ms, budget ${budgetMs}ms — ` +
      'order-of-magnitude regression? See docs/BIG-MAP-PERF.md'
  );
  return result;
}

test('fixture: bada 48x16, dense tiles + entities, schema-valid', () => {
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

test('paint x50 + fill whole layer x10 stay in budget', (t) => {
  const game = bigGame();

  // Drag-paint stroke: every paintTile records a full-game undo
  // snapshot (src/editor.js recordUndo), so this is the real cost a
  // creator's finger pays per tile on a dense bada map.
  const painted = measure(t, 'paintTile x50', 5000, () => {
    const ed = createEditor(game);
    let changed = 0;
    for (let i = 0; i < 50; i++) {
      const x = i % W;
      const y = Math.floor(i / W);
      if (paintTile(ed, 'solid', x, y, ed.game.layers.solid[i] === 1 ? 2 : 1)) changed++;
    }
    return changed;
  });
  assert.equal(painted, 50);

  // Worst-case flood fill: uniform layer, region = all 768 cells.
  const filled = measure(t, 'fillTiles whole layer (768 cells) x10', 2000, () => {
    const ed = createEditor(game);
    ed.game.layers.background.fill(3);
    let changed = 0;
    for (let i = 0; i < 10; i++) changed = fillTiles(ed, 'background', 0, 0, i % 2 ? 3 : 4);
    return changed;
  });
  assert.equal(filled, W * H);

  const placed = measure(t, 'placeEntity x25', 2000, () => {
    const ed = createEditor(game);
    let ok = 0;
    for (let i = 0; i < 25; i++) {
      if (placeEntity(ed, 'coin', i % W, Math.floor(i / W))) ok++;
    }
    return ok;
  });
  assert.equal(placed, 25);
});

test('undo x50 + redo x50 stay in budget', (t) => {
  const ed = createEditor(bigGame());
  for (let i = 0; i < 50; i++) {
    paintTile(ed, 'solid', i % W, Math.floor(i / W), ed.game.layers.solid[i] === 1 ? 2 : 1);
  }
  const undone = measure(t, 'undo x50', 5000, () => {
    let n = 0;
    for (let i = 0; i < 50; i++) if (undo(ed)) n++;
    return n;
  });
  assert.equal(undone, 50);
  const redone = measure(t, 'redo x50', 5000, () => {
    let n = 0;
    for (let i = 0; i < 50; i++) if (redo(ed)) n++;
    return n;
  });
  assert.equal(redone, 50);
});

test('validate: schema x20 fast, level x1 in budget and really explores', (t) => {
  const game = bigGame();

  const schemaOk = measure(t, 'validateGame x20', 2000, () => {
    let ok = false;
    for (let i = 0; i < 20; i++) ok = validateGame(game).ok;
    return ok;
  });
  assert.equal(schemaOk, true);

  // validateLevel is the known slow op on a dense bada map
  // (~1s/call warm, ~2s cold with JIT on the dev VM —
  // docs/BIG-MAP-PERF.md flags it for the coordinator). One call,
  // 10s budget: CI noise/parallel load cannot flake it, while a
  // several-x regression still fails.
  const level = measure(t, 'validateLevel x1', 10000, () => validateLevel(game));
  assert.equal(level.ok, true);
  assert.ok(level.reachableTiles > 400, `reachableTiles ${level.reachableTiles}`);
  assert.notEqual(level.solutionLength, null);
});

test('export JSON + share encode/decode stay in budget', (t) => {
  const game = bigGame();

  const jsonLen = measure(t, 'exportJSON x20', 2000, () => {
    let s = '';
    for (let i = 0; i < 20; i++) s = exportJSON(game);
    return s.length;
  });
  assert.ok(jsonLen > 0);

  const exported = measure(t, 'exportGameJSON x10', 2000, () => {
    let r;
    for (let i = 0; i < 10; i++) r = exportGameJSON(game);
    return r;
  });
  assert.equal(exported.ok, true);

  const share = measure(t, 'encodeShareLink x5', 5000, () => {
    let r;
    for (let i = 0; i < 5; i++) r = encodeShareLink(game, 'https://example.invalid/kheluma/');
    return r;
  });
  assert.equal(share.ok, true);
  assert.equal(share.overCap, false, `share url ${share.url.length} chars`);

  const decoded = measure(t, 'decodeShareHash x5', 2000, () => {
    let r;
    for (let i = 0; i < 5; i++) r = decodeShareHash(share.hash);
    return r;
  });
  assert.equal(decoded.ok, true);
  assert.equal(decoded.game.entities.length, game.entities.length);
});

test('single-file HTML export x2 stays in budget', (t) => {
  const game = bigGame();
  // Runtime sources are read outside the timing, mirroring the
  // browser where they are fetched once / precached; the measured
  // cost is transform + minify + embed for the dense game.
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = readFileSync(new URL(`../src/${name}.js`, import.meta.url), 'utf8');
  }
  const sources = {
    css: readFileSync(new URL('../styles.css', import.meta.url), 'utf8'),
    jsModules,
  };
  const out = measure(t, 'buildExportHtml x2', 5000, () => {
    let r;
    for (let i = 0; i < 2; i++) r = buildExportHtml(game, sources);
    return r;
  });
  assert.equal(out.ok, true);
  assert.equal(out.overCap, false, `export ${out.bytes} bytes`);
});
