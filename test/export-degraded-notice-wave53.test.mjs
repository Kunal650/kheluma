// Task 326 (Wave 53): degraded notice ke aur kinare —
// bhasha badalna notice khule hue / pending ke dauraan,
// heal ke baad purani warning (bhoot), do degraded ek
// saath (concurrent + duplicate warning), stale degraded
// completion naye game par, JSON vs HTML notice switching,
// aria-live duplicate ghoshna. Wave 52 (Task 321) ke
// upar jaanch; wahan ke pin dobara nahi dohraaye.
// Jaanch mein mila asal bug: external-ref wali css (ya
// toota required module) 200 par cache mein atak jaata
// tha — export fail, par cache kabhi khaali nahi, isliye
// server theek hone par bhi self-heal kabhi nahi (retry
// wahi zehreela source istemal karta tha). Fix:
// exporter fail par badSources deta hai, app wahi cached
// source (identity jaanch ke saath) khaali kar deta hai.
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
const ERR_EXT_HI = /इंटरनेट के बिना नहीं चलेगी, इसलिए रोकी गई/;
const SIZE_HI = /फ़ाइल का आकार/;
const DEG_SFX_HI = /आवाज़ नहीं है/;
const DEG_CSS_HI = /असली स्टाइल नहीं मिली/;
const KATA_HI = /1 बोर्ड का संदेश बहुत लंबा था/;
const times = (text, re) => (text.match(new RegExp(re.source, 'g')) ?? []).length;

function runtimeSources() {
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = read(`src/${name}.js`);
  }
  return { css: read('styles.css'), jsModules };
}

// ------------------------------------------------ formatter/exporter
test('326 formatter: duplicate/mixed warning par har hissa ek hi baar, ajnabi code chup', () => {
  const dup = [
    { code: 'EXPORT_DEGRADED_CSS', path: 'css' },
    'css',
    { code: 'EXPORT_DEGRADED_SFX', path: 'sfx' },
    'sfx',
    { code: 'EXPORT_DEGRADED_SFX', path: 'sfx' },
    { code: 'EXPORT_OVER_CAP', path: '' },
    null, {},
  ];
  const hi = formatExportDegradedNotice(dup, 'hi');
  assert.equal(times(hi, DEG_SFX_HI), 1, 'awaaz wala hissa ek baar');
  assert.equal(times(hi, DEG_CSS_HI), 1, 'style wala hissa ek baar');
  assert.ok(hi.indexOf('आवाज़') < hi.indexOf('स्टाइल'),
    'input ulta ho tab bhi kram sthir');
  // Case alag / ajnabi degraded code: daava nahi (sach sirf pakke code par).
  for (const bad of [
    [{ code: 'export_degraded_sfx' }], ['SFX'],
    [{ code: 'EXPORT_DEGRADED_AUDIO' }], [{ code: 'EXPORT_DEGRADED_' }],
  ]) {
    assert.equal(formatExportDegradedNotice(bad, 'hi'), null, JSON.stringify(bad));
  }
});

