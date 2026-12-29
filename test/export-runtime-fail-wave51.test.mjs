// Task 316 (Wave 51): export runtime fetch fail ke aur
// kinare — Wave 50 (Task 311) ke 404/khaali fix ke aage:
// 200 HTML error page (SPA fallback/captive portal) module
// ki jagah, galat content-type, partial/comment-only
// module, optional sfx/css fail, ek module fail baaki
// cache, retry safal/self-heal, timeout/abort, do click
// ek hi load, stale runtime-fail, JSON dono haal mein.
// Probe se saabit bug (fix se pehle fail):
//   1. 200 HTML/whitespace/partial module par tooti HTML
//      file "safal" size-report ke saath download hoti thi
//      (script syntax-error / missing exports).
//   2. sfx/styles.css 404 par poora export fail hota tha,
//      jabki exporter mein dono optional/fallback hain.
//   3. Ek module fail ho to retry sab dobara fetch karta
//      tha; do click do poore load karte the.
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
const HTML_PAGE =
  '<!DOCTYPE html><html><head><title>Login</title></head>' +
  '<body>captive portal</body></html>';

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
}

// ------------------------------------------------ exporter seedha
test('316 HTML error page (200) required module ki jagah: export fail, tooti file nahi', () => {
  const s = runtimeSources();
  s.jsModules.sim = HTML_PAGE;
  const out = buildExportHtml(createDemoGame(), s);
  assert.equal(out.ok, false);
  assert.equal(out.html, null);
  assert.equal(out.errors[0].code, 'EXPORT_MISSING_RUNTIME');
  assert.match(out.errors[0].message, /sim/);
});

test('316 whitespace-only required module: export fail', () => {
  const s = runtimeSources();
  s.jsModules.renderer = '   \n\t  ';
  const out = buildExportHtml(createDemoGame(), s);
  assert.equal(out.ok, false);
  assert.equal(out.errors[0].code, 'EXPORT_MISSING_RUNTIME');
});

test('316 comment-only required module (koi export nahi): export fail', () => {
  const s = runtimeSources();
  s.jsModules.strings = '// aadha kata hua module\n';
  const out = buildExportHtml(createDemoGame(), s);
  assert.equal(out.ok, false);
  assert.equal(out.errors[0].code, 'EXPORT_MISSING_RUNTIME');
  assert.match(out.errors[0].message, /strings/);
});

test('316 partial module: import kiya export gayab ho to fail (stub sim)', () => {
  const s = runtimeSources();
  // input.js sim se createSim/stepSim/simHash import karta hai.
  s.jsModules.sim = 'export const kuchAur = 1;\n';
  const out = buildExportHtml(createDemoGame(), s);
  assert.equal(out.ok, false);
  assert.equal(out.errors[0].code, 'EXPORT_MISSING_RUNTIME');
  assert.match(out.errors[0].message, /sim\.createSim/);
});

test('316 HTML/empty/comment-only sfx: optional hai, drop karke export safal', () => {
  for (const bad of [HTML_PAGE, '', '  \n', '// kata\n']) {
    const s = runtimeSources();
    s.jsModules.sfx = bad;
    const out = buildExportHtml(createDemoGame(), s);
    assert.equal(out.ok, true, `sfx=${JSON.stringify(bad.slice(0, 20))}`);
    assert.ok(!out.html.includes('captive portal'));
    assertScriptParses(out.html);
  }
});

