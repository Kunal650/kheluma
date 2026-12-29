// Task 306 (Wave 49): export notice ke kinare — asal app
// fake-DOM mein boot karke. Wave 48 (Task 301) ne notice
// banaya tha; yahan jaanch hai: notice har export raaste
// (HTML/JSON) par, bhasha badalne par, doosra export purana
// notice saaf kare, bina warning ke notice khaali rahe,
// aria-live ghoshna duplicate na ho.
// Do asal bug mile aur fix hue (probe se saabit, fix se
// pehle ye test fail the):
//   1. HTML export async hai (runtime fetch). Der se aaya
//      completion naye state ko kuchalta tha: beech mein
//      naya game adopt ho to purane game ki warning naye
//      game par wapas aa jaati thi; beech mein JSON export
//      safal ho to der wala HTML fail uski warning mita
//      deta tha (file bani thi, warning gayab = jhooth).
//      Fix: exportSeq token — stale completion download
//      phir bhi deta hai (mangi file), par notice/status
//      nahi chhuta. Notice aakhiri click ka sach hai.
//   2. JSON export mein try/catch nahi tha: download throw
//      (createObjectURL/click) uncaught jaata tha, purana
//      notice atka rehta tha, error status bhi nahi.
//      HTML raaste par catch pehle se tha.
// Real phone/screen-reader UNTESTED — fake-DOM write-count
// hi ghoshna ka proxy hai. Users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot } from '../src/app.js';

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

// ------------------------------------------------------------ fake DOM
// hud-aria-live-editor wala harness: textContent write log =
// aria-live ghoshna ka proxy.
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
  setPointerCapture() {} focus() {} select() {}
  click() { this.fire('click', {}); }
  fire(t, ev) { for (const f of [...(this.listeners[t] ?? [])]) f(ev); }
  clearLogs() { this.textWrites = []; this.htmlWrites = []; }
}
const HIDDEN_AT_BOOT = new Set([
  'card', 'draft-banner', 'tab-conflict-banner', 'backup-banner',
  'update-banner', 'win-share', 'tutorial', 'palette', 'share-card',
  'remix', 'install', 'share-link', 'share-qr', 'share-qr-zoom',
  'share-qr-overlay', 'landing-share-notice', 'export-notice',
]);
// HTML export runtime fetch se aata hai: asal file do, chaaho
// to gate par roko (async race) ya fail karo.
let fetchGate = null;
let fetchFail = false;
globalThis.fetch = async (url) => {
  if (fetchGate) await fetchGate;
  if (fetchFail) throw new Error('net down');
  return { text: async () => read(String(url)) };
};
function bootFake({ prompt = () => null } = {}) {
  fetchGate = null; fetchFail = false;
  const els = new Map();
  const downloads = [];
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
    prompt, confirm: () => true,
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
        e.click = () => { downloads.push(e.download); orig(); };
      }
      return e;
    },
    querySelectorAll: (sel) => (sel === '[data-tool]' ? toolBtns : []),
    querySelector: () => null,
  });
  globalThis.requestAnimationFrame = () => 1;
  const app = boot(doc);
  return { app, els, downloads, notice: els.get('export-notice') };
}
const setBoard = (app, text) => {
  const b = app.editor.game.entities.find((e) => e.type === 'signboard');
  b.props = { text };
};
const KATA_HI = /1 बोर्ड का संदेश बहुत लंबा था — निकली फ़ाइल में 280 अक्षर/;

// ---------------------------------------------------------- har raasta
test('306 JSON+HTML dono raaste notice dein, saaf export purana saaf kare', async () => {
  const { app, els, downloads, notice } = bootFake();
  await settle();
  assert.equal(notice.hidden, true, 'boot par notice khaali/chhupa');
  assert.equal(notice.textContent, '');

  setBoard(app, 'a'.repeat(300));
  els.get('export').click();
  assert.equal(notice.hidden, false, 'JSON kata: notice dikhe');
  assert.match(notice.textContent, KATA_HI);
  assert.equal(notice.getAttribute('lang'), 'hi');

  // Board theek karke HTML saaf export: purani warning saaf.
  setBoard(app, 'chhota sandesh');
  els.get('export-html').click();
  await waitFor(() => downloads.length === 2, 'HTML download');
  await settle();
  assert.equal(notice.hidden, true, 'HTML saaf: purana notice saaf');
  assert.equal(notice.textContent, '');

  // HTML kata phir warning; phir JSON saaf use saaf kare.
  setBoard(app, 'b'.repeat(300));
  els.get('export-html').click();
  await waitFor(() => downloads.length === 3, 'HTML kata download');
  await settle();
  assert.equal(notice.hidden, false, 'HTML kata: notice dikhe');
  assert.match(notice.textContent, KATA_HI);
  assert.match(els.get('status').textContent, /फ़ाइल का आकार/,
    'size report status mein, warning notice mein — dono sach');
  setBoard(app, 'chhota');
  els.get('export').click();
  assert.equal(notice.hidden, true, 'JSON saaf: HTML wali warning saaf');
  assert.equal(notice.textContent, '');
});