test('326 exporter BUG pin: external css / toota required fail par badSources sach, warning jhooth nahi', () => {
  const cases = [
    ['css @import akela', (s) => { s.css = '@import url("https://evil.example/x.css");'; }, ['css']],
    ['css rule+@import', (s) => { s.css = '.a{color:red} @import url("https://evil.example/x.css");'; }, ['css']],
    ['css rule+url bg', (s) => { s.css = '.a{background:url(https://evil.example/x.png)}'; }, ['css']],
    ['sim external', (s) => { s.jsModules.sim += '\nfetch("https://evil.example");'; }, ['sim']],
    ['sim export gayab', (s) => { s.jsModules.sim = 'export const kuch = 1;\n'; }, null], // sim + importers
  ];
  for (const [label, mut, want] of cases) {
    const s = runtimeSources();
    mut(s);
    const out = buildExportHtml(createDemoGame(), s);
    assert.equal(out.ok, false, label);
    assert.equal(out.html, null, label);
    assert.deepEqual(
      out.warnings.filter((w) => w.code.startsWith('EXPORT_DEGRADED')), [],
      `${label}: file bani nahi to degraded warning nahi`);
    assert.ok(Array.isArray(out.badSources), `${label}: badSources list`);
    if (want) assert.deepEqual([...out.badSources].sort(), want, label);
    else assert.ok(out.badSources.includes('sim'), `${label}: sim badSources mein`);
  }
  // Saaf / validation fail / required gayab: badSources khaali
  // (cache zehreela nahi, khaali karna bekaar refetch hoga).
  const clean = buildExportHtml(createDemoGame(), runtimeSources());
  assert.equal(clean.ok, true);
  assert.deepEqual(clean.badSources, []);
  const badGame = createDemoGame();
  badGame.entities = badGame.entities.filter((e) => e.type !== 'start');
  const invalid = buildExportHtml(badGame, runtimeSources());
  assert.equal(invalid.ok, false);
  assert.deepEqual(invalid.badSources, [], 'game ki galti par source bad nahi');
  const s2 = runtimeSources();
  delete s2.jsModules.sim;
  const missing = buildExportHtml(createDemoGame(), s2);
  assert.equal(missing.ok, false);
  assert.deepEqual(missing.badSources, [], 'gayab module cache mein hai hi nahi');
  const s3 = runtimeSources();
  s3.css = `.a{color:red}${' '.repeat(8 * 1024 * 1024)}`;
  const huge = buildExportHtml(createDemoGame(), s3);
  assert.equal(huge.ok, false);
  assert.ok(huge.badSources.includes('css'),
    'badi zehreeli css cache mein atke nahi');
});

// ------------------------------------------------ fake-DOM boot
class El {
  constructor(id = '') {
    this.id = id; this.listeners = {}; this.children = []; this.style = {};
    this.dataset = {}; this.value = '';
    this.width = 1024; this.height = 448;
    this.clientLeft = 0; this.clientTop = 0;
    this.clientWidth = 1024; this.clientHeight = 448;
    this.classList = { add() {}, remove() {}, toggle: (n, f) => !!f, contains: () => false };
    this._text = ''; this._html = ''; this._hidden = false;
    this.textWrites = []; this.htmlWrites = []; this.attrs = {};
    this.events = []; // sirf export-notice ke hidden/text kram ke liye
    this._dismiss = null;
  }
  get hidden() { return this._hidden; }
  set hidden(v) {
    this._hidden = !!v;
    if (this.id === 'export-notice') this.events.push(['hidden', this._hidden]);
  }
  get textContent() { return this._text; }
  set textContent(v) {
    this.textWrites.push(String(v)); this._text = String(v);
    if (this.id === 'export-notice') this.events.push(['text', this._text]);
  }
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
    setLang: (v) => { const l = els.get('lang'); l.value = v; l.fire('change', {}); },
    restoreUrl: () => {
      URL.createObjectURL = realCreate;
      URL.revokeObjectURL = realRevoke;
    },
  };
}
const count = (url) => fetchCounts.get(url) ?? 0;
const setBoard = (app, text) => {
  app.editor.game.entities.find((e) => e.type === 'signboard').props = { text };
};
function makeGate() {
  let release;
  const p = new Promise((r) => { release = r; });
  return { wait: () => p, release };
}

