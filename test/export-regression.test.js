// Wave 3 Task 46 tests: export HTML size/perf regression gate.
//
// The single-file export is what a pilot creator sends on WhatsApp, so
// its size is a product promise, not an accident: demo + all three
// templates must each export to <= 160 KiB with zero external refs,
// byte-identical on re-export, Hindi title intact, fast (<5s total).
// This is a regression gate on top of exporter.test.js (behaviour):
// if a runtime module grows and pushes an export over budget, this
// file fails with a size report naming every game and its headroom.
//
// Measured 2026-12-28 with the full app runtime (required modules +
// sfx + styles.css, exactly what app.js passes): demo 157.0 KiB,
// monsoon-gali 157.5, haveli-escape 158.1, bazaar-coin-run 158.9 —
// inside budget, but headroom was thin (~1-3 KiB).
// Wave 4 Task 51 minified the inlined runtime at export time
// (lexer-based, literals verbatim, ASI-safe): demo 102.8 KiB.
// Runtime then grew to demo 143.2 KiB (Wave 29 flag); Wave 30
// Task 211 shrank it again (editor-only code no longer inlined):
// demo 89.2 KiB, largest template 91.3 KiB, pinned tighter in
// test/export-shrink.test.mjs. The 160 KiB gate here is unchanged
// on purpose as the outer product promise.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createDemoGame } from '../src/app.js';
import { TEMPLATES } from '../src/templates.js';
import {
  buildExportHtml,
  EXPORT_REQUIRED_MODULES,
} from '../src/exporter.js';

/** Per-export size budget: 160 KiB (current ~89-91 after Task 211). */
const EXPORT_BUDGET_BYTES = 160 * 1024;
/** Sanity floor: an export missing its runtime would be far smaller. */
const EXPORT_FLOOR_BYTES = 50 * 1024;
/** All four exports together must stay snappy on a low-end laptop. */
const EXPORT_TIME_BUDGET_MS = 5000;

// Runtime sources exactly as app.js loadRuntimeSources() passes them:
// required player modules + optional sfx + the editor stylesheet.
function runtimeSources() {
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = readFileSync(
      new URL(`../src/${name}.js`, import.meta.url),
      'utf8'
    );
  }
  return {
    css: readFileSync(new URL('../styles.css', import.meta.url), 'utf8'),
    jsModules,
  };
}

// Demo + the three starter templates, deep-copied so export can never
// mutate the catalogue. Template ids/names come from templates.js.
function exportCases() {
  assert.equal(TEMPLATES.length, 6, 'expected exactly 6 starter templates');
  return [
    { id: 'demo', game: createDemoGame() },
    ...TEMPLATES.map((tpl) => ({
      id: tpl.id,
      game: JSON.parse(JSON.stringify(tpl.game)),
    })),
  ];
}

