// Wave 23 Task 176: editor load-time budget, measured the way a
// browser actually boots the editor — parse index.html for its boot
// resources (stylesheet / manifest / icons / module script), then walk
// the static import graph from the entry script. Dynamic import() is
// NOT followed: those modules load later, on their button.
//
// Why this exists alongside test/perf-wave5.test.js: that gate counts a
// hardcoded file list (index + styles + manifest + icons + sw + every
// src/*.js minus LAZY_SHELL_MODULES). It cannot see a new <script> or
// <link> added to index.html, and it counts src files the editor never
// loads at boot (scorecard-tally.js, verify.js — other pages) plus
// sw.js / icon-512.png. This test measures the real boot set, so:
//   - a heavy resource wired into index.html fails here even if the
//     hardcoded shell list was never updated,
//   - request count + import-graph depth (the boot waterfall on a slow
//     phone network) are budgeted, not just bytes.
// The lazy-module static-import guard already lives in perf-wave5
// (Task 131/171); it is not duplicated here. The one overlap is
// deliberate and different in kind: no LAZY_SHELL_MODULES entry may be
// reachable from index.html's boot graph, which also catches a lazy
// module wired straight into index.html as a <script> — a hole the
// src-only guard cannot see.
//
// Budgets = measured 2026-12-28 (Task 176) + ~10% headroom, rounded:
//   raw 608,567 B -> 650 KiB, gzip-sum 202,149 B -> 216 KiB,
//   requests 37 -> 40, import depth 7 edges -> 8.
// Real-phone load time is UNTESTED (docs/LOAD-TIME-BUDGET.md); these
// are byte/request budgets, not a device timing claim.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { LAZY_SHELL_MODULES, SHELL_REGRESSION_BUDGETS } from '../tools/perf.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p));

export const LOAD_TIME_BUDGETS = Object.freeze({
  rawBytes: 650 * 1024,
  gzipBytes: 208 * 1024, // Wave 49: measured gzip 179,555 B, 212 drift >20% ho gaya — re-tighten (Wave 48 mein 214 -> 212 tha)
  requests: 40,
  importDepthEdges: 8,
});

const isExternal = (ref) => /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(ref);
const stripQueryHash = (ref) => ref.split(/[?#]/)[0];

// Boot resources referenced by index.html: <link> stylesheet /
// manifest / icon (incl. apple-touch-icon) and every <script src>.
// Canonical/og/meta URLs and <a href> are not boot loads and are
// ignored; inline scripts are already counted inside index.html.
export function parseBootRefs(html) {
  const refs = [];
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const rel = /\brel="([^"]+)"/i.exec(m[0])?.[1] ?? '';
    const href = /\bhref="([^"]+)"/i.exec(m[0])?.[1];
    if (href && /(?:stylesheet|manifest|icon)/i.test(rel)) {
      refs.push({ kind: `link:${rel}`, ref: href });
    }
  }
  for (const m of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/gi)) {
    refs.push({ kind: 'script', ref: m[1] });
  }
  return refs;
}

// Static imports/re-exports/side-effect imports of one module.
// Dynamic import() is excluded by construction (it is not anchored at
// line start as a declaration), and commented-out imports do not match
// either (the line starts with //, not import/export).
export function staticImports(source) {
  const out = [];
  for (const m of source.matchAll(
    /^\s*(?:import|export)\b[^;]*?\bfrom\s*['"](\.[^'"]+)['"]/gm)) {
    out.push(m[1]);
  }
  for (const m of source.matchAll(/^\s*import\s*['"](\.[^'"]+)['"]/gm)) {
    out.push(m[1]);
  }
  return out;
}

// Local files a stylesheet pulls in at boot (@import / url()). Today
// styles.css has none; if one is added it must count against budget.
export function cssRefs(css) {
  const out = [];
  for (const m of css.matchAll(/@import\s+(?:url\(\s*)?['"]?([^'")\s]+)['"]?\s*\)?/gi)) {
    out.push(m[1]);
  }
  for (const m of css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/gi)) {
    if (!m[1].startsWith('data:')) out.push(m[1].trim());
  }
  return [...new Set(out)];
}

