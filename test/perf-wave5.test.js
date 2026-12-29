// Wave 5 Task 64: editor shell size regression + frame budget gate.
// Task 131: initial shell (index + styles + manifest + icons + sw +
// src/*.js minus LAZY_SHELL_MODULES, jo app.js dynamic import() se
// sirf button/details par load karta hai) 760 KiB raw cap ke neeche
// wapas; total (initial + lazy) par 880 KiB cap taaki growth lazy
// mein chhup na sake. 1.5 MiB product ceiling aur 160 KiB export gate
// (test/export-regression.test.js) unchanged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  BUDGETS,
  LAZY_SHELL_MODULES,
  SHELL_REGRESSION_BUDGETS,
  SHELL_TOTAL_RAW_BUDGET,
  FRAME_BUDGET_MS,
  FRAME_BUDGET_SPLIT_MS,
  measureBundle,
  fpsEstimate,
} from '../tools/perf.js';
import { buildExportHtml, EXPORT_REQUIRED_MODULES, EXPORT_MAX_BYTES } from '../src/exporter.js';
import { createDemoGame } from '../src/app.js';
import { TEMPLATES, templateCopy } from '../src/templates.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p));

// Pilot-only page logic (pilot-time-tracker.html / scorecard-tally.html
// inline copies, Task 202 se pilot-backup.html ka module bhi) editor
// shell nahi hai — woh alag pilot pages par chalta hai, editor boot
// par load nahi hota (load-time-budget test bhi yahi maanta hai).
// Baaki har src/*.js shell mein gina jaata hai.
const PILOT_PAGE_MODULES = new Set(['pilot-time-tracker.js', 'scorecard-tally.js', 'pilot-backup.js']);
function allShellFiles() {
  return ['index.html', 'styles.css', 'manifest.webmanifest', 'icon.svg',
    'icon-192.png', 'icon-512.png', 'sw.js',
    ...readdirSync(join(root, 'src')).sort()
      .filter((f) => f.endsWith('.js') && !PILOT_PAGE_MODULES.has(f))
      .map((f) => `src/${f}`)];
}

// Initial shell: page khulte hi jo load/parse hota hai. Lazy modules
// (LAZY_SHELL_MODULES) isme nahi hain — woh dynamic import() se baad
// mein aate hain, lekin total cap mein ginne jaate hain (neeche).
function shellFiles() {
  const lazy = new Set(LAZY_SHELL_MODULES.map((n) => `src/${n}.js`));
  return allShellFiles().filter((f) => !lazy.has(f));
}

