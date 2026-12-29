// Wave 30 Task 211 guard: export runtime shrink budget.
//
// The single-file export had grown to demo 146,626 B (143.2 KiB),
// ~15 KiB from the 160 KiB gate in export-regression.test.js,
// because editor-only code (schema validation, rule-editor
// drafts/forms, signboard editing, the full editor string table)
// rode along in the player runtime. The exporter now inlines only
// what the player reaches (see shrinkRuntime in
// src/exporter.js): demo 91,363 B, largest template 93,450 B.
//
// This file pins the shrunk size with ~9 KiB headroom so future
// runtime growth fails here first, consciously, instead of silently
// eating the 160 KiB gate. It also pins that editor-only code stays
// out, player strings stay exact, and provided modules with
// top-level statements still run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDemoGame } from '../src/app.js';
import { TEMPLATES } from '../src/templates.js';
import {
  buildExportHtml,
  EXPORT_REQUIRED_MODULES,
} from '../src/exporter.js';

/** Shrunk-export budget: largest template Wave 49 mein 104,504 B (102.1 KiB). */
const SHRUNK_BUDGET_BYTES = 106 * 1024; // Pin 106 KiB kabhi nahi badhaya. Wave 48 DCE ke baad largest 108,489 B (pin se 55 B neeche); Wave 49 sim/rules growth se haveli 109,122 B, largest pahadi-rasta 110,062 B ho gaya tha — pin nahi badhaya, asal DCE shrink kiya (exporter slimRules: rules editor label/phrase/HINGLISH/PARAM_FORM copy player export se giri, sirf player exports used hon tab): demo 102,417 B (100.0 KiB), largest 104,504 B (102.1 KiB), pin se 4,040 B neeche, 160 KiB gate se ~58 KiB neeche. Agli growth yahan consciously fail karegi
/** Sanity floor: an export missing its runtime would be far smaller. */
const EXPORT_FLOOR_BYTES = 50 * 1024;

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
function bootExported(html) {
  const script = html.match(/<script>\n([\s\S]*)\n<\/script>/)[1];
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

test('shrunk export: demo + templates within pinned budget, zero external', () => {
  const sources = runtimeSources();
  const cases = [
    { id: 'demo', game: createDemoGame() },
    ...TEMPLATES.map((tpl) => ({
      id: tpl.id,
      game: JSON.parse(JSON.stringify(tpl.game)),
    })),
  ];
  for (const { id, game } of cases) {
    const out = buildExportHtml(game, sources);
    assert.equal(out.ok, true, `${id}: ${JSON.stringify(out.errors)}`);
    assert.equal(out.externalRequests, 0, id);
    assert.ok(!/https?:\/\//.test(out.html), `${id}: no URLs`);
    assert.ok(
      out.bytes <= SHRUNK_BUDGET_BYTES,
      `${id}: ${out.bytes} B over shrunk budget ${SHRUNK_BUDGET_BYTES} B ` +
        '(runtime grew — shrink it or raise the pin consciously)'
    );
    assert.ok(out.bytes >= EXPORT_FLOOR_BYTES, `${id}: runtime missing?`);
  }
});

test('shrunk export: editor-only code out, player code + strings exact', () => {
  const sources = runtimeSources();
  const hi = buildExportHtml(createDemoGame(), sources, { lang: 'hi' });
  const en = buildExportHtml(createDemoGame(), sources, { lang: 'en' });
  assert.equal(hi.ok, true);
  assert.equal(en.ok, true);
  // Schema module is pure declarations the player never reaches.
  assert.ok(!hi.html.includes('__kheluma_modules["schema"]'));
  for (const dead of [
    'validateGame', // schema validation (editor/import only)
    'ruleParamFormHTML', // rule-editor form
    'createRuleDraft', // rule-editor draft
    'ruleSentence', // rule-editor sentence
    'editSignboardText', // signboard editing
    'createDialogue', // editor dialogue preview
    'replayInputs', // editor replay helper
    'myProjects', // editor-only STRINGS key (ROWS slimmed)
    'missingKeys', // string-table audit helper
  ]) {
    assert.ok(!hi.html.includes(dead), `editor-only ${dead} in export`);
  }
  for (const live of ['createRuleEngine', 'stepSim', 'drawGame',
    'createTextCard', 'touchControlsHTML']) {
    assert.ok(hi.html.includes(live), `player ${live} missing`);
  }
  // Player STRINGS values survive the ROWS slim byte-exact.
  assert.ok(hi.html.includes('🎉 मंज़िल मिल गई!'));
  assert.ok(en.html.includes('🎉 You reached the goal!'));
  // Task 222: editor-only haar copy ("बनाओ दबाकर…") export mein
  // nahi jaati — wahan Banano/Edit button hai hi nahi. Export ki
  // haar copy restart button ke naam ke saath aati hai.
  assert.ok(!hi.html.includes('बनाओ दबाकर फिर खेलो'));
  assert.ok(!en.html.includes('press Edit, then Play'));
  assert.ok(hi.html.includes('💥 जान खत्म! 🔁 फिर से शुरू करो दबाकर दोबारा खेलो'));
  assert.ok(en.html.includes('💥 Out of lives! Press 🔁 Restart to play again'));
  // Deterministic: same inputs, byte-identical export.
  const again = buildExportHtml(createDemoGame(), sources, { lang: 'hi' });
  assert.equal(again.html, hi.html);
  // Boots and shows the Hindi HUD.
  const { els, frames } = bootExported(hi.html);
  frames(30);
  assert.ok(els.status.textContent.includes('सिक्के: 0'),
    els.status.textContent);
});

test('shrunk export: statement modules still run, pure dead modules drop', () => {
  const sources = runtimeSources();
  sources.jsModules.probe = [
    "document.getElementById('card').probeRan = 'yes';",
    'export const probeDeadDecl = "probe-dead-decl-marker";',
  ].join('\n');
  sources.jsModules.deadmod =
    'export const deadModMarker = "pure-dead-module-marker";';
  const out = buildExportHtml(createDemoGame(), sources);
  assert.equal(out.ok, true, JSON.stringify(out.errors));
  assert.ok(!out.html.includes('pure-dead-module-marker'));
  const { els } = bootExported(out.html);
  assert.equal(els.card.probeRan, 'yes');
});

test('shrunk export: STRINGS import disables the ROWS slim', () => {
  const sources = runtimeSources();
  sources.jsModules.probe = [
    "import { STRINGS } from './strings.js';",
    "document.getElementById('card').probeStrings = STRINGS.hi.myProjects;",
  ].join('\n');
  const out = buildExportHtml(createDemoGame(), sources);
  assert.equal(out.ok, true, JSON.stringify(out.errors));
  assert.ok(out.html.includes('myProjects'), 'full ROWS kept for importer');
  const { els } = bootExported(out.html);
  assert.equal(els.card.probeStrings, 'मेरे गेम');
});
