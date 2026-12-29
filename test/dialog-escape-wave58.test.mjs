// Wave 58 Task 354: dialog Escape aur. Wave 57 mein focus trap +
// stacked QR/card Escape fix hua tha; is wave mein Escape ke baaki
// kinare: focus card ke bahar ho, Escape dabaye rakho (repeat),
// modifier/composing/typing wala Escape, opener gaya/disabled/
// chhupa/throw kare, koi focusable nahi, card vs modal (band
// button disabled ho to focus modal ke bahar na jaaye), card ke
// upar card (replace, purana wapas nahi).
// Asal bug mile: (1) card non-modal hai, focus Tab se bahar jaaye
// ya QR band hone ke baad neeche card bache to Escape card band
// hi nahi karta tha (handler sirf cardEl par tha) — ab doc par
// bhi, modal/typing/composing/modifier guard ke saath, ek Escape
// = ek dialog barkarar. (2) Escape dabaye rakhne par repeat dusra
// dialog bhi band kar deta tha. (3) QR modal ka band button
// disabled ho to band card ka focus opener (modal ke bahar) par
// jaata tha, trap tootta tha — ab overlay khud focus leta hai.
// (4) Opener gaya/disabled/chhupa ho ya focus throw kare to focus
// body par girta tha — ab canvas par jaata hai. (5) Card mein koi
// focusable na ho to focus opener par atka rehta tha — ab card
// dabba tabindex=-1 se focus leta hai.
// help-overlay.js sirf data hai; help card bhi yahi card hai,
// <details> wali madad non-modal disclosure hai (doc mein seema).
// Normal hash pin 32c708e1 barkarar. Real phone / screen-reader
// UNTESTED; users 0, revenue \u20b90, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyGame } from '../src/schema.js';
import { createSim, stepSim, simHash } from '../src/sim.js';
import { wireShareQrZoom } from '../src/qr.js';
import { boot } from '../src/app.js';

