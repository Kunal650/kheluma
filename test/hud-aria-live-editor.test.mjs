// Task 232: HUD aria-live editor jaanch.
// Wave 33 mein export HUD har frame aria-live status likhta tha, fix
// hua (exporter draw guard). Editor/play mein wahi bug baaki tha:
//   A. app.js draw() bina guard status.textContent likhta tha aur
//      play frame loop har rAF draw() bulata hai — wahi HUD text
//      ~60 baar/second aria-live region mein, screen-reader spam.
//      Edit mein pointermove drag/pinch par bhi wahi edit-label.
//   B. Keyboard editor: draw() pehle edit-label, phir announcement —
//      har key par do announcement.
//   C. Validate: result status (lines[0]) + aria-live card dono mein
//      — wahi baat do baar.
//   D. Save-status har edit par wahi "सेव हो गया", palette/pan hint,
//      rule-preview, feedback, tab-conflict banner — sab bina guard
//      dobara likhe jaate the.
// Fix: setLiveText/setStatus guard (sirf badlaav par likho),
// keyboard announcement pendingStatus se ek write, validate result
// sirf card mein (band hone par status edit-label par wapas),
// showCard/tutorial/backup-banner same-content guard.
// Ye tests fake-DOM mein asal textContent/innerHTML writes ginte
// hain. Real screen-reader (TalkBack/VoiceOver/NVDA) UNTESTED hai —
// yahan sirf write-count contract pin hota hai. Users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot } from '../src/app.js';
import { applySaveIndicator } from '../src/save-indicator.js';
import { applyTabConflictWarning } from '../src/tab-conflict.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const settle = (ms = 40) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------ fake DOM
// textContent/innerHTML setter har write log karta hai — aria-live
// announcement ka proxy yahi hai: wahi value dobara likhna = duplicate.
class El {
  constructor(id = '') {
    this.id = id; this.listeners = {}; this.children = []; this.style = {};
    this.dataset = {}; this.hidden = false; this.value = '';
    this.width = 1024; this.height = 448;
    this.clientLeft = 0; this.clientTop = 0;
    this.clientWidth = 1024; this.clientHeight = 448;
    this.classList = { add() {}, remove() {}, toggle: (n, f) => !!f, contains: () => false };
    this._text = ''; this._html = '';
    this.textWrites = []; this.htmlWrites = []; this.replaceCount = 0;
    this._dismiss = null;
  }
  get textContent() { return this._text; }
  set textContent(v) { this.textWrites.push(String(v)); this._text = String(v); }
  get innerHTML() { return this._html; }
  set innerHTML(v) {
    this.htmlWrites.push(String(v)); this._html = String(v);
    this._dismiss = new El('dismiss'); // naya card = naya dismiss button
  }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  removeEventListener(t, f) {
    const a = this.listeners[t] ?? []; const i = a.indexOf(f);
    if (i >= 0) a.splice(i, 1);
  }
  setAttribute(k, v) { (this.attrs ??= {})[k] = String(v); }
  getAttribute(k) { return this.attrs?.[k] ?? null; }
  removeAttribute(k) { if (this.attrs) delete this.attrs[k]; }
  appendChild(c) { this.children.push(c); return c; }
  append(...c) { this.children.push(...c); }
  replaceChildren(...c) { this.replaceCount += 1; this.children = [...c]; }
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
  'share-qr-overlay', 'landing-share-notice',
]);
function bootFake({ prompt = () => null } = {}) {
  const els = new Map();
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
    createElement() { return new El(); },
    querySelectorAll: (sel) => (sel === '[data-tool]' ? toolBtns : []),
    querySelector: () => null,
  });
  let rafCb = null;
  const armRaf = () => { globalThis.requestAnimationFrame = (cb) => { rafCb = cb; return 1; }; };
  armRaf();
  const app = boot(doc);
  const stepFrame = (now) => {
    const cb = rafCb; rafCb = null; armRaf();
    if (cb) cb(now);
  };
  return { app, els, toolBtns, stepFrame, getEl: (id) => doc.getElementById(id) };
}
const noConsecutiveDup = (writes, label) => {
  for (let i = 1; i < writes.length; i++) {
    assert.notEqual(writes[i], writes[i - 1],
      `${label}: wahi text lagataar do baar likha gaya: ${JSON.stringify(writes)}`);
  }
};

// ------------------------------------------------------------- A: draw
test('edit draw: undo/zoom baar-baar, status wahi text dobara nahi likhta', async () => {
  const { els } = bootFake();
  await settle();
  const status = els.get('status');
  els.get('undo').click(); // pehla draw boot-warning ko edit-label se badle
  status.clearLogs();
  for (let i = 0; i < 20; i++) els.get('undo').click();
  for (let i = 0; i < 5; i++) {
    els.get('zoom-in').click(); els.get('zoom-out').click(); els.get('zoom-reset').click();
  }
  assert.deepEqual(status.textWrites, [],
    `edit-label badla nahi, phir bhi writes: ${JSON.stringify(status.textWrites)}`);
});

