// Task 321 (Wave 52): degraded export ke aur kinare —
// Wave 51 (Task 316) ne optional sfx/css fail par degraded
// export + self-heal diya tha, par jaanch mein mile:
//   1. Degraded export CHUP tha: size report "safal" bolta,
//      user ko awaaz/style gayab hone ki khabar hi nahi
//      (warnings khaali, notice khaali) — teeno bhasha mein
//      sach notice chahiye, signboard warning ke saath bhi.
//   2. Toota sfx (createSfx gayab stub, galat dep, default
//      export) ya to file mein ghus jaata tha ya poora
//      export fail karta tha — optional hai, drop hona
//      chahiye tha.
//   3. Comment-only/JSON css "style" ban jaati thi (fallback
//      nahi), aur app cache mein zehreeli css/sfx atak
//      jaati thi — server theek hone par bhi self-heal
//      kabhi nahi (cache kabhi khaali hi nahi hota tha).
// Kinare: dono optional fail, degraded+required mix,
// partial heal, stale degraded, degraded file asal mein
// khelna (verbatim boot + frames, external 0).
// Real phone/screen-reader UNTESTED — fake-DOM hi saboot
// hai. Pilot gate 0/10, users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot, createDemoGame } from '../src/app.js';
import {
  buildExportHtml,
  EXPORT_REQUIRED_MODULES,
} from '../src/exporter.js';
import { formatExportDegradedNotice } from '../src/error-messages.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const settle = (ms = 50) => new Promise((r) => setTimeout(r, ms));
async function waitFor(cond, label, ms = 3000) {
  const t0 = Date.now();
  while (!cond()) {
    if (Date.now() - t0 > ms) throw new Error(`waitFor timeout: ${label}`);
    await settle(10);
  }
}
const ERR_HI = /HTML फ़ाइल बन नहीं पाई/;
const SIZE_HI = /फ़ाइल का आकार/;
const DEG_SFX_HI = /आवाज़ नहीं है/;
const DEG_CSS_HI = /असली स्टाइल नहीं मिली/;

function runtimeSources() {
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = read(`src/${name}.js`);
  }
  return { css: read('styles.css'), jsModules };
}
function assertScriptParses(html) {
  const m = html.match(/<script>\n([\s\S]*)\n<\/script>/);
  assert.ok(m, 'ek inline script block');
  assert.doesNotThrow(() => new Function(m[1]), 'export script parse ho');
  return m[1];
}
const degradedCodes = (out) =>
  out.warnings.filter((w) => w.code.startsWith('EXPORT_DEGRADED'))
    .map((w) => w.code).sort();

// ------------------------------------------------ exporter seedha
test('321 dono optional gayab: degraded list + warnings, file chalti hai, external 0', () => {
  const s = runtimeSources();
  delete s.jsModules.sfx;
  s.css = '';
  const out = buildExportHtml(createDemoGame(), s);
  assert.equal(out.ok, true);
  assert.deepEqual([...out.degraded].sort(), ['css', 'sfx']);
  assert.deepEqual(degradedCodes(out),
    ['EXPORT_DEGRADED_CSS', 'EXPORT_DEGRADED_SFX']);
  assert.equal(out.externalRequests, 0);
  assert.ok(!out.html.includes('__kheluma_modules["sfx"]'));
  assert.ok(out.html.includes('box-sizing:border-box'), 'fallback css');
  assertScriptParses(out.html);
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.match(out.sizeReport[lang], /0/, `${lang} external 0 sach`);
  }
});

test('321 saaf export: degraded khaali, jhootha notice nahi', () => {
  const out = buildExportHtml(createDemoGame(), runtimeSources());
  assert.equal(out.ok, true);
  assert.deepEqual(out.degraded, []);
  assert.deepEqual(degradedCodes(out), []);
  assert.equal(formatExportDegradedNotice(out.warnings, 'hi'), null);
});

