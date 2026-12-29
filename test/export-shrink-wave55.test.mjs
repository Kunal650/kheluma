// Wave 55 Task 336: export shrink aur — pin 106 KiB waisa hi.
//
// Wave 55 shuru par demo 103,060 B / largest pahadi-rasta
// 105,147 B tha; kaam ke dauraan concurrent growth se demo
// 104,259 B / largest 106,346 B ho gaya. Shrink (src/exporter.js):
//   1. CSS prune: editor-only selector (toolbar/palette/landing/
//      template/cb-safe/playing/skeleton/share-*/select/...) export
//      player DOM mein kabhi match nahi hote — woh rule gire.
//      Anjaan/custom selector (.a, #aabbcc, :not(...)) fail-safe
//      waisa hi rehta hai; .board marker jaan-boojh kar rakha.
//   2. Minifier: ek-param arrow ke paren gire ((x)=>x === x=>x),
//      return-newline ASI wala kinara surakshit.
//   3. Strings ROWS lang-fold: sirf export-lang ki copy
//      (bootstrap FALLBACK fold jaisa, Wave 54).
// Baad mein: demo 91,570 B, largest 93,657 B (pin se 14,887 B
// neeche), style 14,972 -> 2,523 B, external requests 0,
// behaviour/sim hash identical. Real phone UNTESTED.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDemoGame } from '../src/app.js';
import { TEMPLATES } from '../src/templates.js';
import { createSim, stepSim } from '../src/sim.js';
import {
  buildExportHtml,
  EXPORT_REQUIRED_MODULES,
} from '../src/exporter.js';

const PIN_BYTES = 106 * 1024;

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

function styleOf(html) {
  return html.match(/<style>([\s\S]*?)<\/style>/)[1];
}

/** Minimal fake DOM: enough for the exported player to boot. */
function bootExported(html, { probe = false } = {}) {
  let script = html.match(/<script>\n([\s\S]*)\n<\/script>/)[1];
  if (probe) {
    script +=
      '\n;globalThis.__khelumaProbe={modules:__kheluma_modules,game:__KHELUMA_GAME__};';
  }
  const ctx = new Proxy({}, {
    get: (target, prop) => (prop in target ? target[prop] : () => {}),
    set: (target, prop, value) => { target[prop] = value; return true; },
  });
  const makeEl = (id) => ({
    id,
    hidden: false,
    textContent: '',
    innerHTML: '',
    width: 1024,
    height: 448,
    listeners: {},
    dismissBtn: null,
    getContext: () => ctx,
    addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); },
    removeEventListener() {},
    setAttribute(name, value) { this[name] = value; },
    querySelector() {
      if (!this.dismissBtn) this.dismissBtn = makeEl('dismiss');
      return this.dismissBtn;
    },
    querySelectorAll: () => [],
    click() {
      for (const fn of this.listeners.click || []) fn({ preventDefault() {} });
    },
  });
  const els = {};
  for (const id of ['game', 'status', 'card', 'touch', 'restart', 'mute']) {
    els[id] = makeEl(id);
  }
  els.card.hidden = true;
  const winListeners = {};
  const fakeWindow = {
    devicePixelRatio: 1,
    addEventListener(type, fn) { (winListeners[type] ??= []).push(fn); },
    removeEventListener() {},
  };
  const fakeDocument = {
    defaultView: fakeWindow,
    getElementById: (id) => els[id] ?? null,
    createElement: () => makeEl('created'),
    addEventListener() {},
  };
  let rafCallback = null;
  let now = 1000;
  new Function(
    'document', 'window', 'performance', 'requestAnimationFrame',
    'navigator', script
  )(fakeDocument, fakeWindow, { now: () => now }, (cb) => {
    rafCallback = cb;
  }, {});
  const frames = (count) => {
    for (let i = 0; i < count; i++) {
      now += 1000 / 60;
      const cb = rafCallback;
      rafCallback = null;
      cb(now);
    }
  };
  return { els, frames };
}

