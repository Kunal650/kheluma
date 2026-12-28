// Wave 5 Task 64: editor shell size regression + frame budget gate.
// Measured 2026-12-28: shell (index + styles + manifest + icons + sw +
// src/*.js) 519.2 KiB raw / 177.9 KiB gzip-sum. Regression caps in
// src/perf.js leave ~15% headroom; the 1.5 MiB product ceiling and the
// 160 KiB export gate (test/export-regression.test.js) are unchanged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  BUDGETS,
  SHELL_REGRESSION_BUDGETS,
  FRAME_BUDGET_MS,
  FRAME_BUDGET_SPLIT_MS,
  measureBundle,
  fpsEstimate,
} from '../src/perf.js';
import { buildExportHtml, EXPORT_REQUIRED_MODULES, EXPORT_MAX_BYTES } from '../src/exporter.js';
import { createDemoGame } from '../src/app.js';
import { TEMPLATES, templateCopy } from '../src/templates.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p));

function shellFiles() {
  return ['index.html', 'styles.css', 'manifest.webmanifest', 'icon.svg',
    'icon-192.png', 'icon-512.png', 'sw.js',
    ...readdirSync(join(root, 'src')).sort()
      .filter((f) => f.endsWith('.js')).map((f) => `src/${f}`)];
}

test('shell regression caps are tighter than the 1.5 MiB ceiling, not useless', () => {
  assert.ok(SHELL_REGRESSION_BUDGETS.raw < BUDGETS.editor * 0.6,
    'raw cap must bite long before the product ceiling');
  assert.ok(SHELL_REGRESSION_BUDGETS.gzip < SHELL_REGRESSION_BUDGETS.raw);
  assert.ok(SHELL_REGRESSION_BUDGETS.raw >= 400 * 1024, 'cap is not absurdly low');
});

test('editor shell on disk fits raw + gzip regression caps', (t) => {
  const names = shellFiles();
  assert.ok(names.length >= 30, `shell files found: ${names.length}`);
  let raw = 0;
  let gzip = 0;
  const rows = names.map((name) => {
    const buf = read(name);
    raw += buf.length;
    gzip += gzipSync(buf, { level: 9 }).length;
    return { name, bytes: buf.length, group: 'editor' };
  });
  t.diagnostic(`shell raw ${(raw / 1024).toFixed(1)} KiB / cap ` +
    `${SHELL_REGRESSION_BUDGETS.raw / 1024} KiB; gzip-sum ` +
    `${(gzip / 1024).toFixed(1)} KiB / cap ${SHELL_REGRESSION_BUDGETS.gzip / 1024} KiB`);
  assert.ok(raw <= SHELL_REGRESSION_BUDGETS.raw,
    `shell raw ${raw} B over regression cap — update docs/PERF-GATE.md consciously`);
  assert.ok(gzip <= SHELL_REGRESSION_BUDGETS.gzip,
    `shell gzip-sum ${gzip} B over regression cap`);
  // Same measurement through the existing gate helper vs product ceiling.
  const result = measureBundle(rows);
  assert.equal(result.ok, true);
  assert.equal(result.totals.byGroup.editor.bytes, raw);
  assert.ok(raw <= BUDGETS.editor);
  // Headroom is real but bounded: cap must not be >25% above measured,
  // otherwise it would never catch drift (re-tighten when it is).
  assert.ok(SHELL_REGRESSION_BUDGETS.raw <= raw * 1.25,
    'raw cap drifted too far above measured size; re-tighten it');
  assert.ok(SHELL_REGRESSION_BUDGETS.gzip <= gzip * 1.25,
    'gzip cap drifted too far above measured size; re-tighten it');
});

test('export size consistent with existing gates (160 KiB + 2 MiB cap)', () => {
  assert.equal(EXPORT_MAX_BYTES, BUDGETS.export, 'exporter cap = perf budget');
  const jsModules = {};
  for (const n of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[n] = read(`src/${n}.js`).toString('utf8');
  }
  const sources = { css: read('styles.css').toString('utf8'), jsModules };
  const games = [['demo', createDemoGame()],
    ...TEMPLATES.map((tpl) => [tpl.id, templateCopy(tpl.id)])];
  for (const [id, game] of games) {
    const out = buildExportHtml(game, sources);
    assert.equal(out.ok, true, id);
    assert.equal(out.externalRequests, 0, id);
    assert.ok(out.bytes <= 160 * 1024,
      `${id} export ${out.bytes} B over the 160 KiB regression gate`);
    assert.ok(out.bytes <= BUDGETS.export, `${id} over 2 MiB product cap`);
    assert.ok(gzipSync(out.html, { level: 9 }).length < out.bytes / 2,
      `${id} export should compress well`);
  }
});

test('frame budget: 60 fps = 16.7 ms, split slices fit inside it', () => {
  assert.ok(Math.abs(FRAME_BUDGET_MS - 1000 / 60) < 1e-9);
  assert.ok(Math.abs(FRAME_BUDGET_MS - 16.7) < 0.05);
  const slices = Object.values(FRAME_BUDGET_SPLIT_MS);
  assert.ok(slices.every((ms) => ms > 0), 'every slice budgeted');
  const total = slices.reduce((a, b) => a + b, 0);
  assert.ok(total <= FRAME_BUDGET_MS, `split ${total} ms > frame ${FRAME_BUDGET_MS} ms`);
  assert.ok(FRAME_BUDGET_SPLIT_MS.render > FRAME_BUDGET_SPLIT_MS.sim,
    'render is the expensive slice; sim measured ~0.01 ms/tick in Node');
  // fpsEstimate agrees: steady 16.7 ms frames = ~60 fps, no jank.
  const steady = fpsEstimate(Array(120).fill(FRAME_BUDGET_MS));
  assert.ok(Math.abs(steady.fps - 60) < 0.1);
  assert.equal(steady.jankFrames, 0);
});

test('PERF-GATE doc carries current caps + honest UNTESTED labels', () => {
  const doc = read('docs/PERF-GATE.md').toString('utf8');
  assert.match(doc, /880 KiB/);
  assert.match(doc, /300 KiB/);
  assert.match(doc, /16\.7 ms/);
  assert.match(doc, /UNTESTED/);
  assert.match(doc, /127\/100,000/);
  assert.doesNotMatch(doc, /288\.9 KiB \(18\.8%\)/, 'stale Task 29 shell number gone');
});
