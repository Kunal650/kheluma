// Task 337 (Wave 55): degraded SFX raasta aur gehra.
// Wave 54 ke baad probe se saabit hue asal bug:
//   1. Partial sfx object (createSfx {} / 42 / Promise lautaaye,
//      isMuted/play gayab ya literal) — export "safal", notice
//      nahi, cache zehreela, aur nikli file boot par hi gir
//      jaati thi (sfx.isMuted is not a function).
//   2. Play-time crash: play/soundForEvent/startMusic throw ya
//      non-function — frame loop mar jaata tha.
//   3. Module-level toota sfx: top-level throw, duplicate
//      decl, nested/block function export (function-form jaanch
//      ka jhootha pass), reassignment se createSfx=null,
//      IIFE se null — mari file ya chup-chaap bina awaaz.
// Fix: exporter mein static jaanch (top-level pure, duplicate,
// reassignment, seedha literal return shape, soundForEvent
// function) + bootstrap shape/try guard backstop.
// Real phone/screen-reader/awaaz UNTESTED — fake-DOM saboot.
// Pilot gate 0/10, users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot } from '../src/app.js';
import { TEMPLATES } from '../src/templates.js';
import { formatExportDegradedNotice } from '../src/error-messages.js';
import {
  buildExportHtml,
  EXPORT_REQUIRED_MODULES,
} from '../src/exporter.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const game = () => JSON.parse(JSON.stringify(TEMPLATES[0].game));
const settle = (ms = 50) => new Promise((r) => setTimeout(r, ms));
async function waitFor(cond, label, ms = 3000) {
  const t0 = Date.now();
  while (!cond()) {
    if (Date.now() - t0 > ms) throw new Error(`waitFor timeout: ${label}`);
    await settle(10);
  }
}
function runtimeSources(sfx) {
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = read(`src/${name}.js`);
  }
  if (sfx !== undefined) jsModules.sfx = sfx;
  return { css: read('styles.css'), jsModules };
}
const GOOD = '{ isMuted: () => false, setMuted() {}, play() {},' +
  ' startMusic() { return true; }, setMusicVolume() {} }';
function assertDegradedSfx(sfx, label) {
  const out = buildExportHtml(game(), runtimeSources(sfx));
  assert.equal(out.ok, true, label);
  assert.deepEqual(out.degraded, ['sfx'], label);
  assert.deepEqual(
    out.warnings.filter((w) => w.code.startsWith('EXPORT_DEGRADED'))
      .map((w) => w.code),
    ['EXPORT_DEGRADED_SFX'], label);
  assert.equal(out.externalRequests, 0, label);
  assert.ok(!out.html.includes('__kheluma_modules["sfx"]'),
    `${label}: toota sfx file mein nahi`);
  const script = out.html.match(/<script>\n([\s\S]*)\n<\/script>/)[1];
  assert.doesNotThrow(() => new Function(script), `${label}: parse ho`);
  return out;
}