test('306 bina warning ke notice khaali rahe, duplicate write bhi nahi', async () => {
  const { app, els, downloads, notice } = bootFake();
  await settle();
  notice.clearLogs();
  setBoard(app, 'chhota sandesh');
  els.get('export').click();
  els.get('export').click();
  els.get('export-html').click();
  await waitFor(() => downloads.length === 3, 'teen saaf download');
  await settle();
  assert.equal(notice.hidden, true);
  assert.equal(notice.textContent, '');
  assert.deepEqual(notice.textWrites, [],
    `khaali notice par write = bekaar ghoshna: ${JSON.stringify(notice.textWrites)}`);
});

test('306 fail export purana notice saaf kare (JSON fail + HTML fail)', async () => {
  const { app, els, notice } = bootFake();
  await settle();
  setBoard(app, 'a'.repeat(300));
  els.get('export').click();
  assert.equal(notice.hidden, false);
  // JSON fail: start hatao.
  app.editor.game.entities =
    app.editor.game.entities.filter((e) => e.type !== 'start');
  els.get('export').click();
  assert.equal(notice.hidden, true, 'JSON fail: file bani nahi, warning saaf');
  assert.equal(notice.textContent, '');
  assert.match(els.get('status').textContent, /शुरुआत ठीक एक/);

  // HTML fail: runtime fetch down (is boot ka cache khaali hai).
  const b = bootFake();
  await settle();
  setBoard(b.app, 'a'.repeat(300));
  b.els.get('export').click();
  assert.equal(b.notice.hidden, false);
  fetchFail = true;
  b.els.get('export-html').click();
  await waitFor(() => /HTML फ़ाइल बन नहीं पाई/.test(b.els.get('status').textContent),
    'HTML fail status');
  assert.equal(b.notice.hidden, true, 'HTML fail: purani warning saaf');
  assert.equal(b.notice.textContent, '');
  fetchFail = false;
});

