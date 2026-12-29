// Task 311 (Wave 50): export stale ke aur kinare — Wave 49
// (Task 306) ke exportSeq fix ke aage: der wala JSON, do
// export ek saath, beech mein game badalna (import/remix/
// undo), bhasha badalna pending ke dauraan, fail ke baad
// notice/recovery, stale par download milta hai ya nahi.
// Do asal bug probe se saabit (fix se pehle fail):
//   1. loadRuntimeSources fetch ka res.ok nahi dekhta tha:
//      404 runtime text module ban jaata, tooti HTML file
//      "safal" size-report ke saath download hoti thi.
//   2. noteBackupDone async import ke baad editor.game
//      padhta tha: export ke turant baad naya game adopt
//      ho to backup-note naye (kabhi backup na hue) game
//      par lag jaata, reminder chup ho jaata.
// Real phone/screen-reader UNTESTED — fake-DOM hi saboot
// hai. Users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot } from '../src/app.js';
import { gameFingerprint, readBackupState } from '../src/backup-reminder.js';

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
  clearLogs() { this.textWrites = []; this.htmlWrites = []; }
}
const HIDDEN_AT_BOOT = new Set([
  'card', 'draft-banner', 'tab-conflict-banner', 'backup-banner',
  'update-banner', 'win-share', 'tutorial', 'palette', 'share-card',
  'remix', 'install', 'share-link', 'share-qr', 'share-qr-zoom',
  'share-qr-overlay', 'landing-share-notice', 'export-notice',
]);
// fetch mode: 'ok' asal file, 'fail' throw, '404' ok:false,
// 'empty' khaali module text. Gate async race ke liye.
let fetchGate = null;
let fetchMode = 'ok';
globalThis.fetch = async (url) => {
  if (fetchGate) await fetchGate;
  if (fetchMode === 'fail') throw new Error('net down');
  if (fetchMode === '404') {
    return { ok: false, status: 404, text: async () => 'Not Found' };
  }
  if (fetchMode === 'empty' && String(url).endsWith('.js')) {
    return { ok: true, status: 200, text: async () => '' };
  }
  return { ok: true, status: 200, text: async () => read(String(url)) };
};
function bootFake({ prompt = () => null } = {}) {
  fetchGate = null; fetchMode = 'ok';
  const els = new Map();
  const downloads = []; // {name, blob}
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
    app, els, downloads, storage,
    notice: els.get('export-notice'),
    restoreUrl: () => {
      URL.createObjectURL = realCreate;
      URL.revokeObjectURL = realRevoke;
    },
  };
}
const setBoard = (app, text) => {
  const b = app.editor.game.entities.find((e) => e.type === 'signboard');
  b.props = { text };
};
const KATA_HI = /1 बोर्ड का संदेश बहुत लंबा था — निकली फ़ाइल में 280 अक्षर/;
const gate = () => {
  let release;
  fetchGate = new Promise((r) => { release = r; });
  return () => { release(); fetchGate = null; };
};

// ------------------------------------------------- do export ek saath
test('311 HTML+HTML do click: dono download, notice aakhiri click ka ek write', async () => {
  const { app, els, downloads, notice, restoreUrl } = bootFake();
  try {
    await settle();
    setBoard(app, 'a'.repeat(300));
    const release = gate();
    els.get('export-html').click();
    els.get('export-html').click(); // doosra click pehle ko stale kare
    await settle(30);
    notice.clearLogs();
    release();
    await waitFor(() => downloads.length === 2, 'dono HTML download');
    await settle();
    assert.equal(notice.hidden, false);
    assert.match(notice.textContent, KATA_HI);
    assert.equal(notice.textWrites.length, 1,
      `stale pehla completion notice na likhe: ${JSON.stringify(notice.textWrites)}`);
    assert.match(els.get('status').textContent, /फ़ाइल का आकार/);
  } finally { restoreUrl(); }
});