// ------------------------------------------------ zehreela cache heal
test('326 app BUG: @import css cache zehreela nahi — fail, server theek, retry heal', async () => {
  let poison = true;
  const { els, downloads, notice, status, restoreUrl } = bootFake(async (url) => {
    if (poison && url === 'styles.css') {
      return okRes(url, '.a{color:red} @import url("https://evil.example/x.css");');
    }
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => ERR_EXT_HI.test(status()), 'external css fail error');
    await settle();
    assert.equal(downloads.length, 0, 'external css file mein nahi gayi');
    assert.equal(notice.hidden, true, 'file bani nahi to degraded notice nahi');
    assert.equal(notice.textContent, '');

    poison = false; // server theek ho gaya
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'retry heal download');
    await settle();
    const healed = await downloads[0].blob.text();
    assert.ok(healed.includes('.board{'), 'asli css wapas');
    assert.ok(!healed.includes('evil.example'), 'external css andar nahi');
    assert.equal(notice.hidden, true, 'heal ke baad notice saaf');
    assert.match(status(), SIZE_HI);
    assert.equal(count('styles.css'), 2, 'zehreeli css dobara mangi');
    assert.equal(count('src/sfx.js'), 1, 'theek sfx cache se (surgical clear)');
    assert.equal(count('src/sim.js'), 1, 'theek required cache se');
  } finally { restoreUrl(); }
});

test('326 app BUG: toota required module cache zehreela nahi — heal par degraded sach', async () => {
  let simPoison = true;
  const { els, downloads, notice, status, restoreUrl } = bootFake(async (url) => {
    if (simPoison && url === 'src/sim.js') return okRes(url, 'export const kuch = 1;\n');
    if (url === 'src/sfx.js') return notFound(); // awaaz hamesha down
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => ERR_HI.test(status()), 'toota sim fail');
    await settle();
    assert.equal(downloads.length, 0);
    assert.equal(notice.hidden, true, 'fail par degraded daava nahi');

    simPoison = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'heal+degraded download');
    await settle();
    assert.equal(notice.hidden, false);
    assert.match(notice.textContent, DEG_SFX_HI, 'sfx degraded sach');
    assert.doesNotMatch(notice.textContent, DEG_CSS_HI, 'css theek thi');
    assert.equal(count('src/sim.js'), 2, 'zehreela sim dobara manga');
    assert.equal(count('src/input.js'), 2,
      'unresolved mein galti importer/dep dono ki ho sakti hai, dono saaf');
    assert.equal(count('styles.css'), 1, 'theek css cache se');
  } finally { restoreUrl(); }
});

test('326 app: stale zehreela fail JSON board notice na kuchle, phir fresh heal', async () => {
  const gate = makeGate();
  let poison = true;
  const { app, els, downloads, notice, status, restoreUrl } = bootFake(async (url) => {
    await gate.wait();
    if (poison && url === 'styles.css') {
      return okRes(url, '.a{color:red} @import url("https://evil.example/x.css");');
    }
    return okRes(url);
  });
  try {
    await settle();
    setBoard(app, 'a'.repeat(300));
    els.get('export-html').click(); // pending, zehreeli css aayegi
    await settle(30);
    els.get('export').click(); // JSON kata safal, aakhiri click
    await waitFor(() => downloads.length === 1, 'JSON download');
    await settle();
    assert.match(notice.textContent, KATA_HI);
    const statusAfterJson = status();
    const writesAfterJson = notice.textWrites.length;

    gate.release();
    await settle(120);
    assert.equal(downloads.length, 1, 'stale fail par file nahi');
    assert.match(notice.textContent, KATA_HI, 'stale fail board notice na mitaye');
    assert.doesNotMatch(notice.textContent, DEG_CSS_HI);
    assert.equal(status(), statusAfterJson, 'stale fail status na kuchle');
    assert.equal(notice.textWrites.length, writesAfterJson, 'duplicate write nahi');

    poison = false;
    setBoard(app, 'chhota');
    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'fresh heal download');
    await settle();
    assert.equal(notice.hidden, true, 'fresh saaf export notice saaf kare');
    assert.equal(count('styles.css'), 2, 'stale fail ne bhi zehreela cache saaf kiya');
  } finally { restoreUrl(); }
});

