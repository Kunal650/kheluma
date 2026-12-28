// Task 241 (Wave 36): khula card bhasha badalne par nayi bhasha
// mein re-render ho. Wave 35 doc (HUD-LIVE-TEXT-WAVE35.md) ki
// seema: help / validate / signboard / onboarding tour card
// bhasha badalne par purani bhasha mein atka rehta tha.
// Yahan fake-DOM se asal vyavhaar pin hota hai: content/state
// (validate result, tour step, board text) wahi, sirf bhasha
// nayi; focus jahan mumkin wahi; band card band hi rahe; wahi
// bhasha dobara apply par koi write nahi.
// Real phone / screen-reader (TalkBack/VoiceOver/NVDA) UNTESTED.
// Users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot } from '../src/app.js';
import { createOnboarding } from '../src/onboarding.js';
import { createUpdatePrompt } from '../src/pwa.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const settle = (ms = 60) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------ fake DOM
// Wave 35 wale fake se aage: innerHTML ke <button> asal stub bante
// hain (data-action/data-dismiss ke saath), taaki focus aur click
// wiring jaanch sakein. Har innerHTML write par naye button —
// asal DOM ki tarah purane listener mar jaate hain.
class El {
  constructor(id = '') {
    this.id = id; this.listeners = {}; this.children = []; this.style = {};
    this.dataset = {}; this.hidden = false; this.value = '';
    this.width = 1024; this.height = 448;
    this.clientLeft = 0; this.clientTop = 0;
    this.clientWidth = 1024; this.clientHeight = 448;
    this.classList = { add() {}, remove() {}, toggle: (n, f) => !!f, contains: () => false };
    this._text = ''; this._html = ''; this._buttons = [];
    this.textWrites = []; this.htmlWrites = [];
    this.ownerDoc = null; this.focusCount = 0; this.isConnected = true;
  }
  get textContent() { return this._text; }
  set textContent(v) { this.textWrites.push(String(v)); this._text = String(v); }
  get innerHTML() { return this._html; }
  set innerHTML(v) {
    this.htmlWrites.push(String(v)); this._html = String(v);
    this.children = [];
    this._buttons = [...String(v).matchAll(/<button\b([^>]*)>/g)].map((m) => {
      const b = new El('card-button');
      b.ownerDoc = this.ownerDoc;
      const action = m[1].match(/data-action="([^"]+)"/);
      if (action) b.dataset.action = action[1];
      if (/\bdata-dismiss\b/.test(m[1])) b.attrs = { 'data-dismiss': '' };
      b.disabled = /\bdisabled\b/.test(m[1]);
      return b;
    });
  }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  removeEventListener(t, f) {
    const a = this.listeners[t] ?? []; const i = a.indexOf(f);
    if (i >= 0) a.splice(i, 1);
  }
  setAttribute(k, v) { (this.attrs ??= {})[k] = String(v); }
  getAttribute(k) { return this.attrs?.[k] ?? null; }
  hasAttribute(k) { return !!this.attrs && k in this.attrs; }
  removeAttribute(k) { if (this.attrs) delete this.attrs[k]; }
  appendChild(c) { this.children.push(c); return c; }
  append(...c) { this.children.push(...c); }
  replaceChildren(...c) { this.children = [...c]; }
  _matchButton(sel) {
    const s = sel.trim();
    if (s === '[data-dismiss]') return this._buttons.find((b) => b.hasAttribute('data-dismiss')) ?? null;
    if (s === '[data-action]') return this._buttons.find((b) => b.dataset.action) ?? null;
    const m = s.match(/^\[data-action="([^"]+)"\]$/);
    if (m) return this._buttons.find((b) => b.dataset.action === m[1]) ?? null;
    return null;
  }
  querySelector(sel) {
    for (const part of String(sel).split(',')) {
      const hit = this._matchButton(part);
      if (hit) return hit;
    }
    return null;
  }
  querySelectorAll(sel) {
    if (sel === '[data-action]') return this._buttons.filter((b) => b.dataset.action);
    if (sel === 'button') return [...this.children, ...this._buttons];
    return [];
  }
  contains(el) { return this.children.includes(el) || this._buttons.includes(el); }
  getContext() {
    return new Proxy({}, { get: (o, k) => (k === 'canvas' ? this : () => {}), set: () => true });
  }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1024, height: 448 }; }
  setPointerCapture() {}
  focus() { this.focusCount += 1; if (this.ownerDoc) this.ownerDoc.activeElement = this; }
  select() {} scrollIntoView() {}
  click() {
    if (this.ownerDoc) this.ownerDoc.activeElement = this;
    this.fire('click', {});
  }
  fire(t, ev) { for (const f of [...(this.listeners[t] ?? [])]) f(ev); }
  clearLogs() { this.textWrites = []; this.htmlWrites = []; }
}
const HIDDEN_AT_BOOT = new Set([
  'card', 'draft-banner', 'tab-conflict-banner', 'backup-banner',
  'update-banner', 'win-share', 'tutorial', 'palette', 'share-card',
  'remix', 'install', 'share-link', 'share-qr', 'share-qr-zoom',
  'share-qr-overlay', 'landing-share-notice',
]);
function bootFake({ tour = false } = {}) {
  const els = new Map();
  const store = new Map(tour ? [] : [['kheluma-onboarding-seen-v1', 'skipped']]);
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
        el.ownerDoc = doc;
        if (HIDDEN_AT_BOOT.has(id)) el.hidden = true;
        els.set(id, el);
      }
      return els.get(id);
    },
    createElement() { const el = new El(); el.ownerDoc = doc; return el; },
    querySelectorAll: (sel) => (sel === '[data-tool]' ? toolBtns : []),
    querySelector: () => null,
  });
  doc.body.ownerDoc = doc;
  let rafCb = null;
  const armRaf = () => { globalThis.requestAnimationFrame = (cb) => { rafCb = cb; return 1; }; };
  armRaf();
  const app = boot(doc);
  let now = performance.now();
  const stepFrame = (advanceMs = 16.7) => {
    now += advanceMs;
    const cb = rafCb; rafCb = null; armRaf();
    if (cb) cb(now);
  };
  // Asal browser mein bhasha select par focus hota hai jab change
  // fire hota hai — waisa hi rakho.
  const setLang = (code) => {
    const lang = doc.getElementById('lang');
    lang.value = code;
    doc.activeElement = lang;
    lang.fire('change', {});
  };
  return { app, doc, els, view, stepFrame, setLang, getEl: (id) => doc.getElementById(id) };
}