test('316 HTML error page css ki jagah: fallback css, export safal', () => {
  const s = runtimeSources();
  s.css = HTML_PAGE;
  const out = buildExportHtml(createDemoGame(), s);
  assert.equal(out.ok, true);
  assert.ok(!out.html.includes('captive portal'));
  assert.ok(out.html.includes('box-sizing:border-box'), 'fallback css lagi');
  assertScriptParses(out.html);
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
// fetchImpl(url) har test apna deta hai; counts ginati hai.
let fetchImpl = null;
let fetchCounts = new Map();
const okRes = (url, type) => ({
  ok: true, status: 200,
  headers: { get: (h) => (h.toLowerCase() === 'content-type'
    ? (type ?? (String(url).endsWith('.css') ? 'text/css' : 'text/javascript'))
    : null) },
  text: async () => read(String(url)),
});
const serveOk = async (url) => okRes(url);
globalThis.fetch = async (url, opts) => {
  fetchCounts.set(String(url), (fetchCounts.get(String(url)) ?? 0) + 1);
  return fetchImpl(String(url), opts);
};
function bootFake(impl = serveOk) {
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

test('316 content-type text/html 200 module par: error, download nahi, retry safal (cache zehreela nahi)', async () => {
  let bad = true;
  const { els, downloads, status, restoreUrl } = bootFake(async (url) => {
    if (bad && url === 'src/sim.js') {
      return {
        ok: true, status: 200,
        headers: { get: () => 'text/html; charset=utf-8' },
        text: async () => HTML_PAGE,
      };
    }
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => ERR_HI.test(status()), 'html-type error status');
    assert.equal(downloads.length, 0);
    bad = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'retry download');
    assert.match(status(), SIZE_HI);
    assertScriptParses(await downloads[0].blob.text());
  } finally { restoreUrl(); }
});

test('316 content-type application/json error body module par: error, download nahi', async () => {
  const { els, downloads, status, restoreUrl } = bootFake(async (url) => {
    if (url.endsWith('.js')) {
      return {
        ok: true, status: 200,
        headers: { get: () => 'application/json' },
        text: async () => '{"error":"not found"}',
      };
    }
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => ERR_HI.test(status()), 'json-type error status');
    assert.equal(downloads.length, 0);
  } finally { restoreUrl(); }
});

test('316 sfx 404 sirf: export safal degraded (awaaz nahi), phir self-heal sirf sfx refetch', async () => {
  let sfxDown = true;
  const { els, downloads, status, restoreUrl } = bootFake(async (url) => {
    if (sfxDown && url === 'src/sfx.js') {
      return { ok: false, status: 404, headers: { get: () => 'text/html' },
        text: async () => 'Not Found' };
    }
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'degraded download');
    assert.match(status(), SIZE_HI);
    const degraded = await downloads[0].blob.text();
    assertScriptParses(degraded);
    assert.ok(!degraded.includes('__kheluma_modules["sfx"]'), 'sfx module file mein nahi');
    sfxDown = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'self-heal download');
    const healed = await downloads[1].blob.text();
    assert.ok(healed.includes('__kheluma_modules["sfx"]'), 'sfx wapas file mein');
    assert.equal(count('src/sfx.js'), 2, 'sfx dobara manga gaya');
    assert.equal(count('src/sim.js'), 1, 'required cache se, refetch nahi');
    assert.equal(count('styles.css'), 1, 'css cache se');
  } finally { restoreUrl(); }
});

test('316 styles.css 404 sirf: fallback css ke saath export safal', async () => {
  const { els, downloads, status, restoreUrl } = bootFake(async (url) => {
    if (url === 'styles.css') {
      return { ok: false, status: 404, headers: { get: () => 'text/html' },
        text: async () => HTML_PAGE };
    }
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'css-degraded download');
    assert.match(status(), SIZE_HI);
    const html = await downloads[0].blob.text();
    assert.ok(html.includes('box-sizing:border-box'), 'fallback css');
    assert.ok(!html.includes('captive portal'));
    assertScriptParses(html);
  } finally { restoreUrl(); }
});

test('316 ek required module fail: baaki cache, retry sirf bacha hua fetch kare', async () => {
  let simDown = true;
  const { els, downloads, status, restoreUrl } = bootFake(async (url) => {
    if (simDown && url === 'src/sim.js') throw new Error('net down');
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => ERR_HI.test(status()), 'sim fail error');
    assert.equal(downloads.length, 0);
    simDown = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'retry download');
    assert.match(status(), SIZE_HI);
    for (const done of ['signboard', 'rules', 'schema']) {
      assert.equal(count(`src/${done}.js`), 1, `${done} cache se`);
    }
    assert.equal(count('src/sim.js'), 2, 'sim dobara manga');
    assertScriptParses(await downloads[0].blob.text());
  } finally { restoreUrl(); }
});

