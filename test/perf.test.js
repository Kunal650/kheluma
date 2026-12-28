// Task 29 tests: bundle budgets, WCAG contrast, frame-time stats.
// Contrast expectations are the standard published WCAG values
// (black/white = 21:1, #767676 on white ~= 4.54:1, the lightest grey
// that passes AA for normal text).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BUDGETS,
  MB_BYTES,
  measureBundle,
  bundleTableMarkdown,
  formatBytes,
  parseHex,
  relativeLuminance,
  contrastRatio,
  checkContrast,
  UI_PALETTE_PAIRS,
  fpsEstimate,
} from '../tools/perf.js';

const near = (actual, expected, tol = 0.01) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${actual} !~= ${expected}`);

test('budgets: editor 1.5 MB, game/export 2 MB', () => {
  assert.equal(BUDGETS.editor, Math.floor(1.5 * MB_BYTES));
  assert.equal(BUDGETS.game, 2 * MB_BYTES);
  assert.equal(BUDGETS.export, 2 * MB_BYTES);
});

test('measureBundle: array input, rows sorted, totals and headroom', () => {
  const r = measureBundle([
    { name: 'src/app.js', bytes: 30 * 1024, group: 'editor' },
    { name: 'index.html', bytes: 2 * 1024, group: 'editor' },
    { name: 'game.html', bytes: 100 * 1024, group: 'export' },
  ]);
  assert.equal(r.ok, true);
  assert.deepEqual(r.rows.map((x) => x.name), ['game.html', 'src/app.js', 'index.html']);
  assert.equal(r.totals.bytes, 132 * 1024);
  near(r.rows[0].share, 100 / 132, 1e-9);
  assert.equal(r.totals.byGroup.editor.bytes, 32 * 1024);
  assert.equal(r.totals.byGroup.editor.headroom, BUDGETS.editor - 32 * 1024);
  near(r.totals.byGroup.editor.percent, (32 * 1024 / BUDGETS.editor) * 100, 1e-9);
  assert.equal(r.totals.byGroup.game.bytes, 0);
  assert.equal(r.totals.byGroup.game.ok, true, 'unmeasured group does not fail');
});

test('measureBundle: object-map input defaults to editor group', () => {
  const r = measureBundle({ 'a.js': 1024, 'b.html': { bytes: 2048, group: 'game' } });
  assert.equal(r.totals.byGroup.editor.bytes, 1024);
  assert.equal(r.totals.byGroup.game.bytes, 2048);
  assert.equal(r.ok, true);
});

test('measureBundle: over-budget group fails, exactly-at-budget passes', () => {
  const over = measureBundle([{ name: 'big.js', bytes: BUDGETS.editor + 1 }]);
  assert.equal(over.ok, false);
  assert.equal(over.totals.byGroup.editor.ok, false);
  assert.equal(over.totals.byGroup.editor.headroom, -1);
  const exact = measureBundle([{ name: 'exact.html', bytes: BUDGETS.export, group: 'export' }]);
  assert.equal(exact.ok, true);
  const custom = measureBundle([{ name: 'x.js', bytes: 2000 }], { editor: 1000 });
  assert.equal(custom.ok, false, 'custom budget honoured');
});

test('measureBundle: invalid input throws instead of silently passing', () => {
  assert.throws(() => measureBundle([{ name: 'x', bytes: -1 }]), TypeError);
  assert.throws(() => measureBundle([{ name: 'x', bytes: NaN }]), TypeError);
  assert.throws(() => measureBundle([{ name: 'x', bytes: 1, group: 'nope' }]), TypeError);
  assert.throws(() => measureBundle(null), TypeError);
  assert.throws(() => measureBundle([{ name: 'x' }]), TypeError);
});

test('bundleTableMarkdown + formatBytes render a readable gate table', () => {
  const md = bundleTableMarkdown(measureBundle([
    { name: 'src/app.js', bytes: 30 * 1024 },
    { name: 'game.html', bytes: 3 * MB_BYTES, group: 'export' },
  ]));
  assert.match(md, /\| src\/app\.js \| editor \| 30\.0 KiB \|/);
  assert.match(md, /- editor: .* — PASS/);
  assert.match(md, /- export: 3\.00 MiB \/ 2\.00 MiB .* — FAIL/);
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(1536), '1.5 KiB');
  assert.equal(formatBytes(2 * MB_BYTES), '2.00 MiB');
  assert.equal(formatBytes(-5), '0 B');
});

test('parseHex: short/long/without-# forms; garbage throws', () => {
  assert.deepEqual(parseHex('#fff'), [255, 255, 255]);
  assert.deepEqual(parseHex('#2b2118'), [0x2b, 0x21, 0x18]);
  assert.deepEqual(parseHex('FF0000'), [255, 0, 0]);
  assert.throws(() => parseHex('#12'), TypeError);
  assert.throws(() => parseHex('red'), TypeError);
  assert.throws(() => parseHex(123), TypeError);
});

test('contrastRatio: known WCAG values', () => {
  near(contrastRatio('#000000', '#ffffff'), 21, 1e-9);
  near(contrastRatio('#ffffff', '#000000'), 21, 1e-9, );
  near(contrastRatio('#ffffff', '#ffffff'), 1, 1e-9);
  near(contrastRatio('#767676', '#ffffff'), 4.54, 0.01); // AA boundary grey
  near(contrastRatio('#777777', '#ffffff'), 4.48, 0.01); // just under AA
  near(relativeLuminance('#000000'), 0, 1e-12);
  near(relativeLuminance('#ffffff'), 1, 1e-12);
});

test('checkContrast: AA thresholds, large text, failures listed', () => {
  const r = checkContrast([
    { name: 'body', fg: '#000000', bg: '#ffffff' },
    { name: 'grey small', fg: '#777777', bg: '#ffffff' },
    { name: 'grey large', fg: '#777777', bg: '#ffffff', large: true },
  ]);
  assert.equal(r.ok, false);
  assert.deepEqual(r.failures.map((f) => f.name), ['grey small']);
  assert.equal(r.rows[0].aaa, true);
  assert.equal(r.rows[2].required, 3);
  assert.equal(checkContrast([{ fg: '#000', bg: '#fff' }]).ok, true);
  assert.throws(() => checkContrast([{ fg: 'nope', bg: '#fff' }]), TypeError);
});

test('UI palette pairs from styles.css: body/card/touch text pass AA', () => {
  const r = checkContrast(UI_PALETTE_PAIRS);
  const byName = Object.fromEntries(r.rows.map((x) => [x.name, x]));
  for (const name of [
    'body text on page background',
    'button text on button background',
    'button text on selected button',
    'touch button text',
    'card text on card background',
  ]) {
    assert.equal(byName[name].ok, true, `${name}: ${byName[name].ratio.toFixed(2)}:1`);
  }
  // Report the primary-button ratio honestly whatever it is; the gate
  // result must agree with the computed ratio vs its threshold.
  const primary = byName['primary button text (bold)'];
  assert.equal(primary.ok, primary.ratio >= primary.required);
  assert.equal(r.ok, r.failures.length === 0);
});

test('fpsEstimate: steady 60fps, mixed frames, jank counting', () => {
  const steady = fpsEstimate(Array(60).fill(1000 / 60));
  assert.equal(steady.frames, 60);
  near(steady.fps, 60, 1e-6);
  near(steady.medianFps, 60, 1e-6);
  assert.equal(steady.jankFrames, 0);

  // 9 frames at 10ms + 1 frame at 100ms: mean 19ms, median 10ms,
  // p95 (nearest-rank, 10th of 10) = 100ms, one jank frame.
  const mixed = fpsEstimate([...Array(9).fill(10), 100]);
  assert.equal(mixed.frames, 10);
  near(mixed.meanMs, 19, 1e-9);
  near(mixed.fps, 1000 / 19, 1e-9);
  near(mixed.medianMs, 10, 1e-9);
  near(mixed.p95Ms, 100, 1e-9);
  near(mixed.p95Fps, 10, 1e-9);
  assert.equal(mixed.minMs, 10);
  assert.equal(mixed.maxMs, 100);
  assert.equal(mixed.jankFrames, 1);

  const even = fpsEstimate([10, 20]); // median = mean of middle two
  near(even.medianMs, 15, 1e-9);
});

test('fpsEstimate: empty/invalid input yields zeros, never NaN', () => {
  for (const input of [[], null, undefined, [0, -5, NaN, 'x']]) {
    const r = fpsEstimate(input);
    assert.equal(r.frames, 0);
    for (const v of Object.values(r)) assert.ok(Number.isFinite(v));
  }
  const filtered = fpsEstimate([16.7, 0, NaN, 16.7]);
  assert.equal(filtered.frames, 2);
});