test('shell regression caps are tighter than the 1.5 MiB ceiling, not useless', () => {
  assert.ok(SHELL_REGRESSION_BUDGETS.raw < BUDGETS.editor * 0.6,
    'raw cap must bite long before the product ceiling');
  assert.ok(SHELL_REGRESSION_BUDGETS.gzip < SHELL_REGRESSION_BUDGETS.raw);
  assert.ok(SHELL_REGRESSION_BUDGETS.raw >= 400 * 1024, 'cap is not absurdly low');
  // Task 131/171: initial shell cap 700 KiB se upar wapas nahi jaana
  // chahiye bina conscious review ke; total cap usse bada par bounded hai.
  assert.ok(SHELL_REGRESSION_BUDGETS.raw <= 700 * 1024,
    'initial shell raw cap must stay at or below 700 KiB (Task 171 re-tighten)');
  assert.ok(SHELL_TOTAL_RAW_BUDGET > SHELL_REGRESSION_BUDGETS.raw);
  assert.ok(SHELL_TOTAL_RAW_BUDGET <= 920 * 1024,
    'total shell cap must stay at or below 920 KiB (Wave 18 boss decision)');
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
  const totalRaw = allShellFiles()
    .reduce((sum, name) => sum + read(name).length, 0);
  t.diagnostic(`initial shell raw ${(raw / 1024).toFixed(1)} KiB / cap ` +
    `${SHELL_REGRESSION_BUDGETS.raw / 1024} KiB; gzip-sum ` +
    `${(gzip / 1024).toFixed(1)} KiB / cap ${SHELL_REGRESSION_BUDGETS.gzip / 1024} KiB; ` +
    `total incl. lazy ${(totalRaw / 1024).toFixed(1)} KiB / cap ` +
    `${SHELL_TOTAL_RAW_BUDGET / 1024} KiB`);
  assert.ok(raw <= SHELL_REGRESSION_BUDGETS.raw,
    `initial shell raw ${raw} B over regression cap — lazy-load ya shrink karo, cap chupke se mat badhao`);
  assert.ok(gzip <= SHELL_REGRESSION_BUDGETS.gzip,
    `initial shell gzip-sum ${gzip} B over regression cap`);
  assert.ok(totalRaw <= SHELL_TOTAL_RAW_BUDGET,
    `total shell raw ${totalRaw} B over cap — growth lazy modules mein chhup nahi sakti`);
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

test('Task 131: lazy modules dynamic import se aate hain, static nahi, precache mein hain', () => {
  const app = read('src/app.js').toString('utf8');
  const sw = read('sw.js').toString('utf8');
  assert.ok(LAZY_SHELL_MODULES.length >= 4, 'lazy list khaali nahi');
  for (const name of LAZY_SHELL_MODULES) {
    assert.ok(!new RegExp(`^import[^\\n]*from '\\./${name}\\.js'`, 'm').test(app),
      `${name}.js static import mein wapas aa gaya — initial shell phir badhega`);
    // Seedha dynamic import, ya kisi doosre lazy module ke through
    // (Task 153: thumbnail sirf share-card.js se aata hai, jo khud
    // app.js se dynamic import hota hai — initial shell phir bhi saaf).
    const direct = app.includes(`import('./${name}.js')`);
    const viaLazy = LAZY_SHELL_MODULES.some((other) =>
      other !== name && app.includes(`import('./${other}.js')`) &&
      read(`src/${other}.js`).toString('utf8').includes(`from './${name}.js'`));
    assert.ok(direct || viaLazy,
      `${name}.js ka dynamic import() app.js mein (ya lazy module ke through) hona chahiye (feature toota nahi)`);
    assert.ok(sw.includes(`'./src/${name}.js'`),
      `${name}.js service worker precache mein hona chahiye (offline lazy load)`);
    assert.ok(read(`src/${name}.js`).length > 0, `${name}.js disk par hai`);
  }
});

test('Task 146: validator lazy, initial shell headroom kam se kam 40 KiB', async (t) => {
  // Shell 759.6/760 KiB par aa gaya tha; validator (64.3 KiB, sirf
  // validate button par chahiye) dynamic import se lazy hua, cap wahi.
  assert.ok(LAZY_SHELL_MODULES.includes('validator'),
    'validator LAZY_SHELL_MODULES mein hona chahiye');
  const raw = shellFiles().reduce((sum, name) => sum + read(name).length, 0);
  const headroom = SHELL_REGRESSION_BUDGETS.raw - raw;
  t.diagnostic(`initial shell ${(raw / 1024).toFixed(1)} KiB, headroom ` +
    `${(headroom / 1024).toFixed(1)} KiB (target >= 40 KiB)`);
  assert.ok(headroom >= 40 * 1024,
    `initial shell headroom ${headroom} B < 40 KiB — aur lazy-load/shrink karo, cap mat badhao`);
  // Feature toota nahi: module load hota hai aur demo game validate
  // karta hai; load fail par handler ke liye teeno bhasha mein string.
  const { validateLevel } = await import('../src/validator.js');
  const r = validateLevel(createDemoGame());
  assert.equal(typeof r.ok, 'boolean');
  assert.ok(Array.isArray(r.errors) && Array.isArray(r.warnings));
  const { STRINGS } = await import('../src/strings.js');
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.ok(STRINGS[lang].validateFailed?.length > 0,
      `${lang} validateFailed string missing`);
  }
  const app = read('src/app.js').toString('utf8');
  assert.match(app, /validateFailed/, 'handler load-fail par status dikhata hai');
});

test('Task 171/216: templates/tutorial/remix lazy, total headroom >= 50 KiB, koi static leak nahi', (t) => {
  // Total shell (initial + lazy) 940,268/942,080 B par tha — headroom
  // sirf ~1.8 KiB. Sirf lazy-load se total nahi ghatta (lazy modules
  // total cap mein ginne jaate hain), isliye data-table shrink
  // (strings/templates/rules/label rows) ke saath templates,
  // tutorial-levels aur remix bhi dynamic import se lazy hue.
  // Remix validator ko static import karta tha, matlab validator
  // asal mein boot par load ho raha tha — woh leak bhi band.
  // Task 216: Wave 30 exporter shrink (+12.7 KiB lazy) ke baad total
  // headroom 20.2 KiB reh gaya tha; shell comments condense karke
  // (code lines identical, cap wahi 920 KiB) headroom ~61 KiB wapas,
  // isliye pin 20 -> 50 KiB — growth ab pehle yahan fail karegi.
  for (const name of ['templates', 'tutorial-levels', 'remix']) {
    assert.ok(LAZY_SHELL_MODULES.includes(name),
      `${name} LAZY_SHELL_MODULES mein hona chahiye`);
  }
  const totalRaw = allShellFiles()
    .reduce((sum, name) => sum + read(name).length, 0);
  const totalHeadroom = SHELL_TOTAL_RAW_BUDGET - totalRaw;
  const initialRaw = shellFiles().reduce((sum, name) => sum + read(name).length, 0);
  t.diagnostic(`total shell ${(totalRaw / 1024).toFixed(1)} KiB, headroom ` +
    `${(totalHeadroom / 1024).toFixed(1)} KiB (target >= 50 KiB); ` +
    `initial ${(initialRaw / 1024).toFixed(1)} KiB`);
  assert.ok(totalHeadroom >= 50 * 1024,
    `total shell headroom ${totalHeadroom} B < 50 KiB — shrink karo, cap mat badhao`);
  // Koi initial (non-lazy) module kisi lazy module ko static import
  // (ya re-export) na kare, warna lazy list sirf kagaz par reh jayegi.
  const lazy = new Set(LAZY_SHELL_MODULES);
  for (const file of readdirSync(join(root, 'src')).filter((f) => f.endsWith('.js'))) {
    if (lazy.has(file.replace(/\.js$/, ''))) continue;
    // Pilot page modules initial shell mein hain hi nahi (upar
    // PILOT_PAGE_MODULES), isliye unka lazy module import karna
    // (pilot-backup -> feedback, Task 202) shell leak nahi hai:
    // woh sirf pilot-backup.html par load hota hai.
    if (PILOT_PAGE_MODULES.has(file)) continue;
    const src = read(`src/${file}`).toString('utf8');
    for (const m of src.matchAll(/^(?:import|export)[^;]*?from\s+['"]\.\/([\w-]+)\.js['"]/gm)) {
      assert.ok(!lazy.has(m[1]),
        `${file} lazy module ${m[1]}.js ko static import karta hai — initial shell leak`);
    }
  }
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
  assert.match(doc, /700 KiB/);
  assert.match(doc, /240 KiB/);
  assert.match(doc, /920 KiB/, 'total incl. lazy cap bhi doc mein');
  assert.match(doc, /16\.7 ms/);
  assert.match(doc, /UNTESTED/);
  assert.match(doc, /312\/100,000/);
  assert.doesNotMatch(doc, /288\.9 KiB \(18\.8%\)/, 'stale Task 29 shell number gone');
});
