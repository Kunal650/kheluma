// Wave 29 Task 210: performance re-measure — budget tests for the
// gaps the older gates do not cover. Already covered elsewhere (not
// duplicated here): boot graph bytes/requests/depth
// (test/load-time-budget.test.mjs), shell caps + lazy wiring + demo/
// template export 160 KiB gate (test/perf-wave5.test.js), dense-map
// op timings incl. validateLevel cold/warm, paint/undo/redo, share
// encode/decode time (test/big-map-perf.test.mjs,
// test/big-map-phone-sim.test.mjs).
//
// New here, all measured 2026-12-28 on the dev VM (Node v24.22.1,
// shared/noisy — sizes are deterministic, timings use min-of-3):
//   1. Service-worker precache total size. Boot budget excludes sw.js
//      and the shell cap excludes pilot pages/modules, so the actual
//      first-visit background download (65 entries) had NO budget.
//      Measured 1,131.4 KiB raw / 367.9 KiB gzip-sum.
//   2. Dense bada-map single-file export SIZE. Demo/templates have
//      the 160 KiB gate; the dense map only had the 2 MiB product
//      cap. Measured 170,858 B (166.9 KiB), gzip 44,866 B.
//   3. Dense bada-map share-link LENGTH. Only the 8,000-char warn cap
//      was asserted; the Task 182 compression win (7,165 -> 4,708
//      chars on this fixture) had no regression guard.
//   4. Sim tick cost on the dense map + the door-rect cache that
//      fixed it (Task 210): closedDoors() rescanned all 327 entities
//      on every enemy clamp (~68 scans/tick, ~0.7 ms/tick idle
//      min-of-5). Door rects are now cached per sim state; the
//      cache-identity assert is the deterministic regression guard,
//      timing is a loose secondary check. simHash before/after the
//      fix was byte-identical (idle + right-run, 600 ticks).
//
// Fixture is the same dense bada 48x16 construction as
// test/big-map-perf.test.mjs (327 entities, 20 rules, game JSON
// 28,301 B) so numbers compare with docs/BIG-MAP-PERF.md.
// Real phone: UNTESTED — see docs/PERF-REMEASURE-WAVE29.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createEmptyGame, validateGame } from '../src/schema.js';
import { encodeShareLink, decodeShareHash } from '../src/share.js';
import { buildExportHtml, EXPORT_REQUIRED_MODULES } from '../src/exporter.js';
import { createSim, stepSim } from '../src/sim.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p));

const W = 48;
const H = 16;

// Same dense fixture as test/big-map-perf.test.mjs bigGame().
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

test('fixture: same dense bada map as big-map-perf (comparable numbers)', () => {
  const game = bigGame();
  assert.equal(game.entities.length, 327);
  assert.equal(Buffer.byteLength(JSON.stringify(game), 'utf8'), 28301);
  assert.equal(validateGame(game).ok, true);
});