test('311 HTML pending + JSON kata safal, stale HTML saaf completion warning na mitaye', async () => {
  const { app, els, downloads, notice, restoreUrl } = bootFake();
  try {
    await settle();
    setBoard(app, 'chhota');
    const release = gate();
    els.get('export-html').click(); // saaf hone wala, pending
    await settle(30);
    setBoard(app, 'a'.repeat(300));
    els.get('export').click(); // JSON kata: warning dikhi
    assert.match(notice.textContent, KATA_HI);
    release();
    await waitFor(() => downloads.length === 2, 'stale HTML download phir bhi mile');
    await settle();
    assert.equal(notice.hidden, false,
      'der wala saaf HTML completion JSON ki kata warning na mitaye');
    assert.match(notice.textContent, KATA_HI);
  } finally { restoreUrl(); }
});

test('311 seema: HTML kata pending + JSON saaf, stale download mile par warning nahi', async () => {
  // Wave 49 seema ka doosra roop: notice aakhiri click
  // (saaf JSON) ka sach hai; stale HTML file mein kata
  // board gaya par uski warning screen par nahi aati.
  // Download phir bhi milta hai — mangi file roki nahi jaati.
  const { app, els, downloads, notice, restoreUrl } = bootFake();
  try {
    await settle();
    setBoard(app, 'a'.repeat(300));
    const release = gate();
    els.get('export-html').click();
    await settle(30);
    // Board theek karke JSON saaf — par HTML gameAtClick wahi
    // object hai, isliye file bhi saaf banti hai (reference
    // seema, Wave 49 pin). Warning ka sawaal hi nahi uthta.
    setBoard(app, 'chhota');
    els.get('export').click();
    assert.equal(notice.hidden, true);
    release();
    await waitFor(() => downloads.length === 2, 'dono download');
    await settle();
    assert.equal(notice.hidden, true);
    const html = await downloads[1].blob.text();
    assert.ok(!html.includes('a'.repeat(300)),
      'file mein theek board gaya, kata text nahi');
  } finally { restoreUrl(); }
});

// ------------------------------------------- beech mein game badalna
test('311 HTML pending + import adopt: stale download mile, notice/status naye game ke', async () => {
  const { app, els, downloads, notice, restoreUrl } = bootFake();
  try {
    await settle();
    setBoard(app, 'a'.repeat(300));
    const imported = JSON.parse(JSON.stringify(app.editor.game));
    imported.name = 'Import Wala';
    imported.entities.find((e) => e.type === 'signboard').props = { text: 'chhota' };
    const release = gate();
    els.get('export-html').click();
    await settle(30);
    const text = JSON.stringify(imported);
    const input = els.get('import-file');
    input.files = [{ size: text.length, text: async () => text }];
    input.fire('change', {});
    await waitFor(() => app.editor.game.name === 'Import Wala', 'import adopt');
    await settle();
    assert.equal(notice.hidden, true, 'adopt par purani warning saaf');
    const statusAfterImport = els.get('status').textContent;
    release();
    await waitFor(() => downloads.length === 1, 'stale HTML download phir bhi mile');
    await settle();
    assert.equal(notice.hidden, true, 'purane game ki warning import wale par na aaye');
    assert.equal(els.get('status').textContent, statusAfterImport,
      'stale size report import ka status na kuchle');
    const html = await downloads[0].blob.text();
    assert.ok(html.includes('a'.repeat(280)), 'file purane (click wale) game ki hai');
  } finally { restoreUrl(); }
});

test('311 import der se aaye, HTML pehle complete: adopt aate hi notice saaf', async () => {
  const { app, els, downloads, notice, restoreUrl } = bootFake();
  try {
    await settle();
    setBoard(app, 'a'.repeat(300));
    const imported = JSON.parse(JSON.stringify(app.editor.game));
    imported.name = 'Der Wala Import';
    imported.entities.find((e) => e.type === 'signboard').props = { text: 'chhota' };
    const text = JSON.stringify(imported);
    let releaseFile;
    const fileGate = new Promise((r) => { releaseFile = r; });
    const input = els.get('import-file');
    input.files = [{
      size: text.length,
      text: async () => { await fileGate; return text; },
    }];
    input.fire('change', {}); // import pending
    els.get('export-html').click(); // HTML pehle complete hoga
    await waitFor(() => downloads.length === 1, 'HTML download');
    await settle();
    assert.equal(notice.hidden, false, 'HTML kata warning dikhi');
    assert.match(notice.textContent, KATA_HI);
    releaseFile();
    await waitFor(() => app.editor.game.name === 'Der Wala Import', 'import adopt');
    await settle();
    assert.equal(notice.hidden, true,
      'der wala import adopt purane export ki warning saaf kare');
    assert.equal(notice.textContent, '');
  } finally { restoreUrl(); }
});