test('edit drag: pointermove ki baarish mein status ek bhi duplicate nahi', async () => {
  const { els } = bootFake();
  await settle();
  const status = els.get('status');
  const canvas = els.get('game');
  els.get('undo').click();
  status.clearLogs(); els.get('save-status').clearLogs();
  canvas.fire('pointerdown', { pointerId: 1, clientX: 100, clientY: 100, preventDefault() {} });
  for (let i = 0; i < 60; i++) {
    canvas.fire('pointermove', { pointerId: 1, clientX: 100 + i, clientY: 100 });
  }
  canvas.fire('pointerup', { pointerId: 1 });
  await settle(80);
  assert.deepEqual(status.textWrites, [],
    `drag mein status writes: ${JSON.stringify(status.textWrites)}`);
  noConsecutiveDup(els.get('save-status').textWrites, 'save-status');
});

test('play HUD: 90 frame mein writes sirf asal badlaav (timer) par', async () => {
  const { app, els, stepFrame } = bootFake();
  await settle();
  els.get('mode').click(); // play
  assert.equal(app.session.mode, 'play');
  const status = els.get('status');
  assert.match(status.textContent, /⏱/, 'HUD timer dikh raha hai');
  status.clearLogs();
  let now = performance.now();
  for (let i = 0; i < 90; i++) { now += 16.7; stepFrame(now); } // ~1.5s
  assert.ok(status.textWrites.length <= 3,
    `90 frame mein ${status.textWrites.length} writes (pehle ~90 hote): ${JSON.stringify(status.textWrites)}`);
  noConsecutiveDup(status.textWrites, 'play HUD');
  assert.match(status.textContent, /⏱ 11[89]/, 'timer aage badha, HUD zinda hai');
  els.get('mode').click(); // edit wapas
  assert.equal(app.session.mode, 'edit');
});

// -------------------------------------------------------- B: keyboard
test('keyboard: har key ek hi announcement, kinare par duplicate nahi', async () => {
  const { els } = bootFake();
  await settle();
  const status = els.get('status');
  const canvas = els.get('game');
  const key = (k) => canvas.fire('keydown', { key: k, preventDefault() {} });
  status.clearLogs();
  key('ArrowRight');
  assert.equal(status.textWrites.length, 1,
    `ek key = ek write, mila: ${JSON.stringify(status.textWrites)}`);
  assert.match(status.textContent, /कॉलम 2/, 'cursor announcement');
  key('ArrowLeft');
  assert.equal(status.textWrites.length, 2);
  assert.match(status.textContent, /कॉलम 1/);
  key('ArrowLeft'); // kinara
  assert.equal(status.textWrites.length, 3);
  assert.match(status.textContent, /किनारा/);
  key('ArrowLeft'); key('ArrowLeft'); // wahi kinara announcement
  assert.equal(status.textWrites.length, 3,
    `wahi announcement dobara: ${JSON.stringify(status.textWrites)}`);
});

test('help card: wahi card dobara kholne par innerHTML duplicate nahi', async () => {
  const { els } = bootFake();
  await settle();
  const card = els.get('card');
  const canvas = els.get('game');
  canvas.fire('keydown', { key: '?', preventDefault() {} });
  assert.equal(card.hidden, false, 'help card khula');
  card.clearLogs(); els.get('status').clearLogs();
  canvas.fire('keydown', { key: '?', preventDefault() {} });
  assert.deepEqual(card.htmlWrites, [], 'wahi help card dobara nahi likha');
  card.fire('keydown', { key: 'Escape', preventDefault() {} });
  assert.equal(card.hidden, true, 'Escape se band');
});

// -------------------------------------------------------- C: validate
test('validate: result sirf card mein, status duplicate line nahi', async () => {
  const { els } = bootFake();
  await settle();
  const status = els.get('status');
  const card = els.get('card');
  status.clearLogs(); card.clearLogs();
  els.get('validate').click();
  await settle(80);
  assert.equal(card.hidden, false, 'result card khula');
  assert.match(card.innerHTML, /✅|❌/, 'result card mein hai');
  assert.equal(status.textWrites.length, 1,
    `status sirf "jaanch ho rahi hai" ek baar: ${JSON.stringify(status.textWrites)}`);
  assert.match(status.textContent, /जाँच हो रही है/, 'status mein result duplicate nahi');
  card._dismiss.click(); // band karo
  assert.equal(card.hidden, true);
  assert.doesNotMatch(status.textContent, /जाँच हो रही है/,
    'band hone par status stale nahi, edit-label wapas');
});