// ------------------------------------------------ bhasha kinare
test('326 app: dono degraded + kata board, bhasha cycle mein har sach ek baar', async () => {
  const { app, els, downloads, notice, setLang, restoreUrl } = bootFake(async (url) => {
    if (url === 'src/sfx.js' || url === 'styles.css') return notFound();
    return okRes(url);
  });
  try {
    await settle();
    setBoard(app, 'a'.repeat(300));
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'degraded+kata download');
    await settle();
    assert.equal(times(notice.textContent, KATA_HI), 1);
    assert.equal(times(notice.textContent, DEG_SFX_HI), 1);
    assert.equal(times(notice.textContent, DEG_CSS_HI), 1);
    assert.equal(notice.children.length, 0, 'ek hi text node, tukde nahi judte');

    const seen = [notice.textContent];
    for (const [lang, attr, sfxRe, cssRe, kataRe] of [
      ['en', 'en', /no sound/i, /real style/i, /1 board's message was too long/i],
      ['hinglish', 'hi-Latn', /awaaz nahi hai/i, /asli style nahi mili/i, /1 board ka sandesh bahut lamba tha/i],
      ['hi', 'hi', DEG_SFX_HI, DEG_CSS_HI, KATA_HI],
    ]) {
      setLang(lang);
      await settle();
      assert.equal(notice.hidden, false, `${lang}: notice khula rahe`);
      assert.equal(notice.getAttribute('lang'), attr, `${lang}: lang attribute`);
      assert.equal(times(notice.textContent, sfxRe), 1, `${lang}: sfx ek baar`);
      assert.equal(times(notice.textContent, cssRe), 1, `${lang}: css ek baar`);
      assert.equal(times(notice.textContent, kataRe), 1, `${lang}: board ek baar`);
      seen.push(notice.textContent);
    }
    assert.equal(seen[3], seen[0], 'hi par wapas wahi boli, badha hua text nahi');

    // Wahi bhasha dobara chunna: aria-live duplicate ghoshna nahi.
    const writes = notice.textWrites.length;
    setLang('hi');
    await settle();
    assert.equal(notice.textWrites.length, writes, 'same-lang par notice write nahi');
    // Ajnabi bhasha value: Hindi-first fallback, notice sach bana rahe.
    setLang('xx');
    await settle();
    assert.match(notice.textContent, DEG_SFX_HI);
    assert.equal(notice.getAttribute('lang'), 'hi');
  } finally { restoreUrl(); }
});