/** 162689 -> '158.9 KiB' (one decimal, KiB = 1024 bytes). */
function formatKiB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KiB`;
}

/**
 * Size-report helper: one line per export with size, budget headroom,
 * and PASS/FAIL, plus a total. Used in assertion messages and test
 * diagnostics so a budget failure shows every game's size at once.
 * rows: [{ id, bytes }] -> multi-line string.
 */
function sizeReport(rows, budgetBytes = EXPORT_BUDGET_BYTES) {
  const lines = rows.map(({ id, bytes }) => {
    const headroom = budgetBytes - bytes;
    const verdict = headroom >= 0 ? 'PASS' : 'FAIL over budget';
    return (
      `${id}: ${bytes} B (${formatKiB(bytes)}) ` +
      `headroom ${headroom} B (${formatKiB(headroom)}) ${verdict}`
    );
  });
  const total = rows.reduce((sum, row) => sum + row.bytes, 0);
  lines.push(
    `total: ${total} B (${formatKiB(total)}) across ${rows.length} exports, ` +
      `budget ${formatKiB(budgetBytes)} each`
  );
  return lines.join('\n');
}

function exportAll() {
  const sources = runtimeSources();
  return exportCases().map(({ id, game }) => ({
    id,
    game,
    out: buildExportHtml(game, sources),
  }));
}

test('size report helper formats bytes, headroom, verdicts, total', () => {
  const report = sizeReport([
    { id: 'demo', bytes: 160724 },
    { id: 'huge', bytes: 200 * 1024 },
  ]);
  assert.ok(report.includes('demo: 160724 B (157.0 KiB)'), report);
  assert.ok(report.includes('headroom 3116 B (3.0 KiB) PASS'), report);
  assert.ok(report.includes('huge: 204800 B (200.0 KiB)'), report);
  assert.ok(report.includes('FAIL over budget'), report);
  assert.ok(report.includes('across 2 exports'), report);
  assert.ok(report.includes('budget 160.0 KiB each'), report);
  assert.equal(formatKiB(1024), '1.0 KiB');
  assert.equal(formatKiB(0), '0.0 KiB');
});

test('demo + 6 templates each export within the 160 KiB budget', (t) => {
  const results = exportAll();
  const rows = results.map(({ id, out }) => ({ id, bytes: out.bytes }));
  const report = sizeReport(rows);
  t.diagnostic(`export sizes:\n${report}`);

  assert.equal(results.length, 7);
  for (const { id, out } of results) {
    assert.equal(out.ok, true, `${id}: ${JSON.stringify(out.errors)}`);
    assert.deepEqual(out.errors, [], id);
    assert.equal(out.overCap, false, id);
    assert.equal(
      out.bytes,
      new TextEncoder().encode(out.html).length,
      `${id}: reported bytes must be the real UTF-8 size`
    );
    assert.ok(
      out.bytes > EXPORT_FLOOR_BYTES,
      `${id}: ${out.bytes} B is suspiciously small — runtime missing?\n${report}`
    );
    assert.ok(
      out.bytes <= EXPORT_BUDGET_BYTES,
      `${id} export over 160 KiB budget\n${report}`
    );
  }
});

test('exports carry zero external refs (no http, fetch, import, src/href)', () => {
  // Anything that could make the exported file reach the network or
  // load a sibling file. The exporter already rejects these in sources;
  // this gate checks the finished HTML end to end.
  const externalPatterns = [
    [/https?:\/\//i, 'http(s) URL'],
    [/\b(?:src|href)\s*=\s*['"]\s*(?:https?:)?\/\//i, 'external src/href'],
    [/<link\b/i, 'external stylesheet link'],
    [/<script[^>]+\bsrc\s*=/i, 'external script'],
    [/<img[^>]+\bsrc\s*=/i, 'external image'],
    [/\bfetch\s*\(/, 'fetch()'],
    [/^\s*import[\s({]/m, 'static import'],
    [/\bimport\s*\(/, 'dynamic import()'],
    [/@import\b/, 'CSS @import'],
    [/url\(\s*['"]?\s*(?:https?:)?\/\//i, 'CSS url(//...)'],
    [/\bXMLHttpRequest\b/, 'XMLHttpRequest'],
    [/\bWebSocket\s*\(/, 'WebSocket'],
  ];
  for (const { id, out } of exportAll()) {
    assert.equal(out.ok, true, id);
    assert.equal(out.externalRequests, 0, id);
    for (const [pattern, what] of externalPatterns) {
      assert.ok(!pattern.test(out.html), `${id}: export contains ${what}`);
    }
    // Stronger than the spec: no src=/href= attributes at all today.
    assert.ok(!/\bsrc\s*=/.test(out.html), `${id}: unexpected src= attribute`);
    assert.ok(!/\bhref\s*=/.test(out.html), `${id}: unexpected href= attribute`);
  }
});

test('double export is byte-identical for demo + templates', () => {
  const sources = runtimeSources();
  for (const { id, game } of exportCases()) {
    const a = buildExportHtml(game, sources);
    const b = buildExportHtml(game, sources);
    assert.equal(a.ok, true, id);
    assert.equal(b.ok, true, id);
    assert.equal(a.bytes, b.bytes, id);
    assert.equal(a.html, b.html, `${id}: re-export must be byte-identical`);
    const digest = (html) => createHash('sha256').update(html).digest('hex');
    assert.equal(digest(a.html), digest(b.html), id);
    assert.equal(a.filename, b.filename, id);
  }
});

test('export contains the Hindi title in <title> and <h1>', () => {
  for (const { id, game, out } of exportAll()) {
    assert.equal(out.ok, true, id);
    assert.ok(
      /\p{Script=Devanagari}/u.test(game.name),
      `${id}: game name should be Hindi, got ${game.name}`
    );
    assert.ok(
      out.html.includes(`<title>${game.name} — `),
      `${id}: <title> must carry the Hindi game name`
    );
    assert.ok(
      new RegExp(`<h1 lang="(hi|en|hi-Latn)">${game.name}</h1>`).test(out.html),
      `${id}: <h1> must carry the Hindi game name`
    );
    assert.ok(
      out.html.includes('Kheluma: make 2D games in your browser'),
      `${id}: brand descriptor present`
    );
  }
});

test('exporting demo + templates is fast (<5s total)', (t) => {
  const sources = runtimeSources();
  const cases = exportCases();
  const started = performance.now();
  const rows = cases.map(({ id, game }) => {
    const out = buildExportHtml(game, sources);
    assert.equal(out.ok, true, id);
    return { id, bytes: out.bytes };
  });
  const elapsedMs = performance.now() - started;
  t.diagnostic(
    `exported ${rows.length} games in ${elapsedMs.toFixed(1)}ms\n${sizeReport(rows)}`
  );
  assert.ok(
    elapsedMs < EXPORT_TIME_BUDGET_MS,
    `4 exports took ${elapsedMs.toFixed(1)}ms, budget ${EXPORT_TIME_BUDGET_MS}ms`
  );
});