// ------------------------------------------------------------ bhasha
test('306 bhasha badalne par notice nayi bhasha+lang mein, khaali khaali hi', async () => {
  const { app, els, notice } = bootFake();
  await settle();
  setBoard(app, 'a'.repeat(300));
  els.get('export').click();
  assert.match(notice.textContent, KATA_HI);
  const lang = els.get('lang');
  lang.value = 'en'; lang.fire('change', {});
  assert.match(notice.textContent, /1 board's message was too long/);
  assert.equal(notice.getAttribute('lang'), 'en');
  assert.equal(notice.hidden, false);
  lang.value = 'hinglish'; lang.fire('change', {});
  assert.match(notice.textContent, /1 board ka sandesh bahut lamba tha/);
  assert.equal(notice.getAttribute('lang'), 'hi-Latn');
  // Wahi bhasha dobara: duplicate ghoshna nahi.
  notice.clearLogs();
  lang.value = 'hinglish'; lang.fire('change', {});
  assert.deepEqual(notice.textWrites, [],
    `wahi bhasha par wahi notice dobara: ${JSON.stringify(notice.textWrites)}`);
  lang.value = 'hi'; lang.fire('change', {});
  assert.match(notice.textContent, KATA_HI);
  assert.equal(notice.getAttribute('lang'), 'hi');

  // Saaf export ke baad bhasha badlo: bhoot warning wapas na aaye.
  setBoard(app, 'chhota');
  els.get('export').click();
  assert.equal(notice.hidden, true);
  for (const l of ['en', 'hinglish', 'hi']) {
    lang.value = l; lang.fire('change', {});
    assert.equal(notice.hidden, true, `lang ${l}: khaali notice khaali`);
    assert.equal(notice.textContent, '');
  }
});

// ------------------------------------------------- bug 1: stale async
test('306 BUG: HTML pending + naya game adopt, purani warning wapas na aaye', async () => {
  const { app, els, downloads, notice } = bootFake({ prompt: () => 'Bilkul Naya' });
  await settle();
  setBoard(app, 'a'.repeat(300));
  let release;
  fetchGate = new Promise((r) => { release = r; });
  els.get('export-html').click();
  await settle(30); // export fetch par atka hai
  els.get('new-game').click(); // confirm + prompt: naya game adopt
  await waitFor(() => app.editor.game.name === 'Bilkul Naya', 'adopt');
  await settle();
  assert.equal(notice.hidden, true, 'adopt par notice saaf');
  const statusAfterAdopt = els.get('status').textContent;
  release(); fetchGate = null;
  await waitFor(() => downloads.length === 1, 'stale HTML download phir bhi mile');
  await settle();
  assert.equal(notice.hidden, true,
    'der wala purana export naye game par warning na laaye');
  assert.equal(notice.textContent, '');
  assert.equal(els.get('status').textContent, statusAfterAdopt,
    'stale size report naye game ka status na kuchle');
});

test('306 BUG: HTML pending fail, beech wala safal JSON warning na mite', async () => {
  const { app, els, notice } = bootFake();
  await settle();
  setBoard(app, 'a'.repeat(300));
  let release;
  fetchGate = new Promise((r) => { release = r; });
  fetchFail = true;
  els.get('export-html').click();
  await settle(30);
  els.get('export').click(); // JSON safal, kata warning
  assert.equal(notice.hidden, false);
  assert.match(notice.textContent, KATA_HI);
  release(); fetchGate = null;
  await settle(150); // HTML fail complete ho jaaye
  fetchFail = false;
  assert.equal(notice.hidden, false,
    'der wala HTML fail bani hui JSON file ki warning na mitaye');
  assert.match(notice.textContent, KATA_HI);
  assert.doesNotMatch(els.get('status').textContent, /HTML फ़ाइल बन नहीं पाई/,
    'stale error status aakhiri click ka sach na kuchle');
});

test('306 seema pin: HTML pending ke dauraan board theek ho to notice file ka sach', async () => {
  // buildExportHtml ko game ka reference milta hai, snapshot
  // nahi: fetch ke dauraan board theek kar do to nikli file
  // mein theek board jaata hai aur notice khaali rehta hai —
  // notice file ke baare mein sach hai, click ke pal ke
  // baare mein nahi. Yahi seema doc mein likhi hai.
  const { app, els, downloads, notice } = bootFake();
  await settle();
  setBoard(app, 'a'.repeat(300));
  let release;
  fetchGate = new Promise((r) => { release = r; });
  els.get('export-html').click();
  await settle(30);
  setBoard(app, 'chhota');
  els.get('export').click(); // JSON saaf: notice khaali
  assert.equal(notice.hidden, true);
  release(); fetchGate = null;
  await waitFor(() => downloads.length === 2, 'dono download milein');
  await settle();
  assert.equal(notice.hidden, true,
    'file mein theek board gaya, isliye kata warning nahi');
  assert.equal(notice.textContent, '');
});

// --------------------------------------------------- bug 2: JSON throw
test('306 BUG: JSON download throw uncaught na jaaye, purana notice saaf', async () => {
  const { app, els, notice } = bootFake();
  await settle();
  setBoard(app, 'a'.repeat(300));
  els.get('export').click();
  assert.equal(notice.hidden, false, 'pehle kata warning dikhi');
  const realCreate = URL.createObjectURL;
  URL.createObjectURL = () => { throw new Error('blob blocked'); };
  try {
    els.get('export').click(); // throw bahar aaye to test yahi fail
  } finally {
    URL.createObjectURL = realCreate;
  }
  assert.equal(notice.hidden, true,
    'file bani nahi to purani "file me gaya" warning atki na rahe');
  assert.equal(notice.textContent, '');
  assert.match(els.get('status').textContent, /कुछ गड़बड़ हो गई/,
    'error status dikhe, chup-chaap fail nahi');
  // State atka nahi: agla safal export warning phir dikhaye.
  els.get('export').click();
  assert.equal(notice.hidden, false);
  assert.match(notice.textContent, KATA_HI);
});

// ------------------------------------------------------------- aria-live
test('306 aria-live: wahi warning dobara export par duplicate ghoshna nahi', async () => {
  const { app, els, notice } = bootFake();
  await settle();
  setBoard(app, 'a'.repeat(300));
  els.get('export').click();
  assert.equal(notice.textWrites.length, 1, 'pehli ghoshna ek write');
  notice.clearLogs();
  els.get('export').click(); // wahi kata, wahi boli
  assert.deepEqual(notice.textWrites, [],
    'wahi text dobara likhna = duplicate ghoshna (Task 232 siddhant)');
  assert.equal(notice.hidden, false, 'jaankari screen par hai');
  assert.match(notice.textContent, KATA_HI);
  // Warning badle (do board) to nayi ghoshna ho.
  app.editor.game.entities.push({
    id: 'b2', type: 'signboard', x: 2, y: 2, props: { text: 'c'.repeat(300) },
  });
  els.get('export').click();
  assert.equal(notice.textWrites.length, 1, 'badli warning ek nayi write');
  assert.match(notice.textContent, /2 बोर्डों/);
});

test('306 wiring pin: sthir role=status notice, seq guard maujood', () => {
  assert.match(read('index.html'),
    /<p id="export-notice" class="share-notice" role="status" aria-live="polite" hidden><\/p>/);
  const app = read('src/app.js');
  assert.match(app, /let exportSeq = 0;/, 'stale export token');
  assert.ok((app.match(/exportSeq \+= 1/g) || []).length >= 3,
    'JSON click, HTML click, adopt — teeno seq badhayein');
  const drawBody = app.slice(app.indexOf('function draw()'),
    app.indexOf('function zoomBounds()'));
  assert.ok(!drawBody.includes('export-notice'),
    'draw()/HUD notice ko nahi chhuta, play frame mein ghayab nahi hota');
});