test('311 HTML pending + remix adopt: stale download mile, warning wapas na aaye', async () => {
  const { app, els, downloads, notice, restoreUrl } = bootFake();
  try {
    await settle();
    setBoard(app, 'a'.repeat(300));
    const oldName = app.editor.game.name;
    const release = gate();
    els.get('export-html').click();
    await settle(30);
    els.get('first-visit').fire('click', {
      target: { closest: () => ({ dataset: { action: 'remix' } }) },
    });
    await settle();
    assert.notEqual(app.editor.game.name, oldName, 'remix adopt hua');
    assert.equal(notice.hidden, true);
    release();
    await waitFor(() => downloads.length === 1, 'stale download mile');
    await settle();
    assert.equal(notice.hidden, true, 'remix par purani warning na aaye');
    assert.equal(notice.textContent, '');
  } finally { restoreUrl(); }
});

test('311 seema: HTML pending + undo, file click wale game ki, notice file ka sach', async () => {
  // Undo adopt nahi hai (wahi game ki history): gameAtClick
  // object file mein jaata hai, notice usi file ki kata
  // warning bolta hai — screen par undo wala saaf game hai
  // par warning jhooth nahi, file ke baare mein hai.
  const { app, els, downloads, notice, restoreUrl } = bootFake();
  try {
    await settle();
    const cleanCopy = JSON.parse(JSON.stringify(app.editor.game));
    cleanCopy.entities.find((e) => e.type === 'signboard').props = { text: 'chhota' };
    app.editor.undoStack.push(cleanCopy);
    setBoard(app, 'a'.repeat(300));
    const release = gate();
    els.get('export-html').click();
    await settle(30);
    els.get('undo').click();
    await settle();
    const boardNow = app.editor.game.entities.find((e) => e.type === 'signboard');
    assert.equal(boardNow.props.text, 'chhota', 'undo se saaf game screen par');
    release();
    await waitFor(() => downloads.length === 1, 'download mile');
    await settle();
    assert.equal(notice.hidden, false);
    assert.match(notice.textContent, KATA_HI,
      'notice nikli file ka sach bole (kata board file mein gaya)');
    const html = await downloads[0].blob.text();
    assert.ok(html.includes('a'.repeat(280)), 'file click wale kata game ki');
  } finally { restoreUrl(); }
});

// ------------------------------------------ bhasha pending ke dauraan
test('311 HTML pending + bhasha badalna: notice/status nayi bhasha, file click wali', async () => {
  const { app, els, downloads, notice, restoreUrl } = bootFake();
  try {
    await settle();
    setBoard(app, 'a'.repeat(300));
    const release = gate();
    els.get('export-html').click(); // hi mein click
    await settle(30);
    const lang = els.get('lang');
    lang.value = 'en'; lang.fire('change', {});
    release();
    await waitFor(() => downloads.length === 1, 'download');
    await settle();
    assert.match(notice.textContent, /1 board's message was too long/,
      'notice maujooda bhasha mein');
    assert.equal(notice.getAttribute('lang'), 'en');
    assert.match(els.get('status').textContent, /File size|KB/,
      'size report bhi nayi bhasha mein');
    const html = await downloads[0].blob.text();
    assert.match(html, /<html lang="hi">/,
      'file click ke pal ki bhasha (hi) ki bani — langAtClick seema');
  } finally { restoreUrl(); }
});

test('311 HTML pending fail + bhasha badalna: error nayi bhasha, purani warning saaf', async () => {
  const { app, els, notice, restoreUrl } = bootFake();
  try {
    await settle();
    setBoard(app, 'a'.repeat(300));
    els.get('export').click(); // kata warning hi mein
    assert.equal(notice.hidden, false);
    const release = gate();
    fetchMode = 'fail';
    els.get('export-html').click();
    await settle(30);
    const lang = els.get('lang');
    lang.value = 'en'; lang.fire('change', {});
    assert.match(notice.textContent, /1 board's message was too long/,
      'pending ke dauraan purani warning nayi bhasha mein');
    release();
    await waitFor(() => /could not|failed|HTML/i.test(els.get('status').textContent)
      && notice.hidden, 'HTML fail complete');
    await settle();
    assert.equal(notice.hidden, true, 'fail par warning saaf');
    assert.equal(notice.textContent, '');
    assert.doesNotMatch(els.get('status').textContent, /फ़ाइल बन नहीं पाई/,
      'error status purani bhasha mein atka na rahe');
  } finally { fetchMode = 'ok'; restoreUrl(); }
});