test('service-worker precache total fits size budget (first-visit download)', (t) => {
  const sw = read('sw.js').toString('utf8');
  const block = /PRECACHE_URLS = \[([\s\S]*?)\]/.exec(sw);
  assert.ok(block, 'PRECACHE_URLS list mili');
  const urls = [...block[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.ok(urls.length >= 40, `precache entries ${urls.length} (parser toota to nahi?)`);
  // './' is index.html again under a second cache key; count each
  // file once (the download that matters is unique bytes).
  const files = [...new Set(
    urls.filter((u) => u !== './').map((u) => u.replace(/^\.\//, '')),
  )];
  let raw = 0;
  let gzip = 0;
  for (const f of files) {
    assert.ok(existsSync(join(root, f)), `precache file missing on disk: ${f}`);
    const buf = read(f);
    raw += buf.length;
    gzip += gzipSync(buf, { level: 9 }).length;
  }
  // Budgets = measured 2026-12-28 (1,131.4 KiB raw / 367.9 KiB gzip,
  // 65 entries) + ~10% headroom, rounded. This is background
  // download after first visit, not boot — but on slow data it is
  // real cost, and growth here was previously invisible to every
  // gate (boot budget excludes sw.js, shell cap excludes pilot
  // pages/modules that precache includes).
  const RAW_BUDGET = 1240 * 1024;
  const GZIP_BUDGET = 405 * 1024;
  const ENTRY_BUDGET = 72;
  t.diagnostic(
    `precache: ${urls.length} entries, ${files.length} unique files, ` +
    `raw ${raw} B (${(raw / 1024).toFixed(1)} KiB / budget ${RAW_BUDGET / 1024} KiB), ` +
    `gzip-sum ${gzip} B (${(gzip / 1024).toFixed(1)} KiB / budget ${GZIP_BUDGET / 1024} KiB)`);
  assert.ok(raw <= RAW_BUDGET,
    `precache raw ${raw} B over budget — naya page/module precache karne se pehle size dekho, budget chupke se mat badhao`);
  assert.ok(gzip <= GZIP_BUDGET, `precache gzip-sum ${gzip} B over budget`);
  assert.ok(urls.length <= ENTRY_BUDGET,
    `precache ${urls.length} entries over budget — har entry ek request hai slow network par`);
  assert.ok(RAW_BUDGET <= raw * 1.2,
    'precache raw budget drifted >20% above measured; re-tighten it');
  assert.ok(GZIP_BUDGET <= gzip * 1.2,
    'precache gzip budget drifted >20% above measured; re-tighten it');
});

test('dense bada export size fits budget (not just the 2 MiB product cap)', (t) => {
  const game = bigGame();
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = read(`src/${name}.js`).toString('utf8');
  }
  const sources = { css: read('styles.css').toString('utf8'), jsModules };
  const out = buildExportHtml(game, sources);
  assert.equal(out.ok, true);
  assert.equal(out.externalRequests, 0);
  const gzip = gzipSync(out.html, { level: 9 }).length;
  // Measured 2026-12-28: 170,858 B raw (166.9 KiB), 44,866 B gzip.
  // Wave 30 Task 211 export runtime shrink (editor-only code no
  // longer inlined): 115,595 B raw (112.9 KiB), 28,874 B gzip.
  // Wave 48 DCE se 130,634 B (budget se 438 B neeche); Wave 49
  // growth se 132,207 B ho gaya tha — budget nahi badhaya,
  // slimRules DCE (export-shrink pin comment) se 126,649 B raw
  // (123.7 KiB), 30,990 B gzip; budget se 4,423 B neeche.
  // Budget re-tightened to ~+13% raw / ~+17% gzip; see
  // docs/EXPORT-RUNTIME-SHRINK-WAVE30.md.
  const RAW_BUDGET = 128 * 1024;
  const GZIP_BUDGET = 33 * 1024;
  t.diagnostic(
    `dense export: ${out.bytes} B (${(out.bytes / 1024).toFixed(1)} KiB / budget ` +
    `${RAW_BUDGET / 1024} KiB), gzip ${gzip} B (${(gzip / 1024).toFixed(1)} KiB / ` +
    `budget ${GZIP_BUDGET / 1024} KiB)`);
  assert.ok(out.bytes <= RAW_BUDGET,
    `dense export ${out.bytes} B over budget — export runtime bada ho raha hai, shrink/lazy dekho`);
  assert.ok(gzip <= GZIP_BUDGET, `dense export gzip ${gzip} B over budget`);
  assert.ok(RAW_BUDGET <= out.bytes * 1.25,
    'dense export budget drifted >25% above measured; re-tighten it');
});

test('dense bada share link length fits budget (Task 182 win guarded)', (t) => {
  const game = bigGame();
  const share = encodeShareLink(game, 'https://example.invalid/kheluma/');
  assert.equal(share.ok, true);
  assert.equal(share.overCap, false);
  // Measured 2026-12-28: url 4,708 chars (hash 4,676). Pre-Task-182
  // encoder produced 7,165 chars on this fixture (docs/BIG-MAP-PERF.md)
  // and would fail this budget — that is the point. Deterministic
  // size, so +10% headroom cannot flake.
  const URL_BUDGET = 5200;
  t.diagnostic(`dense share url ${share.url.length} chars / budget ${URL_BUDGET} (hash ${share.hash.length})`);
  assert.ok(share.url.length <= URL_BUDGET,
    `dense share url ${share.url.length} chars over budget — compression regress hua?`);
  assert.ok(URL_BUDGET <= share.url.length * 1.25,
    'share url budget drifted >25% above measured; re-tighten it');
  const decoded = decodeShareHash(share.hash);
  assert.equal(decoded.ok, true);
  assert.equal(decoded.game.entities.length, game.entities.length);
});

test('sim tick on dense bada: door rects cached, idle 600 ticks in budget', (t) => {
  const game = bigGame();
  const doorCount = game.entities.filter((e) => e.type === 'door').length;
  assert.equal(doorCount, 12);
  const idle = { left: false, right: false, jump: false };

  // Deterministic guard: after the first tick the door-rect cache
  // exists, holds exactly the doors, and is the SAME array on later
  // ticks (no per-clamp rescan of all 327 entities). Reverting the
  // cache fails here even on a fast machine.
  const probe = createSim(game);
  stepSim(probe, idle);
  const cacheAfterTick1 = probe._doorRects;
  assert.ok(Array.isArray(cacheAfterTick1), 'door rect cache bana');
  assert.equal(cacheAfterTick1.length, doorCount);
  for (let i = 0; i < 59; i++) stepSim(probe, idle);
  assert.equal(probe._doorRects, cacheAfterTick1, 'cache reuse hota hai, rescan nahi');
  assert.equal(probe.tick, 60);

  // Loose timing guard (secondary): min of 3 idle 600-tick batches.
  // Measured 2026-12-28 after the cache fix: min-of-5 batches
  // 33-215 ms depending on VM load (0.05-0.36 ms/tick); before the
  // fix 416 ms min-of-5 (~0.7 ms/tick) in the same conditions.
  // 1,500 ms cannot flake under parallel-suite load; it only
  // catches a catastrophic blow-up. The cache assert above is the
  // real regression guard. Frame-budget sim slice is 2 ms
  // (tools/perf.js) — Node dense tick is well inside it now;
  // phone tick cost is UNTESTED.
  let bestMs = Infinity;
  let lastState;
  for (let batch = 0; batch < 3; batch++) {
    const state = createSim(game);
    const started = performance.now();
    for (let i = 0; i < 600; i++) stepSim(state, idle);
    bestMs = Math.min(bestMs, performance.now() - started);
    lastState = state;
  }
  t.diagnostic(
    `sim idle 600 ticks dense bada: min-of-3 ${bestMs.toFixed(1)}ms ` +
    `(${(bestMs / 600).toFixed(3)}ms/tick, budget 1500ms)`);
  assert.equal(lastState.tick, 600, 'sim asal mein 600 tick chala');
  assert.equal(lastState.dead, false);
  assert.ok(bestMs < 1500,
    `sim idle 600 ticks min-of-3 ${bestMs.toFixed(1)}ms over 1500ms budget — ` +
    'per-tick entity scan wapas aaya? See docs/PERF-REMEASURE-WAVE29.md');
});

test('PERF-REMEASURE-WAVE29 doc carries Task 210 + honest UNTESTED label', () => {
  const doc = read('docs/PERF-REMEASURE-WAVE29.md').toString('utf8');
  assert.match(doc, /Task 210/);
  assert.match(doc, /UNTESTED/);
  assert.match(doc, /precache/i);
});