class El {
  constructor(id = '') {
    this.id = id; this.listeners = {}; this.children = []; this.style = {};
    this.dataset = {}; this.hidden = false; this.value = '';
    this.width = 1024; this.height = 448;
    this.clientLeft = 0; this.clientTop = 0;
    this.clientWidth = 1024; this.clientHeight = 448;
    this.classList = { add() {}, remove() {}, toggle: (n, f) => !!f,
      contains: () => false };
    this._text = ''; this._html = ''; this._buttons = [];
    this.ownerDoc = null; this.focusCount = 0; this.isConnected = true;
    this._disabled = false;
    this.tagName = id === 'share-link' || id === 'share-card-copy'
      ? 'INPUT' : id === 'lang' ? 'SELECT' : id === 'game' ? 'CANVAS'
        : 'BUTTON';
  }
  get disabled() { return this._disabled; }
  set disabled(v) {
    this._disabled = !!v;
    // Asal browser: focused button disable hote hi focus body par.
    if (this._disabled && this.ownerDoc?.activeElement === this) {
      this.ownerDoc.activeElement = this.ownerDoc.body;
    }
  }
  get textContent() { return this._text; }
  set textContent(v) { this._text = String(v); }
  get innerHTML() { return this._html; }
  set innerHTML(v) {
    this._html = String(v);
    this.children = [];
    this._buttons = [...String(v).matchAll(/<button\b([^>]*)>/g)].map((m) => {
      const b = new El('card-button');
      b.ownerDoc = this.ownerDoc;
      const action = m[1].match(/data-action="([^"]+)"/);
      if (action) b.dataset.action = action[1];
      const touch = m[1].match(/data-touch="([^"]+)"/);
      if (touch) b.dataset.touch = touch[1];
      if (/\bdata-dismiss\b/.test(m[1])) b.attrs = { 'data-dismiss': '' };
      b._disabled = /\bdisabled\b/.test(m[1]);
      return b;
    });
  }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  removeEventListener(t, f) {
    const a = this.listeners[t] ?? []; const i = a.indexOf(f);
    if (i >= 0) a.splice(i, 1);
  }
  setAttribute(k, v) { (this.attrs ??= {})[k] = String(v); }
  getAttribute(k) {
    if (k === 'data-touch') return this.dataset.touch ?? null;
    return this.attrs?.[k] ?? null;
  }
  hasAttribute(k) { return !!this.attrs && k in this.attrs; }
  removeAttribute(k) { if (this.attrs) delete this.attrs[k]; }
  appendChild(c) { this.children.push(c); return c; }
  append(...c) { this.children.push(...c); }
  replaceChildren(...c) { this.children = [...c]; }
  _matchButton(sel) {
    const s = sel.trim();
    if (s === '[data-dismiss]') {
      return this._buttons.find((b) => b.hasAttribute('data-dismiss')) ?? null;
    }
    if (s === '[data-action]') {
      return this._buttons.find((b) => b.dataset.action) ?? null;
    }
    let m = s.match(/^\[data-action="([^"]+)"\]$/);
    if (m) return this._buttons.find((b) => b.dataset.action === m[1]) ?? null;
    m = s.match(/^\[data-touch="([^"]+)"\]$/);
    if (m) return this._buttons.find((b) => b.dataset.touch === m[1]) ?? null;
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
    if (sel === '[data-action]') {
      return this._buttons.filter((b) => b.dataset.action);
    }
    if (sel === '[data-touch]') {
      return this._buttons.filter((b) => b.dataset.touch);
    }
    if (sel === 'button') return [...this.children, ...this._buttons];
    return [];
  }
  contains(el) { return this.children.includes(el) || this._buttons.includes(el); }
  getContext() {
    return new Proxy({}, {
      get: (o, k) => (k === 'canvas' ? this : () => {}),
      set: () => true });
  }
  getBoundingClientRect() {
    return { left: 0, top: 0, width: 1024, height: 448 };
  }
  setPointerCapture() {}
  focus() {
    this.focusCount += 1;
    if (this.ownerDoc) this.ownerDoc.activeElement = this;
  }
  select() {} scrollIntoView() {}
  click() {
    if (this.ownerDoc) this.ownerDoc.activeElement = this;
    this.fire('click', {});
  }
  fire(t, ev) { for (const f of [...(this.listeners[t] ?? [])]) f(ev); }
}
const HIDDEN_AT_BOOT = new Set([
  'card', 'draft-banner', 'tab-conflict-banner', 'backup-banner',
  'update-banner', 'win-share', 'tutorial', 'palette', 'share-card',
  'remix', 'install', 'share-link', 'share-qr', 'share-qr-zoom',
  'share-qr-overlay', 'landing-share-notice',
]);
function bootFake() {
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
    prompt: () => null, confirm: () => true,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    requestAnimationFrame: (cb) => { cb(); return 0; },
  });
  const toolBtns = ['paint', 'erase', 'fill', 'entity'].map((tool) => {
    const b = new El(`tool-${tool}`); b.dataset.tool = tool; return b;
  });
  const doc = new El('doc');
  Object.assign(doc, {
    defaultView: view, documentElement: new El('html'),
    body: new El('body'), activeElement: null,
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
  doc.activeElement = doc.body;
  view.document = doc;
  let rafCb = null;
  globalThis.requestAnimationFrame = (cb) => { rafCb = cb; return 1; };
  const app = boot(doc);
  void rafCb;
  const setLang = (code, { focusLang = true } = {}) => {
    const lang = doc.getElementById('lang');
    lang.value = code;
    if (focusLang) doc.activeElement = lang;
    lang.fire('change', {});
  };
  return { app, doc, els, view, setLang, getEl: (id) => doc.getElementById(id) };
}

const settle = (ms = 60) => new Promise((r) => setTimeout(r, ms));
function wireQrOnBoot({ doc, getEl }) {
  return wireShareQrZoom({
    qrEl: getEl('share-qr'), zoomButton: getEl('share-qr-zoom'),
    overlay: getEl('share-qr-overlay'),
    closeButton: getEl('share-qr-close'), doc,
  });
}
// Asal browser jaisa bubble: ek hi event card se doc tak jaaye.
const escapeBubble = (card, doc, extra = {}) => {
  const ev = { key: 'Escape', defaultPrevented: false, ...extra,
    preventDefault() { this.defaultPrevented = true; } };
  card.fire('keydown', ev);
  doc.fire('keydown', ev);
  return ev;
};
const escapeDoc = (doc, extra = {}) => {
  const ev = { key: 'Escape', defaultPrevented: false, ...extra,
    preventDefault() { this.defaultPrevented = true; } };
  doc.fire('keydown', ev);
  return ev;
};
async function helpCard() {
  const b = bootFake();
  await settle();
  const card = b.els.get('card');
  const canvas = b.els.get('game');
  canvas.focus();
  canvas.fire('keydown', { key: '?', preventDefault() {} });
  assert.equal(card.hidden, false, 'help card khula');
  assert.equal(b.doc.activeElement, card.querySelector('[data-dismiss]'));
  return { ...b, card, canvas };
}

test('normal hash barkarar: mila-jula 180 tick run pin 32c708e1', () => {
  const g = createEmptyGame({ name: 'A' });
  g.entities.push(
    { id: 'e1', type: 'enemy', x: 8, y: 10, props: { speed: 60, range: 3 } },
    { id: 'p1', type: 'movingPlatform', x: 5, y: 8,
      props: { wTiles: 3, distance: 2, speed: 60 } },
  );
  g.settings = { lives: 3, timeLimitSec: 60 };
  const s = createSim(g);
  for (let i = 0; i < 90; i++) stepSim(s, { right: true });
  for (let i = 0; i < 30; i++) stepSim(s, { right: true, jump: true });
  for (let i = 0; i < 60; i++) stepSim(s, {});
  assert.equal(simHash(s), '32c708e1');
});

test('focus card ke bahar ho to bhi Escape card band kare', async () => {
  const { doc, els, card, canvas } = await helpCard();
  // Card non-modal: Tab azaad hai, roka nahi jaata.
  let prevented = 0;
  doc.fire('keydown', { key: 'Tab',
    preventDefault: () => { prevented += 1; } });
  assert.equal(prevented, 0, 'card mein Tab trap nahi');
  // Focus toolbar par chala gaya: Escape card band kare, par
  // zinda focus ko opener par kheeche nahi.
  const validate = els.get('validate');
  validate.focus();
  const ev = escapeDoc(doc);
  assert.equal(ev.defaultPrevented, true, 'Escape sambhaala gaya');
  assert.equal(card.hidden, true, 'bahar focus par bhi card band');
  assert.equal(doc.activeElement, validate, 'focus kheeche nahi');
  // Kuch khula nahi: Escape azaad, roka na jaaye.
  assert.equal(escapeDoc(doc).defaultPrevented, false);
  // Focus body par gira ho: Escape band kare, focus opener par.
  canvas.focus();
  canvas.fire('keydown', { key: '?', preventDefault() {} });
  assert.equal(card.hidden, false);
  doc.activeElement = doc.body;
  escapeDoc(doc);
  assert.equal(card.hidden, true);
  assert.equal(doc.activeElement, canvas, 'opener canvas par wapas');
});

test('stacked: QR band hone ke baad neeche wala card Escape se band', async () => {
  const b = await helpCard();
  const { doc, els, card } = b;
  const q = wireQrOnBoot(b);
  const zoom = els.get('share-qr-zoom');
  const overlay = els.get('share-qr-overlay');
  const closeBtn = els.get('share-qr-close');
  zoom.focus();
  q.open();
  assert.equal(doc.activeElement, closeBtn);
  // Pehla Escape: sirf upar wala QR band, card bacha rahe.
  escapeDoc(doc);
  assert.equal(overlay.hidden, true, 'QR band');
  assert.equal(card.hidden, false, 'card bacha raha');
  assert.equal(doc.activeElement, zoom, 'focus zoom par');
  // Dusra Escape focus zoom (card ke bahar) se: ab card band ho.
  // Wave 57 tak ye Escape kuch nahi karta tha, card atka rehta tha.
  escapeDoc(doc);
  assert.equal(card.hidden, true, 'dusra Escape card band kare');
  assert.equal(doc.activeElement, zoom, 'zinda focus kheeche nahi');
});

test('Escape dabaye rakho: repeat dusra dialog band na kare', async () => {
  const b = await helpCard();
  const { doc, els, card, canvas } = b;
  const q = wireQrOnBoot(b);
  const zoom = els.get('share-qr-zoom');
  const overlay = els.get('share-qr-overlay');
  zoom.focus();
  q.open();
  // Focus card dismiss par: pehla Escape card band kare, focus
  // modal band button par; dabaye rakha repeat QR band na kare.
  card.querySelector('[data-dismiss]').focus();
  escapeBubble(card, doc);
  assert.equal(card.hidden, true, 'card band');
  assert.equal(overlay.hidden, false, 'QR khula');
  assert.equal(doc.activeElement, els.get('share-qr-close'));
  const rep = escapeDoc(doc, { repeat: true });
  assert.equal(rep.defaultPrevented, true, 'repeat roka gaya');
  assert.equal(overlay.hidden, false, 'repeat se QR band nahi');
  escapeDoc(doc); // taaza Escape
  assert.equal(overlay.hidden, true, 'taaza Escape QR band kare');
  assert.equal(doc.activeElement, zoom);
  // Ulti disha: QR upar, card neeche. Pehla Escape QR band kare,
  // repeat neeche wala card band na kare, taaza Escape kare.
  canvas.focus();
  canvas.fire('keydown', { key: '?', preventDefault() {} });
  assert.equal(card.hidden, false);
  q.open();
  escapeDoc(doc);
  assert.equal(overlay.hidden, true, 'QR band');
  assert.equal(card.hidden, false, 'card bacha');
  escapeDoc(doc, { repeat: true });
  assert.equal(card.hidden, false, 'repeat se card band nahi');
  escapeDoc(doc);
  assert.equal(card.hidden, true, 'taaza Escape card band kare');
  // Akela card dabaye rakha Escape se band na ho (pehla press
  // kahin aur gaya ho), taaza press band kare.
  canvas.focus();
  canvas.fire('keydown', { key: '?', preventDefault() {} });
  escapeBubble(card, doc, { repeat: true });
  assert.equal(card.hidden, false, 'repeat card band na kare');
  escapeBubble(card, doc);
  assert.equal(card.hidden, true);
  assert.equal(doc.activeElement, canvas);
});

test('modifier/composing/handla Escape card band na kare, Shift kare', async () => {
  const { doc, card, canvas } = await helpCard();
  for (const extra of [{ ctrlKey: true }, { metaKey: true },
    { altKey: true }, { isComposing: true }, { keyCode: 229 },
    { defaultPrevented: true }]) {
    const ev = escapeBubble(card, doc, extra);
    assert.equal(card.hidden, false,
      `Escape band na kare ${JSON.stringify(extra)}`);
    if (!extra.defaultPrevented) {
      assert.equal(ev.defaultPrevented, false, 'roka bhi na jaaye');
    }
  }
  // Shift+Escape saada Escape jaisa hai (input.js niyam).
  escapeBubble(card, doc, { shiftKey: true });
  assert.equal(card.hidden, true, 'Shift+Escape band kare');
  assert.equal(doc.activeElement, canvas);
});

test('typing dabbe mein Escape usi ka hai, card band na ho', async () => {
  const { doc, els, card, canvas } = await helpCard();
  for (const id of ['lang', 'share-link']) { // SELECT, INPUT
    const node = els.get(id) ?? doc.getElementById(id);
    node.focus();
    const ev = escapeDoc(doc);
    assert.equal(card.hidden, false, `${id} mein Escape card band na kare`);
    assert.equal(ev.defaultPrevented, false, 'native Escape roka nahi');
  }
  // Dabbe se bahar aate hi Escape phir card ka hai.
  canvas.focus();
  escapeDoc(doc);
  assert.equal(card.hidden, true, 'bahar Escape card band kare');
  assert.equal(doc.activeElement, canvas, 'zinda focus kheeche nahi');
});

test('opener gaya/disabled/chhupa/throw: focus canvas par jaaye', async () => {
  for (const spoil of ['gone', 'disabled', 'hidden', 'throws']) {
    const b = bootFake();
    await settle();
    const { doc, els } = b;
    const card = els.get('card');
    const canvas = els.get('game');
    const validate = els.get('validate');
    validate.fire('click', {});
    await settle(80);
    assert.equal(card.hidden, false, `validate card khula (${spoil})`);
    assert.equal(doc.activeElement, card.querySelector('[data-dismiss]'));
    if (spoil === 'gone') validate.isConnected = false;
    if (spoil === 'disabled') validate.disabled = true;
    if (spoil === 'hidden') validate.hidden = true;
    if (spoil === 'throws') {
      validate.focus = () => { throw new Error('x'); };
    }
    escapeBubble(card, doc);
    assert.equal(card.hidden, true, `Escape band kare (${spoil})`);
    assert.equal(doc.activeElement, canvas,
      `opener ${spoil}: focus canvas par, body par nahi`);
  }
});

test('koi focusable nahi: card dabba focus le, Escape band kare', async () => {
  // Dismiss khulne ke baad disabled ho jaaye: focus body par
  // girta hai, phir bhi doc Escape card band karke opener par le jaaye.
  {
    const { doc, card, canvas } = await helpCard();
    card.querySelector('[data-dismiss]').disabled = true;
    assert.equal(doc.activeElement, doc.body, 'focus body par gira');
    escapeDoc(doc);
    assert.equal(card.hidden, true, 'Escape band kare');
    assert.equal(doc.activeElement, canvas, 'opener par wapas');
  }
  // Dismiss DOM se hi gaya ho: tab bhi Escape band kare.
  {
    const { doc, card, canvas } = await helpCard();
    card.innerHTML = '<p>madad</p>';
    doc.activeElement = doc.body;
    escapeDoc(doc);
    assert.equal(card.hidden, true);
    assert.equal(doc.activeElement, canvas);
  }
  // Khulte samay hi koi focusable na ho (dismiss disabled, aage
  // wala button nahi): card dabba khud tabindex=-1 se focus le.
  {
    const b = bootFake();
    await settle();
    const { doc, els } = b;
    const card = els.get('card');
    const canvas = els.get('game');
    const dead = new El('dead-dismiss');
    dead.ownerDoc = doc;
    dead.disabled = true;
    const realQuery = card.querySelector.bind(card);
    card.querySelector = (sel) => (String(sel).includes('data-dismiss')
      ? dead : null);
    canvas.focus();
    canvas.fire('keydown', { key: '?', preventDefault() {} });
    assert.equal(card.hidden, false, 'card khula');
    assert.equal(doc.activeElement, card, 'card dabba khud focus le');
    assert.equal(card.tabIndex, -1, 'programmatic focusable');
    card.querySelector = realQuery;
    escapeDoc(doc);
    assert.equal(card.hidden, true, 'Escape band kare');
    assert.equal(doc.activeElement, canvas, 'opener par wapas');
  }
});

test('card vs modal: band button disabled ho to focus overlay par', async () => {
  const b = await helpCard();
  const { doc, els, card } = b;
  const q = wireQrOnBoot(b);
  const zoom = els.get('share-qr-zoom');
  const overlay = els.get('share-qr-overlay');
  const closeBtn = els.get('share-qr-close');
  zoom.focus();
  q.open();
  assert.equal(doc.activeElement, closeBtn);
  closeBtn.disabled = true; // modal mein koi focusable nahi bacha
  card.querySelector('[data-dismiss]').focus();
  escapeBubble(card, doc);
  assert.equal(card.hidden, true, 'Escape card band kare');
  assert.equal(overlay.hidden, false, 'QR khula rahe, ek Escape ek dialog');
  assert.equal(doc.activeElement, overlay,
    'focus modal ke andar overlay par, opener zoom par nahi');
  assert.equal(overlay.tabIndex, -1);
  // Agla Escape QR band karke opener zoom par le jaaye.
  escapeDoc(doc);
  assert.equal(overlay.hidden, true, 'QR band');
  assert.equal(doc.activeElement, zoom, 'opener par wapas');
});

test('card ke upar card: replace ho, Escape par purana wapas na aaye', async () => {
  const { doc, els, card } = await helpCard();
  const validate = els.get('validate');
  validate.fire('click', {});
  await settle(80);
  assert.equal(card.hidden, false, 'validate card ne help ki jagah li');
  escapeBubble(card, doc);
  assert.equal(card.hidden, true, 'Escape band kare');
  assert.equal(doc.activeElement, validate, 'naye opener par wapas');
  // Dusra Escape purana help card wapas na laaye, roka bhi na jaaye.
  assert.equal(escapeDoc(doc).defaultPrevented, false);
  assert.equal(card.hidden, true, 'purana card wapas nahi aaya');
});