// ------------------------------------------------------------ validate
test('validate card khula: bhasha badle to wahi result nayi bhasha mein, ek write', async () => {
  const { els, setLang } = bootFake();
  await settle();
  const card = els.get('card');
  els.get('validate').click();
  await settle(80);
  assert.equal(card.hidden, false);
  assert.match(card.innerHTML, /लेवल पूरा हो सकता है/);
  card.clearLogs();
  setLang('en');
  assert.equal(card.htmlWrites.length, 1, `ek hi write: ${JSON.stringify(card.htmlWrites)}`);
  assert.match(card.innerHTML, /Level can be finished/);
  assert.doesNotMatch(card.innerHTML, /लेवल पूरा/);
  assert.equal(card.hidden, false, 'card khula rahe');
  card.clearLogs();
  setLang('en'); // wahi bhasha dobara
  assert.deepEqual(card.htmlWrites, [], 'wahi bhasha par card dobara nahi likha');
  setLang('hinglish');
  assert.equal(card.htmlWrites.length, 1);
  assert.match(card.innerHTML, /Level poora ho sakta hai/);
  setLang('hi');
  assert.match(card.innerHTML, /लेवल पूरा हो सकता है/);
});

test('validate card: bhasha badalne par focus select par rahe, band karne par focus kholne wale par', async () => {
  const { doc, els, setLang } = bootFake();
  await settle();
  const card = els.get('card');
  const validateBtn = els.get('validate');
  validateBtn.click();
  await settle(80);
  assert.equal(doc.activeElement?.dataset, card.querySelector('[data-dismiss]').dataset,
    'card khulne par focus dismiss par (purana vyavhaar)');
  setLang('en');
  assert.equal(doc.activeElement, els.get('lang'),
    'bhasha badalne se focus card mein na kheenche');
  card.querySelector('[data-dismiss]').click();
  assert.equal(card.hidden, true);
  assert.equal(doc.activeElement, validateBtn,
    'band karne par focus asal kholne wale (validate) par, lang select par nahi');
});