// ------------------------------------------------ fail ke baad notice
test('311 BUG: runtime 404 par tooti file safal na bane, phir retry safal', async () => {
  const { app, els, downloads, notice, restoreUrl } = bootFake();
  try {
    await settle();
    setBoard(app, 'a'.repeat(300));
    els.get('export').click();
    assert.equal(notice.hidden, false, 'pehle kata warning');
    fetchMode = '404';
    els.get('export-html').click();
    await settle(150);
    assert.equal(downloads.length, 1,
      '404 runtime par koi HTML download nahi (tooti file nahi)');
    assert.equal(notice.hidden, true, 'fail par purani warning saaf');
    assert.match(els.get('status').textContent, /HTML फ़ाइल बन नहीं पाई/);
    // Cache zehreela nahi: runtime theek ho to retry safal.
    fetchMode = 'ok';
    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'retry download');
    await settle();
    assert.equal(notice.hidden, false, 'retry par kata warning wapas');
    assert.match(notice.textContent, KATA_HI);
  } finally { fetchMode = 'ok'; restoreUrl(); }
});

test('311 BUG: khaali runtime module par bhi tooti file safal na bane', async () => {
  const { app, els, downloads, notice, restoreUrl } = bootFake();
  try {
    await settle();
    setBoard(app, 'chhota');
    fetchMode = 'empty';
    els.get('export-html').click();
    await settle(150);
    assert.equal(downloads.length, 0, 'khaali module = download nahi');
    assert.equal(notice.hidden, true);
    assert.match(els.get('status').textContent, /HTML फ़ाइल बन नहीं पाई/);
  } finally { fetchMode = 'ok'; restoreUrl(); }
});

test('311 HTML validation fail (start gayab) notice saaf, theek karke recovery', async () => {
  const { app, els, downloads, notice, restoreUrl } = bootFake();
  try {
    await settle();
    setBoard(app, 'a'.repeat(300));
    els.get('export').click();
    assert.equal(notice.hidden, false);
    const start = app.editor.game.entities.find((e) => e.type === 'start');
    app.editor.game.entities =
      app.editor.game.entities.filter((e) => e.type !== 'start');
    els.get('export-html').click();
    await settle(150);
    assert.equal(downloads.length, 1, 'validation fail par HTML download nahi');
    assert.equal(notice.hidden, true, 'file bani nahi, warning saaf');
    assert.match(els.get('status').textContent, /शुरुआत ठीक एक/);
    app.editor.game.entities.push(start);
    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'recovery download');
    await settle();
    assert.equal(notice.hidden, false, 'fail ke baad safal export warning phir dikhaye');
    assert.match(notice.textContent, KATA_HI);
  } finally { restoreUrl(); }
});

test('311 seema: stale HTML beech mein theek game se bane, JSON warning na mite', async () => {
  // gameAtClick reference hai snapshot nahi: pending ke
  // dauraan start wapas daal do to build ke pal game valid
  // hai, file ban jaati hai (stale download milta hai), par
  // notice/status aakhiri JSON click ke hi rehte hain.
  const { app, els, downloads, notice, restoreUrl } = bootFake();
  try {
    await settle();
    setBoard(app, 'a'.repeat(300));
    const start = app.editor.game.entities.find((e) => e.type === 'start');
    app.editor.game.entities =
      app.editor.game.entities.filter((e) => e.type !== 'start');
    const release = gate();
    els.get('export-html').click(); // validation fail hoga, pending
    await settle(30);
    app.editor.game.entities.push(start); // theek karo
    els.get('export').click(); // JSON kata safal
    assert.match(notice.textContent, KATA_HI);
    release();
    await settle(200);
    assert.equal(downloads.length, 2, 'theek game ki stale file download mile');
    assert.equal(notice.hidden, false, 'JSON warning bani rahe');
    assert.match(notice.textContent, KATA_HI);
    assert.doesNotMatch(els.get('status').textContent, /शुरुआत ठीक एक/,
      'stale validation error status na kuchle');
  } finally { restoreUrl(); }
});