test('wave55 shrink: demo + templates pin se 12 KiB+ neeche, external 0', () => {
  const sources = runtimeSources();
  const cases = [
    { id: 'demo', game: createDemoGame() },
    ...TEMPLATES.map((tpl) => ({
      id: tpl.id,
      game: JSON.parse(JSON.stringify(tpl.game)),
    })),
  ];
  let largest = 0;
  for (const lang of ['hi', 'en', 'hinglish']) {
    for (const { id, game } of cases) {
      const out = buildExportHtml(game, sources, { lang });
      assert.equal(out.ok, true, `${lang}/${id}: ${JSON.stringify(out.errors)}`);
      assert.equal(out.externalRequests, 0, `${lang}/${id}`);
      assert.ok(!/https?:\/\//.test(out.html), `${lang}/${id}: no URLs`);
      assert.ok(out.bytes <= PIN_BYTES, `${lang}/${id}: ${out.bytes} over pin`);
      assert.ok(out.bytes >= 50 * 1024, `${lang}/${id}: runtime missing?`);
      if (lang === 'hi') largest = Math.max(largest, out.bytes);
    }
  }
  // Shrink ka fayda lock karo: agli growth yahan consciously
  // fail kare, pin chupke se na badhe.
  assert.ok(
    largest <= PIN_BYTES - 12 * 1024,
    `largest ${largest} B: wave55 headroom (12 KiB+) ghata`
  );
});

test('wave55 shrink: CSS prune — player rule rahe, editor rule gire', () => {
  const out = buildExportHtml(createDemoGame(), runtimeSources(), { lang: 'hi' });
  assert.equal(out.ok, true);
  const style = styleOf(out.html);
  for (const live of [
    ':root{color-scheme:light}', 'canvas#game{', '#status{',
    '.touch-controls{', '.touch-btn{', '.signboard-card{',
    '.descriptor{', '.help{', '#card{', '#touch{', '.board{',
    ':focus-visible{', '@media (prefers-reduced-motion:reduce)',
    '@media print{', '#touch{display:none!important}',
    '.export-bar{',
  ]) {
    assert.ok(style.includes(live), `player css ${live} gayab`);
  }
  for (const dead of [
    '.toolbar', '.palette', '.landing', '.template-card', '.rules',
    'cb-safe', 'body.playing', '.skeleton-', 'skeleton-shimmer',
    '#share-qr', '#share-link', '.feedback', '.tutorial',
    'button.on{', 'button.primary{', 'select{', '.text-card',
    '#loading-skeleton', '.skip-link', '.group{',
  ]) {
    assert.ok(!style.includes(dead), `editor css ${dead} export mein reh gaya`);
  }
});

test('wave55 shrink: custom CSS fail-safe — anjaan selector nahi kata', () => {
  const sources = runtimeSources();
  sources.css = [
    '.a { color: red; }',
    '.landing { color: blue; }',
    'select { color: green; }',
    '#aabbcc { color: #000000; }',
    '.x:not(.landing) { color: black; }',
    '@media (max-width: 420px) { .a { display: none; } .toolbar { display: none; } }',
    '@keyframes skeleton-shimmer { from { opacity: 0; } }',
    '@keyframes my-spin { from { opacity: 0; } }',
    '.dup { color: red; }',
    '.dup { color: red; }',
  ].join('\n');
  const out = buildExportHtml(createDemoGame(), sources);
  assert.equal(out.ok, true, JSON.stringify(out.errors));
  const style = styleOf(out.html);
  assert.ok(style.includes('.a{color:red}'), style);
  assert.ok(style.includes('#aabbcc{color:#000}'), 'id selector exact raha');
  assert.ok(style.includes('.x:not(.landing){color:black}'),
    ':not(...) fail-safe rakha');
  assert.ok(!style.includes('.landing{color:blue}'), 'editor class gira');
  assert.ok(!style.includes('select{'), 'player mein select hai hi nahi');
  assert.ok(style.includes('@media (max-width:420px){.a{display:none}}'),
    'media ke andar bhi prune');
  assert.ok(!style.includes('skeleton-shimmer'), 'editor keyframes gira');
  assert.ok(style.includes('@keyframes my-spin'), 'custom keyframes rakha');
  assert.equal(style.split('.dup{').length - 1, 1, 'duplicate rule ek baar');

  // Unbalanced CSS: prune fail-safe, original waisa hi (minify ke saath).
  sources.css = '.a{color:red}} .landing{color:blue}';
  const bad = buildExportHtml(createDemoGame(), sources);
  assert.equal(bad.ok, true, JSON.stringify(bad.errors));
  assert.ok(styleOf(bad.html).includes('.landing{color:blue}'),
    'unbalanced par prune nahi laga');

  // CSS nesting: andar ke rule ko chhuo mat.
  sources.css = '.a{color:red;.landing{color:blue}}';
  const nested = buildExportHtml(createDemoGame(), sources);
  assert.equal(nested.ok, true, JSON.stringify(nested.errors));
  assert.ok(styleOf(nested.html).includes('.landing'),
    'nesting wala rule verbatim raha');
});

test('wave55 shrink: arrow paren gire, behaviour exact (ASI kinara samet)', () => {
  const sources = runtimeSources();
  sources.jsModules.probe = [
    'function make() { return (',
    '  x',
    ') => x + 1; }',
    'const add = (y) => y + 2;',
    'const named = (async) => async + 1;',
    "document.getElementById('card').probe = {",
    '  a: make()(41), b: add(40), c: named(41),',
    '  d: [1, 2].map((n) => n * 3),',
    '  e: ((w) => w * 2)(21),',
    '  f: typeof (async (z) => z),',
    '};',
    'export const probeDone = true;',
  ].join('\n');
  const out = buildExportHtml(createDemoGame(), sources);
  assert.equal(out.ok, true, JSON.stringify(out.errors));
  const { els } = bootExported(out.html);
  assert.deepEqual(els.card.probe, {
    a: 42, b: 42, c: 42, d: [3, 6], e: 42, f: 'function',
  });
  // Asal export mein ek-param arrow paren bache hi nahi.
  const real = buildExportHtml(createDemoGame(), runtimeSources());
  const script = real.html.match(/<script>\n([\s\S]*)\n<\/script>/)[1];
  assert.ok(!/\([A-Za-z_$][\w$]*\)=>/.test(script),
    'single-param arrow paren reh gaya');
});

test('wave55 shrink: ROWS lang-fold, HUD + restart teeno lang exact', () => {
  const sources = runtimeSources();
  const hud = { hi: 'सिक्के: 0', en: 'Coins: 0', hinglish: 'Sikke: 0' };
  const restart = {
    hi: '🔁 फिर से शुरू करो',
    en: '🔁 Restart',
    hinglish: '🔁 Phir se shuru karo',
  };
  const rowsHead = {
    hi: 'const ROWS={score:["सिक्के"]',
    en: 'const ROWS={score:[,"Coins"]',
    hinglish: 'const ROWS={score:[,,"Sikke"]',
  };
  for (const lang of ['hi', 'en', 'hinglish']) {
    const out = buildExportHtml(createDemoGame(), sources, { lang });
    assert.equal(out.ok, true);
    assert.ok(out.html.includes(rowsHead[lang]),
      `${lang}: ROWS mein sirf apni lang`);
    const { els, frames } = bootExported(out.html);
    frames(30);
    assert.ok(
      els.status.textContent.includes(hud[lang]),
      `${lang} HUD: ${els.status.textContent}`
    );
    assert.equal(els.restart.textContent, restart[lang], `${lang} restart`);
    const again = buildExportHtml(createDemoGame(), sources, { lang });
    assert.equal(again.html, out.html, `${lang} deterministic`);
  }
});

function simHash(state) {
  const snap = JSON.stringify({
    x: state.player.x, y: state.player.y,
    vx: state.player.vx, vy: state.player.vy,
    score: state.score, lives: state.lives,
    won: state.won, dead: state.dead,
    collected: [...state.collected].sort(),
    opened: [...state.openedDoors].sort(),
  });
  let h = 2166136261;
  for (let i = 0; i < snap.length; i++) {
    h ^= snap.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

test('wave55 shrink: exported sim hash = source sim hash (behaviour same)', () => {
  const sources = runtimeSources();
  const out = buildExportHtml(createDemoGame(), sources, { lang: 'hi' });
  assert.equal(out.ok, true);
  bootExported(out.html, { probe: true });
  const probe = globalThis.__khelumaProbe;
  assert.ok(probe?.modules?.sim, 'exported sim mila');
  const inputs = [
    ...Array(90).fill({ right: true }),
    ...Array(30).fill({ right: true, jump: true }),
    ...Array(90).fill({ right: true }),
    ...Array(60).fill({ left: true }),
    ...Array(120).fill({}),
  ];
  const run = (create, step) => {
    const state = create(JSON.parse(JSON.stringify(createDemoGame())));
    for (const input of inputs) step(state, input, 1 / 60);
    return simHash(state);
  };
  const exportedHash = run(
    probe.modules.sim.createSim, probe.modules.sim.stepSim);
  const sourceHash = run(createSim, stepSim);
  assert.equal(exportedHash, sourceHash);
  delete globalThis.__khelumaProbe;
});