test('321 stub sfx (createSfx gayab) + comment-only css: dono drop/fallback + degraded', () => {
  const s = runtimeSources();
  s.jsModules.sfx = 'export const kuchAur = 1;\n';
  s.css = '/* kata hua css */\n';
  const out = buildExportHtml(createDemoGame(), s);
  assert.equal(out.ok, true);
  assert.deepEqual([...out.degraded].sort(), ['css', 'sfx']);
  assert.ok(!out.html.includes('__kheluma_modules["sfx"]'), 'stub sfx file mein nahi');
  assert.ok(out.html.includes('box-sizing:border-box'), 'fallback css lagi');
  assertScriptParses(out.html);
});

test('321 toota sfx (galat dep / default export / comment-only): poora export fail nahi, degraded', () => {
  for (const bad of [
    "import { x } from './nope.js';\nexport function createSfx() { return x; }\n",
    'export default 42;\n',
    '// kata hua sfx\n',
    "import { createSim } from './sim.js';\nexport const kuch = createSim;\n",
  ]) {
    const s = runtimeSources();
    s.jsModules.sfx = bad;
    const out = buildExportHtml(createDemoGame(), s);
    assert.equal(out.ok, true, JSON.stringify(bad.slice(0, 30)));
    assert.deepEqual(out.degraded, ['sfx']);
    assert.ok(!out.html.includes('__kheluma_modules["sfx"]'));
    assertScriptParses(out.html);
  }
});

test('321 JSON/garbage css: fallback + degraded; @import css ab bhi fail (security pin)', () => {
  for (const bad of ['{"error":"not found"}', 'ye css nahi hai', '/* sirf comment */']) {
    const s = runtimeSources();
    s.css = bad;
    const out = buildExportHtml(createDemoGame(), s);
    assert.equal(out.ok, true, bad);
    assert.deepEqual(out.degraded, ['css']);
    assert.ok(out.html.includes('box-sizing:border-box'));
    assert.ok(!out.html.includes('not found'));
  }
  const s = runtimeSources();
  s.css = '@import url("https://evil.example/x.css");';
  const out = buildExportHtml(createDemoGame(), s);
  assert.equal(out.ok, false, 'external css degraded ke naam par andar nahi');
  assert.equal(out.errors[0].code, 'EXPORT_EXTERNAL_REF');
  assert.equal(out.html, null);
});

test('321 degraded+required mix: required gayab to file nahi, degraded warning ka jhootha daava nahi', () => {
  const s = runtimeSources();
  delete s.jsModules.sim;
  delete s.jsModules.sfx;
  s.css = '';
  const out = buildExportHtml(createDemoGame(), s);
  assert.equal(out.ok, false);
  assert.equal(out.html, null);
  assert.equal(out.errors[0].code, 'EXPORT_MISSING_RUNTIME');
  assert.deepEqual(degradedCodes(out), [],
    'file bani nahi to "file mein awaaz nahi" warning nahi');
  assert.deepEqual([...out.degraded].sort(), ['css', 'sfx'],
    'degraded haalat phir bhi sach दर्ज');
});

test('321 degraded notice teeno bhasha: dono, sirf-ek, khaali/garbage, ajnabi lang', () => {
  const both = [
    { code: 'EXPORT_DEGRADED_SFX', path: 'sfx' },
    { code: 'EXPORT_DEGRADED_CSS', path: 'css' },
  ];
  const hi = formatExportDegradedNotice(both, 'hi');
  assert.match(hi, DEG_SFX_HI);
  assert.match(hi, DEG_CSS_HI);
  assert.match(hi, /गेम चलेगा/);
  assert.match(hi, /दोबारा एक्सपोर्ट/);
  const en = formatExportDegradedNotice(both, 'en');
  assert.match(en, /no sound/i);
  assert.match(en, /real style/i);
  assert.match(en, /game will play/i);
  assert.match(en, /export again/i);
  const hg = formatExportDegradedNotice(both, 'hinglish');
  assert.match(hg, /awaaz nahi hai/i);
  assert.match(hg, /asli style nahi mili/i);
  assert.match(hg, /game chalega/i);
  assert.match(hg, /dobara export/i);
  assert.notEqual(hi, en);
  assert.notEqual(en, hg);
  // Sirf ek degraded ho to doosre ka daava nahi.
  const sfxOnly = formatExportDegradedNotice([both[0]], 'hi');
  assert.match(sfxOnly, DEG_SFX_HI);
  assert.doesNotMatch(sfxOnly, DEG_CSS_HI);
  const cssOnly = formatExportDegradedNotice(['css'], 'en');
  assert.match(cssOnly, /real style/i);
  assert.doesNotMatch(cssOnly, /no sound/i);
  // Khaali/garbage par null; ajnabi lang par Hindi (Hindi-first).
  for (const bad of [[], null, undefined, 'sfx', [null, {}, { code: 'X' }]]) {
    assert.equal(formatExportDegradedNotice(bad, 'hi'), null, JSON.stringify(bad));
  }
  assert.equal(formatExportDegradedNotice(both, 'xx'), hi);
});