test('validate card: focus card ke andar ho to naye dismiss par wahi focus bache', async () => {
  const { doc, els } = bootFake();
  await settle();
  const card = els.get('card');
  els.get('validate').click();
  await settle(80);
  const oldDismiss = card.querySelector('[data-dismiss]');
  oldDismiss.focus();
  const lang = els.get('lang');
  lang.value = 'en';
  lang.fire('change', {}); // focus card mein hi rakha (programmatic badlaav)
  const newDismiss = card.querySelector('[data-dismiss]');
  assert.notEqual(newDismiss, oldDismiss, 'naya button bana');
  assert.equal(doc.activeElement, newDismiss, 'focus naye dismiss par gaya');
  assert.match(card.innerHTML, /Level can be finished/);
});

test('band card bhasha badalne par nahi khulta, koi write nahi', async () => {
  const { els, setLang } = bootFake();
  await settle();
  const card = els.get('card');
  els.get('validate').click();
  await settle(80);
  card.querySelector('[data-dismiss]').click();
  assert.equal(card.hidden, true);
  card.clearLogs();
  setLang('en');
  assert.equal(card.hidden, true, 'band card band rahe');
  assert.deepEqual(card.htmlWrites, [], 'band card par koi write nahi');
  // Dobara kholo to nayi bhasha mein hi khule.
  els.get('validate').click();
  await settle(80);
  assert.match(card.innerHTML, /Level can be finished/);
});

// ---------------------------------------------------------------- help
test('keyboard help card khula: bhasha badle to help nayi bhasha mein', async () => {
  const { els, setLang } = bootFake();
  await settle();
  const card = els.get('card');
  els.get('game').fire('keydown', { key: '?', preventDefault() {} });
  assert.equal(card.hidden, false);
  assert.match(card.innerHTML, /कर्सर चलाओ/);
  card.clearLogs();
  setLang('hinglish');
  assert.equal(card.htmlWrites.length, 1);
  assert.match(card.innerHTML, /Cursor chalao/);
  assert.match(card.innerHTML, /Madad/);
  setLang('en');
  assert.match(card.innerHTML, /Move the cursor/);
  // Dismiss ab bhi kaam kare.
  card.querySelector('[data-dismiss]').click();
  assert.equal(card.hidden, true);
});

// ------------------------------------------------------------ signboard
test('signboard card khula (play): bhasha badle to board text + button nayi bhasha mein', async () => {
  const { app, els, setLang, stepFrame } = bootFake();
  await settle();
  const card = els.get('card');
  els.get('mode').click(); // play
  app.input.right = true;
  for (let i = 0; i < 240 && card.hidden; i += 1) stepFrame();
  app.input.right = false;
  assert.equal(card.hidden, false, 'board ke paas jaane par card khula');
  assert.match(card.innerHTML, /कूदकर सिक्के लो/);
  card.clearLogs();
  setLang('en');
  assert.equal(card.htmlWrites.length, 1);
  assert.match(card.innerHTML, /Jump for coins, open the door with the key/);
  assert.match(card.innerHTML, />OK</, 'dismiss button English');
  assert.equal(card.hidden, false);
  // Dismiss kaam kare, game aage badhe.
  card.querySelector('[data-action="dismiss-signboard"]').click();
  assert.equal(card.hidden, true);
});

test('rule showText card khula: bhasha badle to sandesh nayi bhasha mein', async () => {
  const { app, els, setLang, stepFrame } = bootFake();
  await settle();
  const card = els.get('card');
  app.editor.game.rules = [{
    id: 'r1', when: { event: 'gameStart' },
    then: { action: 'showText', textHi: 'शाबाश दोस्त!', textEn: 'Well done friend!' },
  }];
  els.get('mode').click(); // play: gameStart rule fire
  stepFrame();
  assert.equal(card.hidden, false, 'rule sandesh card khula');
  assert.match(card.innerHTML, /शाबाश दोस्त/);
  card.clearLogs();
  setLang('en');
  assert.equal(card.htmlWrites.length, 1);
  assert.match(card.innerHTML, /Well done friend/);
  assert.equal(card.hidden, false);
});

