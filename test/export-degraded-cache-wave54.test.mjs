// Task 332 (Wave 54): degraded/self-heal cache ke aur kinare.
// Wave 52/53 ke baad bache zehreelay roop probe se saabit hue:
//   1. css: adhoora comment ke andar ka rule, sirf string ke
//      andar ka rule (JSON error page), zero-width ke peeche
//      HTML — cssUsable inhe "style" maan leta tha, fallback
//      nahi, degraded notice nahi, aur app cache mein zehreeli
//      css atak jaati thi (self-heal kabhi nahi).
//   2. sfx: createSfx maujood par function nahi (null/42/
//      string/async/class/re-export) — file mein ghus jaata
//      tha, awaaz nahi, notice nahi, cache zehreela.
//   3. Kata sfx (asli file 50–90% par kati, extra '}', adhoori
//      string/template/comment) — export "safal", par file
//      parse hi nahi hoti thi (mari hui file), cache zehreela.
//      Kata required module (sim 99%) ke saath bhi yahi tha.
// Fix exporter mein chhota hai (Task 331 shrink ke saath):
// sourceBalanced jaanch + createSfx function-form jaanch +
// cssUsable sakht + badSources copy (bundle cache mutation).
// Real phone/screen-reader UNTESTED — fake-DOM hi saboot hai.
// Pilot gate 0/10, users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot, createDemoGame } from '../src/app.js';
import {
  buildExportHtml,
  EXPORT_REQUIRED_MODULES,
} from '../src/exporter.js';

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
test('332 css zehreela roop: adhoora comment / string-rule / JSON-rule / zero-width HTML degraded + fallback', () => {
  for (const bad of [
    '/* kata header .board{color:red}',
    '".board{color:red}"',
    '{"error":".board{color:red}"}',
    '\u200b<html><style>.board{color:red}</style>',
    '\ufeff\u200d<html>body{color:red}',
  ]) {
    const s = runtimeSources();
    s.css = bad;
    const out = buildExportHtml(createDemoGame(), s);
    assert.equal(out.ok, true, JSON.stringify(bad.slice(0, 30)));
    assert.deepEqual(out.degraded, ['css'], JSON.stringify(bad.slice(0, 30)));
    assert.deepEqual(degradedCodes(out), ['EXPORT_DEGRADED_CSS']);
    assert.ok(out.html.includes('box-sizing:border-box'), 'fallback css lagi');
    assert.ok(!out.html.includes('kata header'), 'zehreela text file mein nahi');
    assertScriptParses(out.html);
  }
  // @import ab bhi fail-closed, badSources sirf css (heal raasta).
  const s = runtimeSources();
  s.css = '@import url("https://evil.example/x.css");';
  const out = buildExportHtml(createDemoGame(), s);
  assert.equal(out.ok, false);
  assert.equal(out.errors[0].code, 'EXPORT_EXTERNAL_REF');
  assert.deepEqual(out.badSources, ['css']);
  assert.deepEqual(degradedCodes(out), [], 'file bani nahi to degraded daava nahi');
});

test('332 css asal roop: comment apostrophe + content string + @media par jhootha degraded nahi', () => {
  for (const good of [
    "/* don't kata */ body{color:red} .x{content:\"}\"}",
    '@media(min-width:1px){body{color:red}}',
    '\ufeffbody{color:red}',
    read('styles.css'),
  ]) {
    const s = runtimeSources();
    s.css = good;
    const out = buildExportHtml(createDemoGame(), s);
    assert.equal(out.ok, true);
    assert.deepEqual(out.degraded, [], JSON.stringify(good.slice(0, 30)));
  }
});

test('332 sfx createSfx function nahi: null/42/string/async/class/re-export degraded, file mein nahi', () => {
  for (const bad of [
    'export const createSfx = null;\n',
    'export const createSfx = 42;\n',
    'export const createSfx = "awaaz";\n',
    'export const createSfx = {};\n',
    'export async function createSfx() { return {}; }\n',
    'export const createSfx = async () => ({});\n',
    'export class createSfx {}\n',
    'const f = null;\nexport { f as createSfx };\n',
    "export { createSim as createSfx } from './sim.js';\n",
    '/* function createSfx() {} */\nexport const createSfx = null;\n',
  ]) {
    const s = runtimeSources();
    s.jsModules.sfx = bad;
    const out = buildExportHtml(createDemoGame(), s);
    assert.equal(out.ok, true, JSON.stringify(bad.slice(0, 40)));
    assert.deepEqual(out.degraded, ['sfx'], JSON.stringify(bad.slice(0, 40)));
    assert.ok(!out.html.includes('__kheluma_modules["sfx"]'),
      'toota sfx file mein nahi');
    assertScriptParses(out.html);
  }
});