test('321 degraded file asal mein khelti hai: verbatim boot, frames, mute chhupa, external 0', () => {
  const s = runtimeSources();
  delete s.jsModules.sfx;
  s.css = '';
  const out = buildExportHtml(createDemoGame(), s);
  assert.equal(out.ok, true);
  const script = assertScriptParses(out.html);
  const ctx = new Proxy({}, {
    get: (o, k) => (k === 'canvas' ? {} : () => {}),
    set: () => true,
  });
  const makeEl = (id) => ({
    id, hidden: false, textContent: '', innerHTML: '',
    width: 1024, height: 448, value: '', dataset: {}, listeners: {},
    getContext: () => ctx,
    addEventListener(t, f) { (this.listeners[t] ??= []).push(f); },
    removeEventListener() {},
    setAttribute(k, v) { this[k] = v; },
    getAttribute() { return null; },
    querySelector() { return makeEl('dismiss'); },
    querySelectorAll(sel) {
      if (sel !== '[data-touch]') return [];
      return [...this.innerHTML.matchAll(/data-touch="(\w+)"/g)]
        .map((m) => { const b = makeEl(m[1]); b.dataset.touch = m[1]; return b; });
    },
    click() { for (const f of this.listeners.click || []) f({}); },
  });
  const els = {};
  for (const id of ['game', 'status', 'card', 'touch', 'restart', 'mute', 'music-volume']) {
    els[id] = makeEl(id);
  }
  els.card.hidden = true;
  const winListeners = {};
  const net = [];
  const trap = (name) => function () { net.push(name); throw new Error(name); };
  let raf = null;
  const run = new Function('document', 'window', 'performance',
    'requestAnimationFrame', 'navigator', 'fetch', 'XMLHttpRequest',
    'WebSocket', 'Image', 'Audio', script);
  const fakeWindow = {
    addEventListener: (t, f) => { (winListeners[t] ??= []).push(f); },
    removeEventListener() {},
  };
  run(
    { defaultView: fakeWindow,
      getElementById: (id) => els[id] ?? null,
      createElement: () => makeEl('x'), addEventListener() {} },
    fakeWindow,
    performance,
    (cb) => { raf = cb; },
    {},
    trap('fetch'), trap('XMLHttpRequest'), trap('WebSocket'),
    trap('Image'), trap('Audio'),
  );
  assert.equal(els.mute.hidden, true, 'awaaz nahi to mute button chhupa (sach)');
  assert.match(els.status.textContent, /सिक्के: 0/, 'HUD zinda');
  assert.ok(els.touch.innerHTML.includes('data-touch="jump"'), 'touch button bane');
  // Daayein chalo: frames chalein, HUD badle/zinda rahe, card aaye to band karo.
  for (const f of winListeners.keydown || []) f({ code: 'ArrowRight', preventDefault() {} });
  let now = performance.now();
  for (let i = 0; i < 180; i++) {
    if (!els.card.hidden) { els.card.hidden = true; }
    const cb = raf; raf = null;
    assert.ok(cb, 'frame manga gaya');
    now += 1000 / 60;
    cb(now);
  }
  assert.ok(els.status.textContent.length > 0, 'khel ke baad HUD sach');
  els.restart.click();
  assert.match(els.status.textContent, /सिक्के: 0/, 'restart chala');
  assert.deepEqual(net, [], 'external load 0');
  assert.equal(out.externalRequests, 0);
});