// --- nikli file fake-DOM mein boot + play, network trap ke saath
function bootExported(html) {
  const script = html.match(/<script>\n([\s\S]*)\n<\/script>/)[1];
  const ctx = new Proxy({}, {
    get: (o, k) => (k in o ? o[k] : () => {}),
    set: () => true,
  });
  const makeEl = (id) => ({
    id, hidden: false, textContent: '', innerHTML: '', width: 1024,
    height: 448, value: '', dataset: {}, listeners: {},
    getContext: () => ctx,
    addEventListener(t, f) { (this.listeners[t] ??= []).push(f); },
    removeEventListener() {},
    setAttribute(k, v) { this[k] = v; },
    getAttribute(k) {
      return k === 'data-touch' ? this.dataset.touch ?? null : null;
    },
    querySelector() { return this._dismiss ??= makeEl('dismiss'); },
    querySelectorAll(sel) {
      if (sel !== '[data-touch]') return [];
      return this._touch ??= [...this.innerHTML
        .matchAll(/data-touch="(\w+)"/g)].map((m) => {
        const b = makeEl('touch');
        b.dataset.touch = m[1];
        return b;
      });
    },
    dispatch(t, ev = {}) {
      for (const f of this.listeners[t] || []) {
        f({ preventDefault() {}, pointerId: 1, ...ev });
      }
    },
    click() { this.dispatch('click'); },
  });
  const els = {};
  for (const id of ['game', 'status', 'card', 'touch', 'restart',
    'mute', 'music-volume']) els[id] = makeEl(id);
  els.card.hidden = true;
  const winListeners = {};
  const docListeners = {};
  const win = {
    devicePixelRatio: 1,
    addEventListener(t, f) { (winListeners[t] ??= []).push(f); },
    removeEventListener() {},
  };
  const doc = {
    defaultView: win,
    getElementById: (id) => els[id] ?? null,
    createElement: () => makeEl('created'),
    addEventListener(t, f) { (docListeners[t] ??= []).push(f); },
  };
  const net = [];
  const trap = (name) => function () {
    net.push(name);
    throw new Error(`external load: ${name}`);
  };
  const saved = {};
  for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket',
    'Image', 'Audio']) {
    saved[name] = globalThis[name];
    globalThis[name] = trap(name);
  }
  let raf = null;
  try {
    new Function('document', 'window', 'performance',
      'requestAnimationFrame', 'navigator', 'fetch',
      'XMLHttpRequest', 'WebSocket', 'Image', 'Audio', script)(
      doc, win, performance, (cb) => { raf = cb; }, {},
      trap('fetch'), trap('XMLHttpRequest'), trap('WebSocket'),
      trap('Image'), trap('Audio'));
  } catch (err) {
    for (const name of Object.keys(saved)) {
      if (saved[name] === undefined) delete globalThis[name];
      else globalThis[name] = saved[name];
    }
    throw err;
  }
  let now = performance.now();
  return {
    els, net,
    frame() {
      now += 1000 / 60;
      const cb = raf;
      raf = null;
      assert.ok(cb, 'animation frame mangta rahe (loop zinda)');
      cb(now);
    },
    key(type, code) {
      for (const f of winListeners[type] || []) {
        f({ code, preventDefault() {} });
      }
    },
    docFire(type) {
      for (const f of docListeners[type] || []) f({});
    },
    restore() {
      for (const name of Object.keys(saved)) {
        if (saved[name] === undefined) delete globalThis[name];
        else globalThis[name] = saved[name];
      }
    },
  };
}
function playExported(html, { muteClick = true } = {}) {
  const b = bootExported(html);
  try {
    b.key('keydown', 'ArrowRight');
    for (let i = 0; i < 240; i++) b.frame();
    b.key('keyup', 'ArrowRight');
    b.docFire('pointerdown'); // dhun shuru karne ki koshish
    b.docFire('keydown');
    if (muteClick) b.els.mute.click();
    b.els['music-volume'].dispatch('input');
    b.els.restart.click();
    for (let i = 0; i < 60; i++) b.frame();
    assert.ok(b.els.status.textContent.length > 0, 'HUD sach bole');
    assert.deepEqual(b.net, [], 'bahar se load 0');
    return b.els;
  } finally {
    b.restore();
  }
}

// ------------------------------------------------ exporter seedha
test('337 partial sfx return: {} / adhoora / null / 42 / Promise / bina return degraded', () => {
  for (const [label, sfx] of [
    ['khaali object', 'export function createSfx() { return {}; }\n'],
    ['play gayab',
      'export function createSfx() { return { isMuted: () => false, setMuted() {} }; }\n'],
    ['isMuted gayab',
      'export function createSfx() { return { setMuted() {}, play() {} }; }\n'],
    ['setMuted gayab',
      'export function createSfx() { return { isMuted: () => false, play() {} }; }\n'],
    ['isMuted literal',
      'export function createSfx() { return { isMuted: false, setMuted() {}, play() {} }; }\n'],
    ['play literal',
      'export function createSfx() { return { isMuted: () => false, setMuted() {}, play: "coin" }; }\n'],
    ['null return', 'export function createSfx() { return null; }\n'],
    ['42 return', 'export function createSfx() { return 42; }\n'],
    ['string return', 'export function createSfx() { return "awaaz"; }\n'],
    ['Promise return',
      `export function createSfx() { return Promise.resolve(${GOOD}); }\n`],
    ['bina return', 'export function createSfx() { const x = 1; }\n'],
    ['throw hi throw',
      'export function createSfx() { throw new Error("boom"); }\n'],
    ['arrow khaali', 'export const createSfx = () => {};\n'],
    ['arrow null', 'export const createSfx = () => null;\n'],
    ['arrow adhoora object',
      'export const createSfx = () => ({ play() {} });\n'],
    ['ek raasta adhoora',
      `export function createSfx() { if (Math.random() > 2) return ${GOOD}; return {}; }\n`],
  ]) assertDegradedSfx(sfx, label);
});