test('332 sfx function roop sahi: asal/arrow/function-expr/export-list/alias par jhootha degraded nahi', () => {
  const body = '{ return { isMuted: () => false, setMuted() {}, play() {} }; }';
  for (const good of [
    read('src/sfx.js'),
    `export function createSfx() ${body}\n`,
    `export const createSfx = () => ({ isMuted: () => false, setMuted() {}, play() {} });\n`,
    `export const createSfx = function () ${body}\n`,
    `function f() ${body}\nexport { f as createSfx };\n`,
    `function f() ${body}\nconst createSfx = f;\nexport { createSfx };\n`,
  ]) {
    const s = runtimeSources();
    s.jsModules.sfx = good;
    const out = buildExportHtml(createDemoGame(), s);
    assert.equal(out.ok, true, JSON.stringify(good.slice(0, 40)));
    assert.deepEqual(out.degraded, [], JSON.stringify(good.slice(0, 40)));
    assertScriptParses(out.html);
  }
});

test('332 kata sfx: asli file kati / extra brace / adhoori string-template-comment degraded, mari file nahi', () => {
  const real = read('src/sfx.js');
  for (const bad of [
    real.slice(0, real.length * 0.5),
    real.slice(0, real.length * 0.7),
    real.slice(0, real.length * 0.9),
    `${real}\n}\n`,
    `${real}\nconst y = "abc\n`,
    `${real}\nconst z = \`abc\n`,
    `${real}\n/* kata comment`,
    'export function createSfx( { return ;;;\n',
  ]) {
    const s = runtimeSources();
    s.jsModules.sfx = bad;
    const out = buildExportHtml(createDemoGame(), s);
    assert.equal(out.ok, true, JSON.stringify(bad.slice(-30)));
    assert.deepEqual(out.degraded, ['sfx'], JSON.stringify(bad.slice(-30)));
    assert.ok(!out.html.includes('__kheluma_modules["sfx"]'));
    assertScriptParses(out.html);
  }
});

test('332 kata required module: fail + badSources sirf culprit, degraded daava nahi, heal par saaf', () => {
  const real = read('src/sim.js');
  for (const bad of [real.slice(0, real.length * 0.99), `${real}\n}\n`]) {
    const s = runtimeSources();
    s.jsModules.sim = bad;
    const out = buildExportHtml(createDemoGame(), s);
    assert.equal(out.ok, false, 'kata sim safal file na bane');
    assert.equal(out.html, null);
    assert.equal(out.errors[0].code, 'EXPORT_MISSING_RUNTIME');
    assert.deepEqual(out.badSources, ['sim'], 'sirf culprit cache se saaf ho');
    assert.deepEqual(degradedCodes(out), []);
  }
  const healed = buildExportHtml(createDemoGame(), runtimeSources());
  assert.equal(healed.ok, true, 'bundle cache zehreela nahi, heal saaf');
  assert.deepEqual(healed.degraded, []);
  assert.deepEqual(healed.badSources, []);
});