// ------------------------------------------------ fake-DOM boot
class El {
  constructor(id = '') {
    this.id = id; this.listeners = {}; this.children = []; this.style = {};
    this.dataset = {}; this.hidden = false; this.value = '';
    this.width = 1024; this.height = 448;
    this.clientLeft = 0; this.clientTop = 0;
    this.clientWidth = 1024; this.clientHeight = 448;
    this.classList = { add() {}, remove() {}, toggle: (n, f) => !!f, contains: () => false };
    this._text = ''; this._html = '';
    this.textWrites = []; this.htmlWrites = []; this.attrs = {};
    this._dismiss = null;
  }
  get textContent() { return this._text; }
  set textContent(v) { this.textWrites.push(String(v)); this._text = String(v); }
  get innerHTML() { return this._html; }
  set innerHTML(v) {
    this.htmlWrites.push(String(v)); this._html = String(v);
    this._dismiss = new El('dismiss');
  }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  removeEventListener(t, f) {
    const a = this.listeners[t] ?? []; const i = a.indexOf(f);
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
    return new Proxy({}, { get: (o, k) => (k === 'canvas' ? this : () => {}), set: () => true });
  }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1024, height: 448 }; }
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
  headers: { get: (h) => (h.toLowerCase() === 'content-type'
    ? (String(url).endsWith('.css') ? 'text/css' : 'text/javascript')
    : null) },
  text: async () => body ?? read(String(url)),
});
const notFound = () => ({
  ok: false, status: 404,
  headers: { get: () => 'text/html' },
  text: async () => 'Not Found',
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
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  const view = new El('view');
  Object.assign(view, {
    localStorage: storage,
    location: { hash: '', href: 'http://x/' }, navigator: {},
    prompt: () => null, confirm: () => true,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    requestAnimationFrame: (cb) => { cb(); return 0; },
  });
  const toolBtns = ['paint', 'erase', 'fill', 'entity'].map((tool) => {
    const b = new El(`tool-${tool}`); b.dataset.tool = tool; return b;
  });
  const doc = new El('doc');
  Object.assign(doc, {
    defaultView: view, documentElement: new El('html'), body: new El('body'),
    activeElement: null,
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
  const app = boot(doc);
  return {
    app, els, downloads,
    notice: els.get('export-notice'),
    status: () => els.get('status').textContent,
    restoreUrl: () => {
      URL.createObjectURL = realCreate;
      URL.revokeObjectURL = realRevoke;
    },
  };
}
const count = (url) => fetchCounts.get(url) ?? 0;

test('321 app: dono optional 404 -> notice sach; dobara export self-heal, notice saaf, required cache', async () => {
  let down = true;
  const { els, downloads, notice, status, restoreUrl } = bootFake(async (url) => {
    if (down && (url === 'src/sfx.js' || url === 'styles.css')) return notFound();
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'degraded download');
    await settle();
    assert.match(status(), SIZE_HI, 'size report status mein');
    assert.equal(notice.hidden, false, 'degraded notice dikhe (chup nahi)');
    assert.match(notice.textContent, DEG_SFX_HI);
    assert.match(notice.textContent, DEG_CSS_HI);
    assert.equal(notice.getAttribute('lang'), 'hi');
    const degraded = await downloads[0].blob.text();
    assert.ok(!degraded.includes('__kheluma_modules["sfx"]'));
    assert.ok(!degraded.includes('.board{'), 'asli css nahi');
    assertScriptParses(degraded);

    down = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'healed download');
    await settle();
    const healed = await downloads[1].blob.text();
    assert.ok(healed.includes('__kheluma_modules["sfx"]'), 'awaaz wapas');
    assert.ok(healed.includes('.board{'), 'asli css wapas');
    assert.equal(notice.hidden, true, 'heal ke baad notice saaf');
    assert.equal(notice.textContent, '');
    assert.equal(count('src/sfx.js'), 2);
    assert.equal(count('styles.css'), 2);
    assert.equal(count('src/sim.js'), 1, 'required cache se');
  } finally { restoreUrl(); }
});

test('321 app: degraded+required mix — pehle fail (notice nahi), phir degraded, phir heal', async () => {
  let simDown = true;
  let optDown = true;
  const { els, downloads, notice, status, restoreUrl } = bootFake(async (url) => {
    if (simDown && url === 'src/sim.js') return notFound();
    if (optDown && (url === 'src/sfx.js' || url === 'styles.css')) return notFound();
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => ERR_HI.test(status()), 'required fail error');
    await settle();
    assert.equal(downloads.length, 0, 'required fail par file nahi');
    assert.equal(notice.hidden, true, 'file bani nahi to degraded notice nahi');
    assert.equal(notice.textContent, '');

    simDown = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'degraded download');
    await settle();
    assert.match(status(), SIZE_HI);
    assert.equal(notice.hidden, false);
    assert.match(notice.textContent, DEG_SFX_HI);
    assert.match(notice.textContent, DEG_CSS_HI);

    optDown = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'healed download');
    await settle();
    assert.equal(notice.hidden, true);
    assert.ok((await downloads[1].blob.text())
      .includes('__kheluma_modules["sfx"]'));
  } finally { restoreUrl(); }
});