// ---------------------------------------------------------------- tour
test('onboarding tour khula: bhasha badle to wahi step nayi bhasha mein, button kaam karein', async () => {
  const { doc, els } = bootFake({ tour: true });
  await settle();
  const card = els.get('card');
  assert.equal(card.hidden, false, 'tour card khula');
  assert.match(card.innerHTML, /खेलुमा में स्वागत है/);
  card.querySelector('[data-action="next"]').click();
  assert.match(card.innerHTML, /कदम 2 \/ 6/);
  // Focus skip par rakho, phir bhasha badlo (focus card mein).
  card.querySelector('[data-action="skip"]').focus();
  card.clearLogs();
  const lang = els.get('lang');
  lang.value = 'en';
  lang.fire('change', {});
  assert.equal(card.htmlWrites.length, 1, 'ek hi write');
  assert.match(card.innerHTML, /Step 2 of 6/, 'wahi step, nayi bhasha');
  assert.match(card.innerHTML, /Start from a ready-made game/);
  assert.equal(doc.activeElement, card.querySelector('[data-action="skip"]'),
    'focus naye skip button par bacha');
  // Naye button wiring ke saath kaam karein: next -> step 3 English.
  card.querySelector('[data-action="next"]').click();
  assert.match(card.innerHTML, /Step 3 of 6/);
  assert.match(card.innerHTML, /Play or Edit/);
  // Back bhi.
  card.querySelector('[data-action="back"]').click();
  assert.match(card.innerHTML, /Step 2 of 6/);
  // Skip band kare; uske baad bhasha badalne par tour na jage.
  card.querySelector('[data-action="skip"]').click();
  assert.equal(card.hidden, true);
  card.clearLogs();
  lang.value = 'hi';
  lang.fire('change', {});
  assert.equal(card.hidden, true);
  assert.deepEqual(card.htmlWrites, []);
});

test('onboarding setLang: step/state wahi, bhasha nayi; galat bhasha Hindi', () => {
  const tour = createOnboarding({ storage: null, lang: 'hi' });
  tour.start();
  tour.next();
  assert.equal(tour.index, 1);
  tour.setLang('en');
  assert.equal(tour.lang, 'en');
  assert.equal(tour.index, 1, 'step nahi badla');
  assert.equal(tour.current().title, 'Start from a ready-made game');
  assert.match(tour.renderHTML(), /Step 2 of 6/);
  tour.setLang('hinglish');
  assert.match(tour.renderHTML(), /Kadam 2 \/ 6/);
  tour.setLang('bogus');
  assert.equal(tour.lang, 'hi');
  assert.match(tour.renderHTML(), /कदम 2 \/ 6/);
});

// ------------------------------------------------------- update banner
test('update prompt khula: setLang par nayi bhasha mein ek notify, state wahi', () => {
  const seen = [];
  const prompt = createUpdatePrompt({
    registration: { waiting: { postMessage() {} }, addEventListener() {} },
    serviceWorker: { controller: {}, addEventListener() {} },
    lang: 'hi',
    reload() {},
    onChange: (state, strings) => seen.push([state.status, strings.updateNow]),
  });
  prompt.watch();
  assert.deepEqual(seen, [['update-available', 'अभी अपडेट करो']]);
  prompt.setLang('en');
  assert.deepEqual(seen.at(-1), ['update-available', 'Update now']);
  assert.equal(prompt.state().status, 'update-available');
  const n = seen.length;
  prompt.setLang('en'); // wahi bhasha: dobara notify nahi
  assert.equal(seen.length, n);
  prompt.dismiss();
  const m = seen.length;
  prompt.setLang('hi'); // band prompt: notify nahi
  assert.equal(seen.length, m);
});

// ------------------------------------------------------------ wiring
test('app wiring: applyLang khula card + update banner + share-card caption re-render kare', () => {
  const app = read('src/app.js');
  assert.match(app, /if \(langChanged\) rerenderOpenCard\(\)/,
    'applyLang bhasha-badlaav par khula card re-render kare');
  assert.match(app, /updatePrompt\?\.setLang\?\.\(lang\)/,
    'khula update banner bhi nayi bhasha le');
  assert.match(app, /share-card-caption/,
    'share-card caption maujood hai');
  const applyLangBody = app.slice(app.indexOf('function applyLang()'),
    app.indexOf('if (langSelect)'));
  assert.match(applyLangBody, /lastShareCard/,
    'applyLang khule share-card panel ka caption nayi bhasha mein kare');
});