test('316 res.text() beech mein toote (partial body): error, retry safal', async () => {
  let cut = true;
  const { els, downloads, status, restoreUrl } = bootFake(async (url) => {
    if (cut && url === 'src/renderer.js') {
      return { ok: true, status: 200,
        headers: { get: () => 'text/javascript' },
        text: async () => { throw new Error('body cut'); } };
    }
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => ERR_HI.test(status()), 'partial body error');
    assert.equal(downloads.length, 0);
    cut = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'retry download');
    assert.equal(count('src/sim.js'), 1, 'pehle wale cache se');
    assertScriptParses(await downloads[0].blob.text());
  } finally { restoreUrl(); }
});

test('316 abort/timeout rejection: error, download nahi, retry safal; signal wiring pin', async () => {
  let abort = true;
  const { els, downloads, status, restoreUrl } = bootFake(async (url) => {
    if (abort) {
      const e = new Error('timed out');
      e.name = 'TimeoutError';
      throw e;
    }
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => ERR_HI.test(status()), 'abort error status');
    assert.equal(downloads.length, 0);
    abort = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'retry download');
    assert.match(status(), SIZE_HI);
  } finally { restoreUrl(); }
  // Asal hang par timeout lage: fetch ko abort signal jaata hai.
  assert.match(read('src/app.js'), /AbortSignal\?\.timeout\?\.\(30000\)/,
    'runtime fetch 30s timeout signal ke saath');
});

test('316 do click ek saath pending: ek hi runtime load, dono download', async () => {
  let release;
  const gateP = new Promise((r) => { release = r; });
  const { els, downloads, status, restoreUrl } = bootFake(async (url) => {
    await gateP;
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    els.get('export-html').click();
    await settle(30);
    release();
    await waitFor(() => downloads.length === 2, 'dono download');
    await settle();
    assert.match(status(), SIZE_HI);
    for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
      assert.equal(count(`src/${name}.js`), 1, `${name} ek baar fetch`);
    }
    assert.equal(count('styles.css'), 1);
  } finally { restoreUrl(); }
});

test('316 poora safal export ke baad doosra export: zero fetch (cache)', async () => {
  const { els, downloads, restoreUrl } = bootFake();
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'pehla download');
    const total1 = [...fetchCounts.values()].reduce((a, b) => a + b, 0);
    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'doosra download');
    const total2 = [...fetchCounts.values()].reduce((a, b) => a + b, 0);
    assert.equal(total2, total1, 'doosre export mein koi fetch nahi');
  } finally { restoreUrl(); }
});

test('316 stale runtime-fail: JSON safal ke baad der wala HTML fail notice/status na kuchle', async () => {
  let release;
  const gateP = new Promise((r) => { release = r; });
  const { els, downloads, notice, status, restoreUrl } = bootFake(async () => {
    await gateP;
    throw new Error('net down');
  });
  try {
    await settle();
    els.get('export-html').click(); // pending, der se fail hoga
    await settle(30);
    els.get('export').click(); // JSON safal, aakhiri click
    await waitFor(() => downloads.length === 1, 'JSON download');
    const statusAfterJson = status();
    const noticeHidden = notice.hidden;
    release();
    await settle(80);
    assert.equal(downloads.length, 1, 'stale fail par HTML download nahi');
    assert.equal(status(), statusAfterJson, 'stale fail status na badle');
    assert.equal(notice.hidden, noticeHidden, 'stale fail notice na badle');
  } finally { restoreUrl(); }
});

test('316 JSON dono haal mein: HTML fetch atka ho tab bhi, runtime fail ke baad bhi', async () => {
  let mode = 'hang';
  let release;
  const gateP = new Promise((r) => { release = r; });
  const { els, downloads, status, restoreUrl } = bootFake(async (url) => {
    if (mode === 'hang') await gateP;
    if (mode === 'fail') throw new Error('net down');
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click(); // atka hua
    await settle(30);
    els.get('export').click(); // JSON runtime fetch nahi maangta
    await waitFor(() => downloads.length === 1, 'JSON download atke HTML ke beech');
    assert.ok(downloads[0].name.endsWith('.json'));
    mode = 'fail';
    release();
    await settle(80);
    els.get('export-html').click(); // ab runtime fail (aakhiri click)
    await waitFor(() => ERR_HI.test(status()), 'runtime fail error');
    els.get('export').click(); // escape hatch: JSON phir bhi
    await waitFor(() => downloads.length === 2, 'fail ke baad JSON download');
    assert.ok(downloads[1].name.endsWith('.json'));
  } finally { restoreUrl(); }
});