test('326 app: degraded pending ke dauraan bhasha badle to notice nayi boli, file click wali', async () => {
  const gate = makeGate();
  const { els, downloads, notice, status, setLang, restoreUrl } = bootFake(async (url) => {
    await gate.wait();
    if (url === 'src/sfx.js') return notFound();
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click(); // hi mein click
    await settle(30);
    setLang('en');
    await settle();
    assert.equal(notice.hidden, true, 'pending mein notice pehle se nahi');
    gate.release();
    await waitFor(() => downloads.length === 1, 'degraded download');
    await settle();
    assert.match(notice.textContent, /no sound/i, 'notice maujooda (en) boli mein');
    assert.equal(notice.getAttribute('lang'), 'en');
    assert.match(status(), /File size/, 'status bhi en');
    const html = await downloads[0].blob.text();
    assert.match(html, /<html lang="hi">/, 'file click wali bhasha (hi) ki');
    setLang('hinglish');
    await settle();
    assert.match(notice.textContent, /awaaz nahi hai/i);
    assert.equal(notice.getAttribute('lang'), 'hi-Latn');
  } finally { restoreUrl(); }
});

// ------------------------------------------------ heal / bhoot
test('326 app: ulta partial heal (css theek, sfx down) + bhasha, phir poora heal bhoot nahi', async () => {
  let cssDown = true;
  let sfxDown = true;
  const { els, downloads, notice, setLang, restoreUrl } = bootFake(async (url) => {
    if (cssDown && url === 'styles.css') return notFound();
    if (sfxDown && url === 'src/sfx.js') return notFound();
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'dono degraded');
    await settle();
    assert.match(notice.textContent, DEG_SFX_HI);
    assert.match(notice.textContent, DEG_CSS_HI);

    cssDown = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'css heal, sfx degraded');
    await settle();
    assert.match(notice.textContent, DEG_SFX_HI);
    assert.doesNotMatch(notice.textContent, DEG_CSS_HI, 'css wapas to uska daava nahi');
    setLang('en');
    await settle();
    assert.match(notice.textContent, /no sound/i);
    assert.doesNotMatch(notice.textContent, /real style/i, 'en mein bhi css bhoot nahi');

    sfxDown = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 3, 'poora heal');
    await settle();
    assert.equal(notice.hidden, true);
    for (const lang of ['hinglish', 'hi', 'en']) {
      setLang(lang);
      await settle();
      assert.equal(notice.hidden, true, `${lang}: heal ke baad bhoot nahi`);
      assert.equal(notice.textContent, '');
    }
    // Server phir down ho jaye tab bhi cache wali file sach mein
    // poori hai — jhootha degraded notice nahi, refetch bhi nahi.
    cssDown = true; sfxDown = true;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 4, 'cache se saaf download');
    await settle();
    assert.equal(notice.hidden, true);
    assert.ok((await downloads[3].blob.text()).includes('__kheluma_modules["sfx"]'));
    assert.equal(count('src/sfx.js'), 3, 'healed sfx refetch nahi');
    assert.equal(count('styles.css'), 2, 'healed css refetch nahi');
  } finally { restoreUrl(); }
});

test('326 app: heal ke baad JSON kata — sirf board sach, degraded kisi bhasha mein wapas nahi', async () => {
  let sfxDown = true;
  const { app, els, downloads, notice, setLang, restoreUrl } = bootFake(async (url) => {
    if (sfxDown && url === 'src/sfx.js') return notFound();
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'degraded download');
    await settle();
    assert.match(notice.textContent, DEG_SFX_HI);
    sfxDown = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'healed download');
    await settle();
    assert.equal(notice.hidden, true);

    setBoard(app, 'a'.repeat(300));
    els.get('export').click(); // JSON kata
    await settle();
    assert.match(notice.textContent, KATA_HI);
    assert.doesNotMatch(notice.textContent, DEG_SFX_HI);
    setLang('en');
    await settle();
    assert.match(notice.textContent, /1 board's message was too long/i);
    assert.doesNotMatch(notice.textContent, /no sound/i, 'purani degraded warning bhoot nahi');
  } finally { restoreUrl(); }
});

// ------------------------------------------------ JSON vs HTML
test('326 app: JSON pehle (optional down par bhi saaf, fetch nahi), HTML degraded, JSON saaf, HTML phir degraded', async () => {
  const { els, downloads, notice, setLang, restoreUrl } = bootFake(async (url) => {
    if (url === 'src/sfx.js' || url === 'styles.css') return notFound();
    return okRes(url);
  });
  try {
    await settle();
    els.get('export').click(); // JSON: runtime chahiye hi nahi
    await settle();
    assert.equal(downloads.length, 1);
    assert.ok(downloads[0].name.endsWith('.json'));
    assert.equal(notice.hidden, true, 'JSON par degraded daava nahi');
    assert.equal(count('src/sfx.js'), 0, 'JSON ne sfx manga hi nahi');
    assert.equal(count('styles.css'), 0, 'JSON ne css mangi hi nahi');

    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'degraded HTML');
    await settle();
    assert.match(notice.textContent, DEG_SFX_HI);
    assert.match(notice.textContent, DEG_CSS_HI);
    const degradedText = notice.textContent;
    const writesAfterDegraded = notice.textWrites
      .filter((t) => t === degradedText).length;

    els.get('export').click(); // JSON saaf: aakhiri click ka sach
    await settle();
    assert.equal(notice.hidden, true);
    setLang('en');
    await settle();
    assert.equal(notice.hidden, true, 'JSON ke baad bhasha badalne par bhoot nahi');
    setLang('hi');
    await settle();

    els.get('export-html').click(); // sfx/css ab bhi down: asal degraded phir
    await waitFor(() => downloads.length === 4, 'phir degraded HTML');
    await settle();
    assert.equal(notice.textContent, degradedText, 'wahi sach phir');
    assert.equal(
      notice.textWrites.filter((t) => t === degradedText).length,
      writesAfterDegraded + 1,
      'saaf hone ke baad wahi text phir likha gaya (ghoshna zaroori)');
  } finally { restoreUrl(); }
});