test('332 bundle cache kram + mutation: degraded-heal-degraded-heal, bahar ka badlaav cache na bigaade', () => {
  const degradedSrc = () => {
    const s = runtimeSources();
    s.jsModules.sfx = 'export const createSfx = null;\n';
    s.css = '/* kata .board{color:red}';
    return s;
  };
  for (let round = 0; round < 2; round++) {
    const deg = buildExportHtml(createDemoGame(), degradedSrc());
    assert.deepEqual([...deg.degraded].sort(), ['css', 'sfx']);
    assert.equal(degradedCodes(deg).length, 2, 'warning judta nahi');
    deg.degraded.length = 0;
    deg.warnings.length = 0;
    const clean = buildExportHtml(createDemoGame(), runtimeSources());
    assert.deepEqual(clean.degraded, [], 'heal par bhoot degraded nahi');
    assert.deepEqual(degradedCodes(clean), []);
    assert.ok(clean.html.includes('__kheluma_modules["sfx"]'));
  }
  // Fail ke badSources bahar se badle jaayein to cached bundle
  // ka heal-sach na mite (app wahi list cache saaf karne mein
  // istemal karta hai).
  const badCss = () => {
    const s = runtimeSources();
    s.css = '@import url("https://evil.example/x.css");';
    return s;
  };
  const fail1 = buildExportHtml(createDemoGame(), badCss());
  assert.deepEqual(fail1.badSources, ['css']);
  fail1.badSources.length = 0;
  const fail2 = buildExportHtml(createDemoGame(), badCss());
  assert.deepEqual(fail2.badSources, ['css'], 'bundle cache mutation se zehreela nahi');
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

test('332 app: null-sfx + adhoora-comment css 200 cache zehreela nahi — notice sach, dobara export heal', async () => {
  let poison = true;
  const { els, downloads, notice, restoreUrl } = bootFake(async (url) => {
    if (poison && url === 'src/sfx.js') {
      return okRes(url, 'export const createSfx = null;\n');
    }
    if (poison && url === 'styles.css') {
      return okRes(url, '/* kata header .board{color:red}');
    }
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'degraded download');
    await settle();
    assert.equal(notice.hidden, false, 'zehreela optional chup nahi');
    assert.match(notice.textContent, DEG_SFX_HI);
    assert.match(notice.textContent, DEG_CSS_HI);
    const degraded = await downloads[0].blob.text();
    assert.ok(!degraded.includes('__kheluma_modules["sfx"]'));
    assert.ok(!degraded.includes('kata header'));
    assertScriptParses(degraded);

    poison = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'healed download');
    await settle();
    const healed = await downloads[1].blob.text();
    assert.ok(healed.includes('__kheluma_modules["sfx"]'), 'awaaz wapas');
    assert.ok(healed.includes('.board{'), 'asli css wapas');
    assert.equal(notice.hidden, true, 'heal ke baad notice saaf');
    assert.equal(count('src/sfx.js'), 2, 'sfx dobara manga (cache saaf hua)');
    assert.equal(count('styles.css'), 2, 'css dobara mangi');
    assert.equal(count('src/sim.js'), 1, 'required cache se');
  } finally { restoreUrl(); }
});

test('332 app: kata sfx 200 par mari file nahi — degraded download parse ho, heal par awaaz wapas', async () => {
  let poison = true;
  const real = read('src/sfx.js');
  const { els, downloads, notice, restoreUrl } = bootFake(async (url) => {
    if (poison && url === 'src/sfx.js') {
      return okRes(url, real.slice(0, real.length * 0.6));
    }
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'degraded download');
    await settle();
    assert.equal(notice.hidden, false);
    assert.match(notice.textContent, DEG_SFX_HI);
    assert.doesNotMatch(notice.textContent, DEG_CSS_HI, 'css theek hai');
    assertScriptParses(await downloads[0].blob.text());

    poison = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'healed download');
    await settle();
    assert.ok((await downloads[1].blob.text())
      .includes('__kheluma_modules["sfx"]'));
    assert.equal(notice.hidden, true);
    assert.equal(count('src/sfx.js'), 2);
    assert.equal(count('styles.css'), 1, 'theek css cache se');
  } finally { restoreUrl(); }
});

test('332 app: kata sim 200 par fail (download nahi, notice nahi), server theek to heal, baaki cache se', async () => {
  let poison = true;
  const real = read('src/sim.js');
  const { els, downloads, notice, status, restoreUrl } = bootFake(async (url) => {
    if (poison && url === 'src/sim.js') {
      return okRes(url, real.slice(0, real.length * 0.99));
    }
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => ERR_HI.test(status()), 'kata sim error');
    await settle();
    assert.equal(downloads.length, 0, 'mari file download nahi');
    assert.equal(notice.hidden, true, 'file bani nahi to degraded notice nahi');

    poison = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'healed download');
    await settle();
    assertScriptParses(await downloads[0].blob.text());
    assert.equal(notice.hidden, true);
    assert.equal(count('src/sim.js'), 2, 'kata sim dobara manga');
    assert.equal(count('src/sfx.js'), 1, 'theek sfx cache se');
    assert.equal(count('styles.css'), 1, 'theek css cache se');
  } finally { restoreUrl(); }
});

test('332 app: khaali/BOM optional 200 cache mein nahi atakta — degraded, phir heal', async () => {
  let poison = true;
  const { els, downloads, notice, restoreUrl } = bootFake(async (url) => {
    if (poison && url === 'src/sfx.js') return okRes(url, '');
    if (poison && url === 'styles.css') return okRes(url, '\ufeff \n');
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'degraded download');
    await settle();
    assert.equal(notice.hidden, false);
    assert.match(notice.textContent, DEG_SFX_HI);
    assert.match(notice.textContent, DEG_CSS_HI);

    poison = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'healed download');
    await settle();
    assert.equal(notice.hidden, true);
    assert.equal(count('src/sfx.js'), 2);
    assert.equal(count('styles.css'), 2);
    assert.equal(count('src/sim.js'), 1, 'required cache se');
  } finally { restoreUrl(); }
});