test('337 toota sfx module: top-level throw / duplicate / nested-block fn / reassign / IIFE degraded', () => {
  for (const [label, sfx] of [
    ['top-level throw',
      `throw new Error("top");\nexport function createSfx() { return ${GOOD}; }\n`],
    ['top-level side-effect',
      `globalThis.__pwn = 1;\nexport function createSfx() { return ${GOOD}; }\n`],
    ['duplicate decl',
      `export function createSfx() { return ${GOOD}; }\n` +
      `export const createSfx = () => (${GOOD});\n`],
    ['nested function export',
      `function outer() { function createSfx() { return ${GOOD}; } }\n` +
      'export { createSfx };\n'],
    ['block function export',
      `if (true) { function createSfx() { return ${GOOD}; } }\n` +
      'export { createSfx };\n'],
    ['reassign null',
      `export let createSfx = () => (${GOOD});\ncreateSfx = null;\n`],
    ['reassign 42',
      `function createSfx() { return ${GOOD}; }\ncreateSfx = 42;\n` +
      'export { createSfx };\n'],
    ['IIFE null', 'export const createSfx = (() => null)();\n'],
    ['IIFE 42', 'export const createSfx = (() => 42)();\n'],
    ['soundForEvent non-function',
      `export function createSfx() { return ${GOOD}; }\n` +
      'export const soundForEvent = "coin";\n'],
    ['self-import cycle',
      `import { createSfx as again } from './sfx.js';\n` +
      `export function createSfx() { return ${GOOD}; }\n`],
    ['ajnabi dep',
      `import { x } from './helper.js';\n` +
      `export function createSfx() { return ${GOOD}; }\n`],
  ]) assertDegradedSfx(sfx, label);
});

test('337 sahi sfx roop: asal/arrow/fn-expr/alias/getter/spread/identifier-return par jhootha degraded nahi', () => {
  for (const [label, sfx] of [
    ['asal sfx.js', undefined],
    ['arrow object', `export const createSfx = () => (${GOOD});\n`],
    ['function expr',
      `export const createSfx = function () { return ${GOOD}; };\n`],
    ['alias chain',
      `function make() { return ${GOOD}; }\nconst createSfx = make;\n` +
      'export { createSfx };\n'],
    ['getter isMuted',
      'export function createSfx() { return { get isMuted() { return () => false; }, setMuted() {}, play() {} }; }\n'],
    ['spread return',
      `const base = ${GOOD};\n` +
      'export function createSfx() { return { ...base }; }\n'],
    ['identifier return',
      `const api = ${GOOD};\n` +
      'export function createSfx() { return api; }\n'],
    ['call return',
      `function make() { return ${GOOD}; }\n` +
      'export function createSfx() { return make(); }\n'],
    ['opts default param',
      `export function createSfx(opts = {}) { return ${GOOD}; }\n`],
    ['soundForEvent arrow',
      `export function createSfx() { return ${GOOD}; }\n` +
      'export const soundForEvent = () => "coin";\n'],
    ['bina soundForEvent (Wave 54 pin)',
      `export function createSfx() { return ${GOOD}; }\n`],
    ['function expr bina semicolon (ASI, Wave 54 pin)',
      `export const createSfx = function () { return ${GOOD}; }\n`],
    ['arrow bina semicolon (ASI)',
      `export const createSfx = () => (${GOOD})\n`],
  ]) {
    const out = buildExportHtml(game(), runtimeSources(sfx));
    assert.equal(out.ok, true, label);
    assert.deepEqual(out.degraded, [], label);
    assert.ok(out.html.includes('__kheluma_modules["sfx"]'), label);
  }
});

test('337 bootstrap backstop: ajnabi partial/throwing sfx file ko na giraye, mute sach bole', () => {
  // Identifier return static jaanch se bach jaata hai — nikli
  // file khud shape jaanche: mute chhupa, khel chale.
  const partial = buildExportHtml(game(), runtimeSources(
    'const bad = {};\nexport function createSfx() { return bad; }\n'));
  assert.equal(partial.ok, true);
  const partialEls = playExported(partial.html);
  assert.equal(partialEls.mute.hidden, true, 'partial sfx par mute chhupa');

  // Method throw / non-function: boot, play, mute click, dhun,
  // volume — kuch na gire, frame loop zinda rahe.
  const throwing = buildExportHtml(game(), runtimeSources(
    'export function createSfx() { return {' +
    ' isMuted() { throw new Error("m"); },' +
    ' setMuted() { throw new Error("s"); },' +
    ' play() { throw new Error("p"); },' +
    ' startMusic: "dhun", setMusicVolume: 42 }; }\n' +
    'export function soundForEvent() { throw new Error("e"); }\n'));
  assert.equal(throwing.ok, true);
  const throwingEls = playExported(throwing.html);
  assert.equal(throwingEls.mute.hidden, false,
    'shape sahi hai to mute dikhe (awaaz best-effort)');
});