test('326 app: JSON kata <-> HTML degraded switching, notice judta nahi badalta hai', async () => {
  const { app, els, downloads, notice, restoreUrl } = bootFake(async (url) => {
    if (url === 'src/sfx.js') return notFound();
    return okRes(url);
  });
  try {
    await settle();
    setBoard(app, 'a'.repeat(300));
    els.get('export').click(); // JSON kata
    await settle();
    assert.match(notice.textContent, KATA_HI);
    assert.doesNotMatch(notice.textContent, DEG_SFX_HI);

    setBoard(app, 'chhota');
    els.get('export-html').click(); // HTML degraded, board saaf
    await waitFor(() => downloads.length === 2, 'degraded HTML');
    await settle();
    assert.match(notice.textContent, DEG_SFX_HI);
    assert.doesNotMatch(notice.textContent, KATA_HI, 'purana board sach atka nahi');
    assert.equal(times(notice.textContent, DEG_SFX_HI), 1);

    setBoard(app, 'b'.repeat(300));
    els.get('export').click(); // JSON kata phir
    await settle();
    assert.match(notice.textContent, KATA_HI);
    assert.doesNotMatch(notice.textContent, DEG_SFX_HI, 'degraded atka nahi');
    assert.equal(times(notice.textContent, KATA_HI), 1);
  } finally { restoreUrl(); }
});

// ------------------------------------------------ do ek saath / aria
test('326 app: do degraded click ek saath — do download, notice ek hi write', async () => {
  const gate = makeGate();
  const { els, downloads, notice, status, restoreUrl } = bootFake(async (url) => {
    await gate.wait();
    if (url === 'src/sfx.js' || url === 'styles.css') return notFound();
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    els.get('export-html').click(); // turant doosra click, load shared
    await settle(30);
    gate.release();
    await waitFor(() => downloads.length === 2, 'dono download');
    await settle(80);
    for (const d of downloads) {
      assert.ok(d.name.endsWith('.html'));
      assert.ok(!(await d.blob.text()).includes('__kheluma_modules["sfx"]'),
        'dono file degraded sach');
    }
    assert.equal(notice.hidden, false);
    assert.match(notice.textContent, DEG_SFX_HI);
    assert.match(notice.textContent, DEG_CSS_HI);
    assert.equal(
      notice.textWrites.filter((t) => t === notice.textContent).length, 1,
      'aria-live duplicate ghoshna nahi (ek write)');
    assert.match(status(), SIZE_HI);
    assert.equal(count('src/sfx.js'), 1, 'shared load: sfx ek baar manga');
    assert.equal(count('styles.css'), 1, 'shared load: css ek baar mangi');
  } finally { restoreUrl(); }
});

test('326 app: wahi degraded dobara export — duplicate write nahi; board kata judne par ek naya write', async () => {
  const { app, els, downloads, notice, restoreUrl } = bootFake(async (url) => {
    if (url === 'src/sfx.js') return notFound();
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'pehla degraded');
    await settle();
    const text1 = notice.textContent;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'doosra wahi degraded');
    await settle();
    assert.equal(notice.textContent, text1);
    assert.equal(notice.textWrites.filter((t) => t === text1).length, 1,
      'wahi warning dobara ghoshit nahi');

    setBoard(app, 'a'.repeat(300));
    els.get('export-html').click();
    await waitFor(() => downloads.length === 3, 'degraded+kata');
    await settle();
    assert.notEqual(notice.textContent, text1, 'naya sach naya text');
    assert.equal(times(notice.textContent, KATA_HI), 1);
    assert.equal(times(notice.textContent, DEG_SFX_HI), 1);
    assert.equal(
      notice.textWrites.filter((t) => t === notice.textContent).length, 1,
      'naya text ek hi baar likha');
  } finally { restoreUrl(); }
});

