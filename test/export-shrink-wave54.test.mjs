// Wave 54 Task 331: export shrink bina pin/cap badhaye.
//
// Pin 106 KiB waisa hi hai (export-shrink.test.mjs). Wave 54 se
// pehle (concurrent growth ke baad) demo 105,692 B, largest
// template pahadi-rasta 107,779 B tha — pin se sirf 765 B neeche.
// Asal shrink (src/exporter.js):
//   1. Bootstrap FALLBACK/swaps tables mein sirf export-lang ki
//      entry (baaki do bhashaon ki copy player padhta hi nahi).
//   2. Minifier: true/false -> !0/!1 (key/property/method naam
//      bache), exact number shortening (0.50 -> .5, 1000 -> 1e3),
//      trailing comma gira (elision [1,,] exact raha).
//   3. CSS value-context mein #ffffff -> #fff, 0.50 -> .5
//      (selector #aabbcc kabhi nahi kata).
//   4. Har module IIFE ka dohra "use strict" gira (outer script
//      ka strict laagu hai).
// Baad mein: demo 103,060 B, largest 105,147 B (pin se 3,397 B
// neeche), external requests 0, behaviour/hash identical.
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

test('wave54 shrink: demo + templates pin se 2 KiB+ neeche, external 0', () => {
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
      if (lang === 'hi') largest = Math.max(largest, out.bytes);
    }
  }
  // Shrink ka fayda lock karo: agli growth yahan consciously
  // fail kare, pin chupke se na badhe.
  assert.ok(
    largest <= PIN_BYTES - 2048,
    `largest ${largest} B: wave54 headroom (2 KiB+) ghata`
  );
});

test('wave54 shrink: bootstrap mein sirf export-lang ki copy, HUD exact', () => {
  const sources = runtimeSources();
  // deadLives copy sirf FALLBACK mein hai (strings ROWS mein nahi),
  // isliye ye lang-fold ka saaf saboot hai.
  const deadLives = {
    hi: 'जान खत्म',
    en: 'Out of lives',
    hinglish: 'Jaan khatam',
  };
  const hud = { hi: 'सिक्के: 0', en: 'Coins: 0', hinglish: 'Sikke: 0' };
  const restart = {
    hi: '🔁 फिर से शुरू करो',
    en: '🔁 Restart',
    hinglish: '🔁 Phir se shuru karo',
  };
  for (const lang of ['hi', 'en', 'hinglish']) {
    const out = buildExportHtml(createDemoGame(), sources, { lang });
    assert.equal(out.ok, true);
    assert.ok(out.html.includes(deadLives[lang]), `${lang}: apni copy hai`);
    for (const other of ['hi', 'en', 'hinglish']) {
      if (other === lang) continue;
      assert.ok(
        !out.html.includes(deadLives[other]),
        `${lang} export mein ${other} FALLBACK copy reh gayi`
      );
    }
    const { els, frames } = bootExported(out.html);
    frames(30);
    assert.ok(
      els.status.textContent.includes(hud[lang]),
      `${lang} HUD: ${els.status.textContent}`
    );
    assert.equal(els.restart.textContent, restart[lang], `${lang} restart`);
    // Deterministic: same inputs, byte-identical export.
    const again = buildExportHtml(createDemoGame(), sources, { lang });
    assert.equal(again.html, out.html, `${lang} deterministic`);
  }
});

test('wave54 shrink: minifier probe — bool keys, numbers, elision exact', () => {
  const sources = runtimeSources();
  sources.jsModules.probe = [
    'class ProbeBox { true() { return "method-true"; } }',
    'function half() { return 0.50; }',
    'const holder = { true: "key-true", false: "key-false", undefined: "key-undef" };',
    'const undefShort = { undefined };',
    "document.getElementById('card').probe = {",
    '  t: true, f: false,',
    '  keyTrue: holder.true, keyFalse: holder.false,',
    '  method: new ProbeBox().true(),',
    '  half: half(), type: typeof 0.5,',
    '  kilo: 1000, small: 0.0001, whole: 1.0,',
    '  oneText: (1.0).toString(), halfText: (0.5).toString(),',
    '  elision: [1,,].length, trail: [1, 2,].length,',
    '  trailObj: { a: 1, }.a,',
    '  caseTrue: (() => { switch (true) { case true: return "yes"; default: return "no"; } })(),',
    '  tern: true ? "T" : "F",',
    // Wave 57 minify: const->let (region mein assign na ho) +
    // undefined->void 0; shorthand/key/member kinare exact.
    '  undef: undefined, undefEq: undefined === undefined,',
    '  undefType: typeof undefined, holderUndef: holder.undefined,',
    '  shortKeys: Object.keys(undefShort),',
    '};',
    'export const probeDone = true;',
  ].join('\n');
  const out = buildExportHtml(createDemoGame(), sources);
  assert.equal(out.ok, true, JSON.stringify(out.errors));
  const { els } = bootExported(out.html);
  assert.deepEqual(els.card.probe, {
    t: true,
    f: false,
    keyTrue: 'key-true',
    keyFalse: 'key-false',
    method: 'method-true',
    half: 0.5,
    type: 'number',
    kilo: 1000,
    small: 0.0001,
    whole: 1,
    oneText: '1',
    halfText: '0.5',
    elision: 2,
    trail: 2,
    trailObj: 1,
    caseTrue: 'yes',
    tern: 'T',
    undef: undefined,
    undefEq: true,
    undefType: 'undefined',
    holderUndef: 'key-undef',
    shortKeys: ['undefined'],
  });
  assert.deepEqual(els.card.probe.undef, undefined);
  assert.ok(out.html.includes('let holder='), 'const->let shrink laga');
  assert.ok(out.html.includes('void 0'), 'undefined->void 0 shrink laga');
});

test('wave54 shrink: CSS value shrink, selector kabhi nahi kata', () => {
  const sources = runtimeSources();
  sources.css = [
    '.a { color: #ffffff; background: #aabbcc; opacity: 0.50; }',
    '#aabbcc { color: #000000; }',
    '@media (max-width: 420px) { .a { border-color: #FFff00; } }',
  ].join('\n');
  const out = buildExportHtml(createDemoGame(), sources);
  assert.equal(out.ok, true, JSON.stringify(out.errors));
  assert.ok(out.html.includes('.a{color:#fff;background:#abc;opacity:.5}'),
    out.html.split('</style>')[0].slice(-300));
  assert.ok(out.html.includes('#aabbcc{color:#000}'),
    'id selector #aabbcc exact raha');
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

test('wave54 shrink: exported sim hash = source sim hash (behaviour same)', () => {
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