// ------------------------------------------- D: hint/preview/feedback
test('palette/pan hint + rule-preview: wahi hint dobara nahi likhta', async () => {
  const { els, toolBtns } = bootFake();
  await settle();
  const paletteHint = els.get('palette-hint');
  const entityBtn = toolBtns.find((b) => b.dataset.tool === 'entity');
  entityBtn.click();
  paletteHint.clearLogs();
  for (let i = 0; i < 5; i++) entityBtn.click();
  assert.deepEqual(paletteHint.textWrites, [],
    `wahi palette hint dobara: ${JSON.stringify(paletteHint.textWrites)}`);

  const panHint = els.get('pan-hint');
  els.get('pan-toggle').click(); // pan on: hint badla
  assert.notEqual(panHint.textContent, '');
  panHint.clearLogs(); paletteHint.clearLogs(); els.get('status').clearLogs();
  const lang = els.get('lang');
  lang.value = 'hi'; lang.fire('change', {}); // wahi bhasha, applyLang phir chala
  assert.deepEqual(panHint.textWrites, [], 'applyLang par wahi pan hint dobara nahi');
  assert.deepEqual(paletteHint.textWrites, [], 'applyLang par wahi palette hint dobara nahi');

  const preview = els.get('rule-preview');
  preview.clearLogs();
  for (let i = 0; i < 10; i++) els.get('rule-then-params').fire('input', {});
  assert.deepEqual(preview.textWrites, [],
    `wahi rule-preview dobara: ${JSON.stringify(preview.textWrites)}`);
});

test('duplicate error: rename/feedback wahi galti dobara nahi sunata', async () => {
  const { els, getEl } = bootFake({ prompt: () => '   ' });
  await settle();
  const status = els.get('status');
  status.clearLogs();
  for (let i = 0; i < 3; i++) els.get('rename-game').click();
  assert.equal(status.textWrites.length, 1,
    `wahi rename error teen baar: ${JSON.stringify(status.textWrites)}`);

  const fb = getEl('feedback-status');
  fb.clearLogs();
  for (let i = 0; i < 3; i++) { els.get('feedback-copy').click(); await settle(30); }
  assert.equal(fb.textWrites.length, 1,
    `wahi feedback error teen baar: ${JSON.stringify(fb.textWrites)}`);
});

test('save-status/tab-conflict applier: wahi text dobara nahi', () => {
  const save = new El('save-status');
  applySaveIndicator(save, 'saved', 'hi');
  applySaveIndicator(save, 'saved', 'hi');
  applySaveIndicator(save, { status: 'saved' }, 'hi');
  assert.equal(save.textWrites.length, 1, JSON.stringify(save.textWrites));
  applySaveIndicator(save, 'error', 'hi');
  assert.equal(save.textWrites.length, 2, 'badlaav par likha');

  const banner = new El('tab-conflict-banner');
  applyTabConflictWarning(banner, { conflict: true }, 'hi', 'मेरा गेम');
  applyTabConflictWarning(banner, { conflict: true }, 'hi', 'मेरा गेम');
  assert.equal(banner.textWrites.length, 1, JSON.stringify(banner.textWrites));
  applyTabConflictWarning(banner, { conflict: false }, 'hi', 'मेरा गेम');
  applyTabConflictWarning(banner, { conflict: false }, 'hi', 'मेरा गेम');
  assert.equal(banner.textWrites.length, 2, 'saaf ek baar, dobara nahi');
});

test('backup banner: dikh raha ho to session-end dobara render nahi', async () => {
  const { els } = bootFake();
  await settle();
  const canvas = els.get('game');
  canvas.fire('pointerdown', { pointerId: 1, clientX: 100, clientY: 100, preventDefault() {} });
  canvas.fire('pointerup', { pointerId: 1 });
  await settle();
  els.get('mode').click(); // play
  els.get('mode').click(); // edit: session-end reminder
  await settle(80);
  const banner = els.get('backup-banner');
  assert.equal(banner.hidden, false, 'backup banner dikha');
  assert.equal(banner.replaceCount, 1, 'ek baar render');
  els.get('mode').click();
  els.get('mode').click(); // phir session-end, banner pehle se dikh raha hai
  await settle(80);
  assert.equal(banner.replaceCount, 1,
    'wahi banner dobara render = duplicate announcement');
});

// ---------------------------------------------------------- source audit
test('source: app.js mein bina-guard status write nahi, exporter guard barkaraar', () => {
  const app = read('src/app.js');
  assert.doesNotMatch(app, /status\.textContent\s*=[^=]/,
    'har status write setStatus guard se jaaye');
  assert.doesNotMatch(app, /status\.textContent\s*\+=/, 'append bhi guard se');
  assert.match(app, /const setLiveText = \(node, text\) =>/);
  assert.match(read('src/exporter.js'),
    /if \(status\.textContent !== text\) status\.textContent = text;/,
    'Wave 33 export guard waisa hi');
  const html = read('index.html');
  for (const id of ['status', 'save-status', 'palette-hint', 'pan-hint',
    'rule-preview', 'feedback-status', 'share-card-caption', 'card',
    'tutorial', 'backup-banner', 'tab-conflict-banner']) {
    assert.match(html, new RegExp(`id="${id}"[^>]*aria-live="polite"`),
      `${id} aria-live region hai (jaanch ki list)`);
  }
});