test('326 aria kram: pehle dikhao phir likho (ghoshna), saaf par chhupao; sthir role=status pin', async () => {
  let sfxDown = true;
  const { els, downloads, notice, restoreUrl } = bootFake(async (url) => {
    if (sfxDown && url === 'src/sfx.js') return notFound();
    return okRes(url);
  });
  try {
    await settle();
    notice.events.length = 0;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'degraded download');
    await settle();
    const show = notice.events.filter(
      ([k, v]) => k === 'text' ? v !== '' : v === false);
    assert.deepEqual(show.map(([k]) => k), ['hidden', 'text'],
      'hidden=false pehle, text baad mein — live region ghoshna kare');

    notice.events.length = 0;
    sfxDown = false;
    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'healed download');
    await settle();
    assert.equal(notice.hidden, true);
    assert.equal(notice.textContent, '');
    const hide = notice.events.filter(([k]) => k === 'hidden' || k === 'text');
    assert.ok(hide.length >= 1 && hide[0][0] === 'hidden',
      'saaf karte waqt pehle chhupao');
    const html = read('index.html');
    assert.match(html,
      /id="export-notice"[^>]*role="status"[^>]*aria-live="polite"[^>]*hidden/,
      'sthir live region, shuru mein chhupa');
  } finally { restoreUrl(); }
});