// Walk the static import graph from the entry module(s). Returns the
// reachable module set and the longest import chain (edges below the
// entry) — the sequential discovery depth of the boot waterfall.
export function walkImportGraph(entries, readSource) {
  const seen = new Set();
  const queue = [...entries];
  while (queue.length > 0) {
    const file = normalize(queue.shift());
    if (seen.has(file)) continue;
    seen.add(file);
    for (const spec of staticImports(readSource(file))) {
      queue.push(normalize(join(dirname(file), stripQueryHash(spec))));
    }
  }
  const memo = new Map();
  const depth = (file, stack = []) => {
    if (stack.includes(file)) return 0; // cycle: stop, do not loop
    if (memo.has(file)) return memo.get(file);
    let best = 0;
    for (const spec of staticImports(readSource(file))) {
      const child = normalize(join(dirname(file), stripQueryHash(spec)));
      best = Math.max(best, 1 + depth(child, [...stack, file]));
    }
    memo.set(file, best);
    return best;
  };
  const importDepthEdges = Math.max(0, ...entries.map((e) => depth(normalize(e))));
  return { modules: seen, importDepthEdges };
}

// The full initial-load set: index.html itself + its boot refs +
// stylesheet sub-resources + the static import graph of its scripts.
// Excluded on purpose (docs/LOAD-TIME-BUDGET.md): sw.js (registered
// after boot; precache is a separate background cost the shell cap in
// perf-wave5 already counts) and manifest-only icons (icon-512.png is
// fetched for install/og, not to boot the editor).
export function measureInitialLoad() {
  const refs = parseBootRefs(read('index.html').toString('utf8'));
  const external = refs.filter((r) => isExternal(r.ref));
  const local = refs.filter((r) => !isExternal(r.ref))
    .map((r) => ({ ...r, path: normalize(stripQueryHash(r.ref)) }));
  const scripts = local.filter((r) => r.kind === 'script').map((r) => r.path);
  const { modules, importDepthEdges } = walkImportGraph(
    scripts, (f) => read(f).toString('utf8'));
  const cssFiles = local.filter((r) => r.path.endsWith('.css')).map((r) => r.path);
  const cssSubRefs = cssFiles.flatMap((f) =>
    cssRefs(read(f).toString('utf8')).map((ref) => ({ from: f, ref })));
  const cssLocal = cssSubRefs.filter((r) => !isExternal(r.ref))
    .map((r) => normalize(join(dirname(r.from), stripQueryHash(r.ref))));
  const files = [...new Set([
    'index.html', ...local.map((r) => r.path), ...cssLocal, ...modules,
  ])].sort();
  let rawBytes = 0;
  let gzipBytes = 0;
  const rows = files.map((name) => {
    const buf = read(name);
    rawBytes += buf.length;
    gzipBytes += gzipSync(buf, { level: 9 }).length;
    return { name, bytes: buf.length };
  }).sort((a, b) => b.bytes - a.bytes);
  return {
    refs, external, cssExternal: cssSubRefs.filter((r) => isExternal(r.ref)),
    scripts, modules, importDepthEdges, files, rows,
    rawBytes, gzipBytes, requests: files.length,
  };
}

test('parser: boot refs, static imports, css refs (synthetic)', () => {
  const html = [
    '<link rel="canonical" href="https://example.com/">',
    '<link rel="stylesheet" href="styles.css?v=2">',
    '<link rel="manifest" href="manifest.webmanifest">',
    '<link rel="apple-touch-icon" href="icon-192.png">',
    '<a href="sample-pack.html">pack</a>',
    '<script type="application/ld+json">{}</script>',
    '<script type="module" src="src/app.js"></script>',
    '<script src="https://cdn.example.com/lib.js"></script>',
  ].join('\n');
  const refs = parseBootRefs(html);
  assert.deepEqual(refs.map((r) => r.ref), [
    'styles.css?v=2', 'manifest.webmanifest', 'icon-192.png',
    'src/app.js', 'https://cdn.example.com/lib.js',
  ]);
  assert.equal(isExternal(refs.at(-1).ref), true, 'CDN script is external');
  assert.equal(stripQueryHash('styles.css?v=2'), 'styles.css');

  const src = [
    "import { a } from './a.js';",
    'import {',
    '  b,',
    "} from './b.js';",
    "export { c } from './c.js';",
    "import './side-effect.js';",
    "// import { nope } from './commented.js';",
    "const lazy = () => import('./lazy.js');",
    "export const label = 'from ./not-an-import.js';",
  ].join('\n');
  assert.deepEqual(staticImports(src).sort(),
    ['./a.js', './b.js', './c.js', './side-effect.js']);

  assert.deepEqual(
    cssRefs("@import 'theme.css'; .x{background:url(bg.png)} " +
      '.y{background:url(data:image/png;base64,AA)}'),
    ['theme.css', 'bg.png']);
});

