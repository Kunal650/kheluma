// Wave 1 final integration gate (Tasks 21-30 coordinator checks).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { measureBundle, checkContrast, UI_PALETTE_PAIRS, BUDGETS } from '../tools/perf.js';
import { buildExportHtml, EXPORT_REQUIRED_MODULES } from '../src/exporter.js';
import { encodeShareLink, decodeShareHash } from '../src/share.js';
import { createDemoGame } from '../src/app.js';
import { TEMPLATES, templateCopy } from '../src/templates.js';
import { STRINGS } from '../src/strings.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

test('index wires share/remix/export-html/lang/mute/install/templates/landing', () => {
  const html = read('index.html');
  for (const id of ['share', 'remix', 'export-html', 'share-link', 'lang', 'mute',
    'install', 'template-list', 'tutorial', 'landing-title', 'pilot-title']) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
  assert.match(html, /rel="manifest"/);
  assert.match(html, /theme-color/);
  assert.match(html, /Ledger 222\/100,000 PASS/);
  assert.match(html, /Users 0 · Revenue ₹0 · Cost ₹0/);
});

test('board agrees everywhere: index, strings x3, BOARD.md, ledgers', () => {
  for (const code of ['hi', 'en', 'hinglish']) {
    assert.match(STRINGS[code].board, /Ledger 222\/100,000/);
    assert.match(STRINGS[code].board, /Users 0/);
  }
  assert.match(read('docs/BOARD.md'), /222\/100,000 PASS/);
  assert.match(read('docs/LEDGER.md'), /187 \/ 100,000 PASS/);
  assert.match(read('docs/CREATOR-GUIDE.md'), /Users 0/);
  assert.match(read('docs/PILOT-SCORECARD.md'), /Users 0/);
  assert.match(read('docs/PERF-GATE.md'), /222\/100,000/);
});

test('app.js wires share/export/pwa/templates/sfx/lang (no dead buttons)', () => {
  const app = read('src/app.js');
  for (const needle of ['encodeShareLink', 'decodeShareHash', 'remixCopy',
    'buildExportHtml', 'registerServiceWorker', 'createInstallPrompt',
    'templateCopy', 'createSfx', 'soundForEvent', 'normalizeLang',
    "getElementById('share')", "getElementById('export-html')",
    "getElementById('mute')", "getElementById('lang')"]) {
    assert.ok(app.includes(needle), needle);
  }
  assert.ok(!app.includes('synth SFX land in Task 28'), 'stale stub comment gone');
});

test('perf gate: editor shell and demo export inside budgets (files on disk)', () => {
  const names = ['index.html', 'styles.css', 'manifest.webmanifest', 'icon.svg', 'sw.js',
    ...readdirSync(join(root, 'src')).sort().map((f) => `src/${f}`)];
  const files = names.map((n) => ({ name: n, bytes: statSync(join(root, n)).size, group: 'editor' }));
  const jsModules = {};
  for (const n of [...EXPORT_REQUIRED_MODULES, 'sfx']) jsModules[n] = read(`src/${n}.js`);
  const out = buildExportHtml(createDemoGame(), { css: read('styles.css'), jsModules });
  assert.equal(out.ok, true);
  assert.equal(out.externalRequests, 0);
  assert.ok(out.bytes <= BUDGETS.export, `${out.bytes} <= ${BUDGETS.export}`);
  files.push({ name: 'export demo', bytes: out.bytes, group: 'export' });
  const result = measureBundle(files);
  assert.equal(result.ok, true, JSON.stringify(result.totals.byGroup));
  assert.ok(result.totals.byGroup.editor.bytes <= BUDGETS.editor);
});

test('contrast gate: every UI pair passes AA', () => {
  const c = checkContrast(UI_PALETTE_PAIRS);
  assert.equal(c.ok, true, JSON.stringify(c.failures));
});

test('share link: demo + every template round-trips under cap', () => {
  for (const game of [createDemoGame(), ...TEMPLATES.map((t) => templateCopy(t.id))]) {
    const link = encodeShareLink(game, 'https://example.invalid/kheluma/');
    assert.equal(link.ok, true);
    assert.equal(link.overCap, false, `${game.name} ${link.url.length} chars`);
    const back = decodeShareHash(link.hash);
    assert.equal(back.ok, true);
    assert.equal(back.game.name, game.name);
  }
});