// ------------------------------------------------ stale / naya game
test('326 app: stale degraded + import adopt + naye game ka JSON kata — degraded ghuse nahi', async () => {
  const gate = makeGate();
  const { app, els, downloads, notice, status, setLang, restoreUrl } = bootFake(async (url) => {
    await gate.wait();
    if (url === 'src/sfx.js' || url === 'styles.css') return notFound();
    return okRes(url);
  });
  try {
    await settle();
    const oldName = app.editor.game.name;
    els.get('export-html').click(); // pending degraded, purana game
    await settle(30);
    const imported = JSON.parse(JSON.stringify(app.editor.game));
    imported.name = 'Naya Import Game';
    const text = JSON.stringify(imported);
    const input = els.get('import-file');
    input.files = [{ size: text.length, text: async () => text }];
    input.fire('change', {});
    await waitFor(() => app.editor.game.name === 'Naya Import Game', 'import adopt');
    await settle();
    assert.equal(notice.hidden, true, 'adopt par purana notice saaf');

    setBoard(app, 'c'.repeat(300)); // import cap ke baad kata board
    els.get('export').click(); // naye game ka JSON kata
    await settle();
    assert.match(notice.textContent, KATA_HI);
    assert.doesNotMatch(notice.textContent, DEG_SFX_HI);
    const statusAfterJson = status();
    const writesAfterJson = notice.textWrites.length;

    gate.release(); // stale degraded completion
    await waitFor(() => downloads.length === 2, 'stale degraded download phir bhi');
    await settle(80);
    const staleHtml = await downloads[1].blob.text();
    assert.ok(staleHtml.includes(oldName), 'stale file click wale (purane) game ki');
    assert.ok(!staleHtml.includes('__kheluma_modules["sfx"]'), 'stale file degraded sach');
    assert.match(notice.textContent, KATA_HI, 'naye game ka board notice bana rahe');
    assert.doesNotMatch(notice.textContent, DEG_SFX_HI, 'stale degraded naye game par nahi');
    assert.doesNotMatch(notice.textContent, DEG_CSS_HI);
    assert.equal(status(), statusAfterJson, 'stale status na kuchle');
    assert.equal(notice.textWrites.length, writesAfterJson, 'stale write nahi');

    setLang('en');
    await settle();
    assert.match(notice.textContent, /1 board's message was too long/i);
    assert.doesNotMatch(notice.textContent, /no sound/i, 'bhasha badalne par bhi bhoot nahi');

    // Taaza export naye game ka: degraded sach ab dikhe (board kata bhi).
    setLang('hi');
    await settle();
    els.get('export-html').click();
    await waitFor(() => downloads.length === 3, 'taaza degraded download');
    await settle();
    assert.match(notice.textContent, DEG_SFX_HI);
    assert.match(notice.textContent, DEG_CSS_HI);
    assert.match(notice.textContent, KATA_HI);
    assert.ok((await downloads[2].blob.text()).includes('Naya Import Game'));
  } finally { restoreUrl(); }
});

test('326 app: degraded notice khula + import adopt (bina pending) — turant saaf, bhoot nahi', async () => {
  const { app, els, downloads, notice, setLang, restoreUrl } = bootFake(async (url) => {
    if (url === 'src/sfx.js') return notFound();
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'degraded download');
    await settle();
    assert.match(notice.textContent, DEG_SFX_HI);

    const imported = JSON.parse(JSON.stringify(app.editor.game));
    imported.name = 'Adopt Wala';
    const text = JSON.stringify(imported);
    const input = els.get('import-file');
    input.files = [{ size: text.length, text: async () => text }];
    input.fire('change', {});
    await waitFor(() => app.editor.game.name === 'Adopt Wala', 'import adopt');
    await settle();
    assert.equal(notice.hidden, true, 'naye game par purani degraded warning nahi');
    assert.equal(notice.textContent, '');
    for (const lang of ['en', 'hinglish', 'hi']) {
      setLang(lang);
      await settle();
      assert.equal(notice.hidden, true, `${lang}: bhoot nahi`);
    }
    els.get('export-html').click(); // naye game ka asal degraded
    await waitFor(() => downloads.length === 2, 'naye game degraded');
    await settle();
    assert.match(notice.textContent, DEG_SFX_HI);
    assert.ok((await downloads[1].blob.text()).includes('Adopt Wala'));
  } finally { restoreUrl(); }
});

test('326 app: degraded khula + validation fail — notice saaf, cache zehreela nahi, recovery degraded', async () => {
  const { app, els, downloads, notice, status, restoreUrl } = bootFake(async (url) => {
    if (url === 'src/sfx.js') return notFound();
    return okRes(url);
  });
  try {
    await settle();
    els.get('export-html').click();
    await waitFor(() => downloads.length === 1, 'degraded download');
    await settle();
    assert.match(notice.textContent, DEG_SFX_HI);
    const simFetches = count('src/sim.js');

    const start = app.editor.game.entities.find((e) => e.type === 'start');
    app.editor.game.entities = app.editor.game.entities.filter((e) => e !== start);
    els.get('export-html').click();
    await settle(120);
    assert.equal(downloads.length, 1, 'validation fail par file nahi');
    assert.equal(notice.hidden, true, 'file bani nahi to purana notice saaf');
    assert.doesNotMatch(status(), SIZE_HI, 'status error sach bole');

    app.editor.game.entities.push(start);
    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'recovery degraded download');
    await settle();
    assert.match(notice.textContent, DEG_SFX_HI, 'recovery par degraded sach wapas');
    assert.equal(count('src/sim.js'), simFetches,
      'validation fail ne theek cache khaali nahi kiya');
  } finally { restoreUrl(); }
});