test('index.html boot refs are local, present, and wire the editor', () => {
  const m = measureInitialLoad();
  assert.deepEqual(m.external, [],
    'no external boot resource (offline/zero-dependency editor)');
  assert.deepEqual(m.cssExternal, [], 'no external stylesheet sub-resource');
  assert.ok(m.scripts.length >= 1, 'module entry script present');
  assert.ok(m.files.includes('styles.css'), 'stylesheet counted');
  assert.ok(m.files.includes('manifest.webmanifest'), 'manifest counted');
  for (const f of m.files) {
    assert.ok(existsSync(join(root, f)), `${f} referenced at boot but missing on disk`);
  }
});

test('initial load fits byte, request and depth budgets', (t) => {
  const m = measureInitialLoad();
  t.diagnostic(
    `initial load: ${m.requests} requests, raw ${m.rawBytes} B ` +
    `(${(m.rawBytes / 1024).toFixed(1)} KiB / budget ` +
    `${LOAD_TIME_BUDGETS.rawBytes / 1024} KiB), gzip-sum ${m.gzipBytes} B ` +
    `(${(m.gzipBytes / 1024).toFixed(1)} KiB / budget ` +
    `${LOAD_TIME_BUDGETS.gzipBytes / 1024} KiB), import depth ` +
    `${m.importDepthEdges} edges / budget ${LOAD_TIME_BUDGETS.importDepthEdges}; ` +
    `largest: ${m.rows.slice(0, 3).map((r) => `${r.name} ${r.bytes} B`).join(', ')}`);
  assert.ok(m.rawBytes <= LOAD_TIME_BUDGETS.rawBytes,
    `initial load raw ${m.rawBytes} B over budget — lazy-load ya shrink karo, ` +
    'budget chupke se mat badhao');
  assert.ok(m.gzipBytes <= LOAD_TIME_BUDGETS.gzipBytes,
    `initial load gzip-sum ${m.gzipBytes} B over budget`);
  assert.ok(m.requests <= LOAD_TIME_BUDGETS.requests,
    `initial load ${m.requests} requests over budget — naya boot module ` +
    'jodne se pehle lazy option dekho');
  assert.ok(m.importDepthEdges <= LOAD_TIME_BUDGETS.importDepthEdges,
    `import depth ${m.importDepthEdges} edges — boot waterfall aur gehra ` +
    'mat karo (chain flatten karo)');
  // Budgets must stay honest: tighter than the perf-wave5 shell cap,
  // and not drifted far above the measured load (re-tighten then).
  assert.ok(LOAD_TIME_BUDGETS.rawBytes < SHELL_REGRESSION_BUDGETS.raw,
    'boot raw budget must bite before the shell regression cap');
  assert.ok(LOAD_TIME_BUDGETS.rawBytes <= m.rawBytes * 1.2,
    'raw budget drifted >20% above measured load; re-tighten it');
  assert.ok(LOAD_TIME_BUDGETS.gzipBytes <= m.gzipBytes * 1.2,
    'gzip budget drifted >20% above measured load; re-tighten it');
});

test('no lazy module is reachable from the index.html boot graph', () => {
  const m = measureInitialLoad();
  for (const name of LAZY_SHELL_MODULES) {
    assert.ok(!m.modules.has(`src/${name}.js`),
      `${name}.js boot graph mein aa gaya — lazy load khatam, ` +
      'initial load badhega (index.html <script> ya static import check karo)');
    assert.ok(!m.files.includes(`src/${name}.js`),
      `${name}.js index.html se seedha boot par load ho raha hai`);
  }
  assert.ok(m.modules.size >= 20,
    `boot graph modules found: ${m.modules.size} (parser toota to nahi?)`);
});

test('LOAD-TIME-BUDGET doc carries budgets + honest UNTESTED label', () => {
  const doc = read('docs/LOAD-TIME-BUDGET.md').toString('utf8');
  assert.match(doc, /650 KiB/);
  assert.match(doc, /208 KiB/);
  assert.match(doc, /40 requests/);
  assert.match(doc, /UNTESTED/);
  assert.match(doc, /Task 176/);
});