test('337 degraded file boot/play/external-0: partial sfx wali file khele, mute chhupa, pin ke andar', () => {
  const out = assertDegradedSfx(
    'export function createSfx() { return {}; }\n', 'partial');
  assert.ok(out.bytes <= 106 * 1024, 'export pin 106 KiB ke andar');
  assert.ok(!/(?:src|href)\s*=\s*["']https?:\/\//i.test(out.html),
    'bahari src/href nahi');
  const els = playExported(out.html);
  assert.equal(els.mute.hidden, true, 'awaaz nahi to mute button nahi');
});

test('337 notice sach teeno bhasha: sfx degraded bole, saaf par chup, css-only par sfx daava nahi', () => {
  const degraded = assertDegradedSfx(
    'export function createSfx() { return {}; }\n', 'partial');
  assert.match(formatExportDegradedNotice(degraded.warnings, 'hi'),
    /आवाज़ नहीं है/);
  assert.match(formatExportDegradedNotice(degraded.warnings, 'en'),
    /no sound/);
  assert.match(formatExportDegradedNotice(degraded.warnings, 'hinglish'),
    /awaaz nahi hai/);

  const clean = buildExportHtml(game(), runtimeSources());
  assert.deepEqual(clean.degraded, []);
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.equal(formatExportDegradedNotice(clean.warnings, lang), null,
      `${lang}: saaf export par jhootha notice nahi`);
  }

  const cssOnly = runtimeSources();
  cssOnly.css = '/* kata .board{color:red}';
  const cssOut = buildExportHtml(game(), cssOnly);
  assert.deepEqual(cssOut.degraded, ['css']);
  assert.doesNotMatch(formatExportDegradedNotice(cssOut.warnings, 'hi'),
    /आवाज़ नहीं है/, 'css tooti hai, awaaz ka daava nahi');
});

// ------------------------------------------------ fake-DOM app
class El {
  constructor(id = '') {
    this.id = id; this.listeners = {}; this.children = []; this.style = {};
    this.dataset = {}; this.hidden = false; this.value = '';
    this.width = 1024; this.height = 448;
    this.clientLeft = 0; this.clientTop = 0;
    this.clientWidth = 1024; this.clientHeight = 448;
    this.classList = {
      add() {}, remove() {}, toggle: (n, f) => !!f, contains: () => false,
    };
    this._text = ''; this._html = ''; this.attrs = {}; this._dismiss = null;
  }
  get textContent() { return this._text; }
  set textContent(v) { this._text = String(v); }
  get innerHTML() { return this._html; }
  set innerHTML(v) { this._html = String(v); this._dismiss = new El('dismiss'); }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  removeEventListener(t, f) {
    const a = this.listeners[t] ?? [];
    const i = a.indexOf(f);
    if (i >= 0) a.splice(i, 1);
  }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; }
  appendChild(c) { this.children.push(c); return c; }
  append(...c) { this.children.push(...c); }
  replaceChildren(...c) { this.children = [...c]; }
  querySelectorAll(sel) { return sel === 'button' ? [...this.children] : []; }
  querySelector() { return this._dismiss; }
  contains() { return false; }
  getContext() {
    return new Proxy({}, {
      get: (o, k) => (k === 'canvas' ? this : () => {}),
      set: () => true,
    });
  }
  getBoundingClientRect() {
    return { left: 0, top: 0, width: 1024, height: 448 };
  }
  setPointerCapture() {} focus() {} select() {} scrollIntoView() {}
  click() { this.fire('click', {}); }
  fire(t, ev) { for (const f of [...(this.listeners[t] ?? [])]) f(ev); }
}
const HIDDEN_AT_BOOT = new Set([
  'card', 'draft-banner', 'tab-conflict-banner', 'backup-banner',
  'update-banner', 'win-share', 'tutorial', 'palette', 'share-card',
  'remix', 'install', 'share-link', 'share-qr', 'share-qr-zoom',
  'share-qr-overlay', 'landing-share-notice', 'export-notice',
]);
let fetchImpl = null;
let fetchCounts = new Map();
const okRes = (url, body) => ({
  ok: true, status: 200,
  headers: {
    get: (h) => (h.toLowerCase() === 'content-type'
      ? (String(url).endsWith('.css') ? 'text/css' : 'text/javascript')
      : null),
  },
  text: async () => body ?? read(String(url)),
});
globalThis.fetch = async (url, opts) => {
  fetchCounts.set(String(url), (fetchCounts.get(String(url)) ?? 0) + 1);
  return fetchImpl(String(url), opts);
};
function bootFake(impl) {
  fetchImpl = impl;
  fetchCounts = new Map();
  const els = new Map();
  const downloads = [];
  const blobs = new Map();
  let blobSeq = 0;
  const realCreate = URL.createObjectURL;
  const realRevoke = URL.revokeObjectURL;
  URL.createObjectURL = (blob) => {
    const url = `blob:fake-${++blobSeq}`;
    blobs.set(url, blob);
    return url;
  };
  URL.revokeObjectURL = () => {};
  const store = new Map([['kheluma-onboarding-seen-v1', 'skipped']]);
  const view = new El('view');
  Object.assign(view, {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
    location: { hash: '', href: 'http://x/' }, navigator: {},
    prompt: () => null, confirm: () => true,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    requestAnimationFrame: (cb) => { cb(); return 0; },
  });
  const toolBtns = ['paint', 'erase', 'fill', 'entity'].map((tool) => {
    const b = new El(`tool-${tool}`);
    b.dataset.tool = tool;
    return b;
  });
  const doc = new El('doc');
  Object.assign(doc, {
    defaultView: view, documentElement: new El('html'),
    body: new El('body'), activeElement: null,
    getElementById(id) {
      if (!els.has(id)) {
        const el = new El(id);
        if (HIDDEN_AT_BOOT.has(id)) el.hidden = true;
        els.set(id, el);
      }
      return els.get(id);
    },
    createElement(tag) {
      const e = new El(tag);
      if (tag === 'a') {
        const orig = e.click.bind(e);
        e.click = () => {
          downloads.push({ name: e.download, blob: blobs.get(e.href) });
          orig();
        };
      }
      return e;
    },
    querySelectorAll: (sel) => (sel === '[data-tool]' ? toolBtns : []),
    querySelector: () => null,
  });
  globalThis.requestAnimationFrame = () => 1;
  boot(doc);
  return {
    els, downloads, notice: els.get('export-notice'),
    restoreUrl: () => {
      URL.createObjectURL = realCreate;
      URL.revokeObjectURL = realRevoke;
    },
  };
}
const count = (url) => fetchCounts.get(url) ?? 0;