test('321 app: zehreela cache nahi — comment-only sfx/css 200 ke baad self-heal', async () => {
  let poison = true;
  const { els, downloads, notice, restoreUrl } = bootFake(async (url) => {
    if (poison && url === 'src/sfx.js') return okRes(url, '// kata hua sfx\n');
    if (poison && url === 'styles.css') return okRes(url, '/* kata hua css */\n');
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'degraded download');
    await settle();
    assert.equal(notice.hidden, false, 'zehreela optional bhi notice de');
    assert.match(notice.textContent, DEG_SFX_HI);
    assert.match(notice.textContent, DEG_CSS_HI);
    const degraded = await downloads[0].blob.text();
    assert.ok(degraded.includes('box-sizing:border-box'), 'fallback css');
    assert.ok(!degraded.includes('.board{'));

    poison = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'healed download');
    await settle();
    const healed = await downloads[1].blob.text();
    assert.ok(healed.includes('__kheluma_modules["sfx"]'),
      'sfx cache zehreela nahi, heal hua');
    assert.ok(healed.includes('.board{'), 'css cache zehreela nahi, heal hua');
    assert.equal(notice.hidden, true);
    assert.equal(count('src/sfx.js'), 2, 'sfx dobara manga');
    assert.equal(count('styles.css'), 2, 'css dobara mangi');
    assert.equal(count('src/sim.js'), 1, 'required cache se');
  } finally { restoreUrl(); }
});

test('321 app: partial heal — notice sirf bache hue degraded ka sach bole', async () => {
  let sfxDown = true;
  let cssDown = true;
  const { els, downloads, notice, restoreUrl } = bootFake(async (url) => {
    if (sfxDown && url === 'src/sfx.js') return notFound();
    if (cssDown && url === 'styles.css') return notFound();
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'dono degraded');
    await settle();
    assert.match(notice.textContent, DEG_SFX_HI);
    assert.match(notice.textContent, DEG_CSS_HI);

    sfxDown = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'sfx heal, css degraded');
    await settle();
    assert.equal(notice.hidden, false);
    assert.doesNotMatch(notice.textContent, DEG_SFX_HI,
      'awaaz wapas to uska daava nahi');
    assert.match(notice.textContent, DEG_CSS_HI);
    assert.ok((await downloads[1].blob.text())
      .includes('__kheluma_modules["sfx"]'));
    assert.equal(count('src/sfx.js'), 2);
    assert.equal(count('styles.css'), 2);

    cssDown = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 3, 'poora heal');
    await settle();
    assert.equal(notice.hidden, true);
    assert.equal(count('src/sfx.js'), 2, 'healed sfx cache se, refetch nahi');
    assert.equal(count('styles.css'), 3);
  } finally { restoreUrl(); }
});