test('311 der wala JSON fail/throw HTML pending ko stale kare, download phir bhi mile', async () => {
  // JSON sync hai (der nahi hoti), par HTML pending ke
  // beech JSON click seq badha deta hai: JSON fail ho to
  // notice khaali + error status aakhiri click ka sach,
  // stale HTML file download phir bhi milti hai.
  const { app, els, downloads, notice, restoreUrl } = bootFake();
  try {
    await settle();
    setBoard(app, 'a'.repeat(300));
    const release = gate();
    els.get('export-html').click();
    await settle(30);
    const start = app.editor.game.entities.find((e) => e.type === 'start');
    app.editor.game.entities =
      app.editor.game.entities.filter((e) => e.type !== 'start');
    els.get('export').click(); // JSON validation fail
    assert.equal(notice.hidden, true);
    assert.match(els.get('status').textContent, /शुरुआत ठीक एक/);
    app.editor.game.entities.push(start);
    release();
    await waitFor(() => downloads.length === 1, 'stale HTML download mile');
    await settle();
    assert.equal(notice.hidden, true,
      'stale completion aakhiri (fail) click ka notice na badle — seema');
    assert.match(els.get('status').textContent, /शुरुआत ठीक एक/,
      'JSON error status bana rahe');
  } finally { restoreUrl(); }
});

test('311 HTML download throw: notice saaf + error, phir recovery safal', async () => {
  const { app, els, downloads, notice, restoreUrl } = bootFake();
  try {
    await settle();
    setBoard(app, 'a'.repeat(300));
    els.get('export').click();
    assert.equal(notice.hidden, false);
    const fakeCreate = URL.createObjectURL;
    URL.createObjectURL = () => { throw new Error('blob blocked'); };
    els.get('export-html').click();
    await settle(200);
    URL.createObjectURL = fakeCreate;
    assert.equal(downloads.length, 1, 'throw par download nahi');
    assert.equal(notice.hidden, true, 'file bani nahi, purani warning saaf');
    assert.match(els.get('status').textContent, /HTML फ़ाइल बन नहीं पाई/);
    // Recovery: agla HTML export safal (runtime cache theek hai).
    els.get('export-html').click();
    await waitFor(() => downloads.length === 2, 'recovery download');
    await settle();
    assert.match(notice.textContent, KATA_HI);
  } finally { restoreUrl(); }
});

// --------------------------------------------------- backup-note stale
test('311 BUG: JSON export ke turant baad adopt, backup-note purane game par lage', async () => {
  const { app, els, notice, storage, restoreUrl } =
    bootFake({ prompt: () => 'Bilkul Naya' });
  try {
    await settle();
    setBoard(app, 'chhota');
    const oldGame = app.editor.game;
    els.get('export').click(); // JSON safal, noteBackupDone async
    els.get('new-game').click(); // sync adopt, import resolve se pehle
    await waitFor(() => app.editor.game.name === 'Bilkul Naya', 'adopt');
    await settle(100);
    const state = readBackupState(storage);
    assert.equal(state.lastBackup, gameFingerprint(oldGame),
      'backup-note export wale game ka, naye game ka nahi');
    assert.notEqual(state.lastBackup, gameFingerprint(app.editor.game),
      'naya game backup-hua na mana jaaye, reminder chup na ho');
    assert.equal(notice.hidden, true);
  } finally { restoreUrl(); }
});

test('311 stale HTML download backup-note naye game par na lagaye', async () => {
  const { app, els, downloads, storage, restoreUrl } =
    bootFake({ prompt: () => 'Naya Game' });
  try {
    await settle();
    setBoard(app, 'chhota');
    const release = gate();
    els.get('export-html').click();
    await settle(30);
    els.get('new-game').click();
    await waitFor(() => app.editor.game.name === 'Naya Game', 'adopt');
    release();
    await waitFor(() => downloads.length === 1, 'stale download mile');
    await settle(100);
    const state = readBackupState(storage);
    assert.notEqual(state.lastBackup, gameFingerprint(app.editor.game),
      'stale file purane game ki thi, naye ka backup-note nahi');
  } finally { restoreUrl(); }
});