test('337 app: partial sfx 200 notice sach + file khele, heal par awaaz wapas, cache sach barkarar', async () => {
  let poison = 'export function createSfx() { return {}; }\n';
  const { els, downloads, notice, restoreUrl } = bootFake(async (url) => {
    if (poison && url === 'src/sfx.js') return okRes(url, poison);
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'degraded download');
    await settle();
    assert.equal(notice.hidden, false, 'partial sfx chup nahi');
    assert.match(notice.textContent, /आवाज़ नहीं है/);
    assert.doesNotMatch(notice.textContent, /असली स्टाइल नहीं मिली/,
      'css theek hai, uska daava nahi');
    const degradedHtml = await downloads[0].blob.text();
    assert.ok(!degradedHtml.includes('__kheluma_modules["sfx"]'));
    const degradedEls = playExported(degradedHtml);
    assert.equal(degradedEls.mute.hidden, true);

    poison = null;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'healed download');
    await settle();
    const healedHtml = await downloads[1].blob.text();
    assert.ok(healedHtml.includes('__kheluma_modules["sfx"]'),
      'heal par sfx module wapas');
    const healedEls = playExported(healedHtml);
    assert.equal(healedEls.mute.hidden, false,
      'heal par awaaz/mute wapas');
    assert.equal(notice.hidden, true, 'heal ke baad notice saaf');
    assert.equal(count('src/sfx.js'), 2, 'zehreela sfx cache se saaf hua');
    assert.equal(count('styles.css'), 1, 'theek css cache se');
    assert.equal(count('src/sim.js'), 1, 'required cache se');

    // Heal ke baad achha sfx cache mein hai: server phir
    // toote bhi is session ki file mein awaaz barkarar,
    // jhootha notice nahi (cache ka sach).
    poison = `throw new Error("top");\n` +
      `export function createSfx() { return ${GOOD}; }\n`;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 3, 'cache se download');
    await settle();
    assert.equal(notice.hidden, true);
    const cachedEls = playExported(await downloads[2].blob.text());
    assert.equal(cachedEls.mute.hidden, false, 'cache wali awaaz barkarar');
    assert.equal(count('src/sfx.js'), 2, 'achha sfx dobara nahi manga');
  } finally { restoreUrl(); }
});