test('321 app: degraded notice bhasha badalne par teeno boli + lang, heal ke baad bhoot nahi', async () => {
  let down = true;
  const { els, downloads, notice, restoreUrl } = bootFake(async (url) => {
    if (down && url === 'src/sfx.js') return notFound();
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'degraded download');
    await settle();
    assert.match(notice.textContent, DEG_SFX_HI);
    assert.equal(notice.getAttribute('lang'), 'hi');

    const lang = els.get('lang');
    lang.value = 'en'; lang.fire('change', {});
    await settle();
    assert.match(notice.textContent, /no sound/i);
    assert.equal(notice.getAttribute('lang'), 'en');
    lang.value = 'hinglish'; lang.fire('change', {});
    await settle();
    assert.match(notice.textContent, /awaaz nahi hai/i);
    assert.equal(notice.getAttribute('lang'), 'hi-Latn');
    lang.value = 'hi'; lang.fire('change', {});
    await settle();
    assert.match(notice.textContent, DEG_SFX_HI);

    down = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'healed download');
    await settle();
    assert.equal(notice.hidden, true);
    lang.value = 'en'; lang.fire('change', {});
    await settle();
    assert.equal(notice.hidden, true, 'bhoot degraded notice wapas nahi');
    assert.equal(notice.textContent, '');
  } finally { restoreUrl(); }
});

test('321 app: signboard kata + degraded dono ek notice mein, JSON saaf dono saaf kare', async () => {
  const { app, els, downloads, notice, restoreUrl } = bootFake(async (url) => {
    if (url === 'src/sfx.js' || url === 'styles.css') return notFound();
    return okRes(url);
  });
  try {
    await settle();
    const board = app.editor.game.entities.find((e) => e.type === 'signboard');
    board.props = { text: 'a'.repeat(300) };
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'degraded+kata download');
    await settle();
    assert.equal(notice.hidden, false);
    assert.match(notice.textContent, /1 बोर्ड का संदेश बहुत लंबा था/,
      'signboard warning bhi');
    assert.match(notice.textContent, DEG_SFX_HI, 'degraded bhi');
    assert.match(notice.textContent, DEG_CSS_HI);

    board.props = { text: 'chhota' };
    els.get('export').click(); // JSON saaf: aakhiri click ka sach
    await settle();
    assert.equal(downloads.length, 2);
    assert.equal(notice.hidden, true, 'JSON ke baad degraded bhoot nahi');
    assert.equal(notice.textContent, '');
  } finally { restoreUrl(); }
});

test('321 app: stale degraded completion naye JSON ka notice/status na kuchle, download phir bhi mile', async () => {
  let release;
  const gateP = new Promise((r) => { release = r; });
  const { els, downloads, notice, status, restoreUrl } = bootFake(async (url) => {
    await gateP;
    if (url === 'src/sfx.js' || url === 'styles.css') return notFound();
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click(); // pending degraded
    await settle(30);
    els.get('export').click(); // JSON safal, aakhiri click
    await waitFor(() => downloads.length === 1, 'JSON download');
    await settle();
    const statusAfterJson = status();
    assert.equal(notice.hidden, true);
    release();
    await waitFor(() => downloads.length === 2, 'stale degraded download phir bhi');
    await settle(80);
    assert.ok(downloads[1].name.endsWith('.html'));
    assert.equal(status(), statusAfterJson, 'stale degraded status na badle');
    assert.equal(notice.hidden, true, 'stale degraded notice na dikhaye');
    assert.equal(notice.textContent, '');
    // Agla taaza export degraded sach dikhaye (stale ne cache/notice zehreela nahi kiya).
    els.get('export-html').click();
    await waitFor(() => downloads.length === 3, 'taaza degraded download');
    await settle();
    assert.equal(notice.hidden, false);
    assert.match(notice.textContent, DEG_SFX_HI);
  } finally { restoreUrl(); }
});
