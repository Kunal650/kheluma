// Wave 57 Task 349: focus trap aur. Wave 56 mein QR dialog Tab trap
// + card focus fix hua tha; is wave mein trap ke baaki kinare:
// Shift+Tab ulta chakkar, trap mein sirf ek focusable, koi focusable
// nahi (band button gayab/disabled/focus throw), band hone par focus
// opener par wapas, Escape band kare, do dialog ek ke upar ek (upar
// wala trap, ek Escape = ek dialog), bhasha badalne par focus na mare.
// Asal bug mile: (1) do QR dialog stacked hon to Escape dono band
// karta tha aur Tab wire-order se neeche wale par ja sakta tha — ab
// open-stack, sirf upar wala trap/Escape. (2) Koi focusable na ho to
// focus modal ke bahar atka rehta tha aur Tab roka jaata tha — ab
// overlay khud tabindex=-1 se focus leta hai. (3) Neeche wale card ka
// handled Escape (defaultPrevented) QR bhi band kar deta tha. (4) QR
// modal khula ho to naya card focus modal se bahar kheech leta tha aur
// band card focus opener (modal ke bahar) par bhejta tha.
// Normal hash pin 32c708e1 barkarar. Real phone / screen-reader
// UNTESTED; users 0, revenue ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyGame } from '../src/schema.js';
import { createSim, stepSim, simHash } from '../src/sim.js';
import { wireShareQrZoom } from '../src/qr.js';
import { boot } from '../src/app.js';

const mkTarget = (extra = {}) => {
  const h = {};
  return { h, ...extra,
    addEventListener(t, f) { (h[t] ??= []).push(f); },
    removeEventListener(t, f) { h[t] = (h[t] || []).filter((x) => x !== f); },
    // Asal browser jaisa: ek hi event object saare handler ko jaaye,
    // taaki preventDefault/handled nishaan agle handler ko dikhe.
    fire(t, ev = {}) {
      const event = { type: t, ...ev };
      for (const f of [...(h[t] || [])]) f(event);
    },
    count(t) { return (h[t] || []).length; } };
};
// QR unit fake: browser jaisa — disabled element focus nahi leta.
function qrSetup(doc, id, { close = true, disabled = false,
  closeThrows = false, closeGone = false } = {}) {
  const mk = (name) => {
    const el = mkTarget({ id: name, hidden: false, attrs: {},
      focusCount: 0, isConnected: true });
    el.setAttribute = (k, v) => { el.attrs[k] = v; };
    el.focus = () => {
      el.focusCount += 1;
      if (!el.disabled) doc.activeElement = el;
    };
    return el;
  };
  const zoom = mk(`${id}-zoom`);
  const overlay = mk(`${id}-overlay`);
  const closeBtn = close ? mk(`${id}-close`) : null;
  if (closeBtn) {
    closeBtn.disabled = disabled;
    if (closeThrows) closeBtn.focus = () => { throw new Error('x'); };
    if (closeGone) { // DOM se gaya: focus lage hi nahi
      closeBtn.isConnected = false;
      closeBtn.focus = () => { closeBtn.focusCount += 1; };
    }
  }
  overlay.hidden = true;
  overlay.contains = (el) => el === closeBtn;
  const q = wireShareQrZoom({ zoomButton: zoom, overlay,
    closeButton: closeBtn, doc });
  return { zoom, overlay, closeBtn, q };
}
function qrDoc() {
  const doc = mkTarget({ activeElement: null });
  doc.body = { id: 'body' };
  doc.activeElement = doc.body;
  return doc;
}
const tab = (doc, shiftKey = false) => {
  let prevented = 0;
  doc.fire('keydown', { key: 'Tab', shiftKey,
    preventDefault: () => { prevented += 1; } });
  return prevented;
};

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

test('sirf ek focusable: Tab/Shift+Tab ulta-seedha chakkar wahi atke', () => {
  const doc = qrDoc();
  const { zoom, overlay, closeBtn, q } = qrSetup(doc, 'a');
  zoom.focus();
  q.open();
  assert.equal(doc.activeElement, closeBtn, 'khulne par band button');
  assert.equal(zoom.attrs['aria-expanded'], 'true');
  for (let i = 0; i < 5; i++) {
    assert.equal(tab(doc), 1, 'Tab roka gaya');
    assert.equal(doc.activeElement, closeBtn, `Tab chakkar ${i}`);
    assert.equal(tab(doc, true), 1, 'Shift+Tab roka gaya');
    assert.equal(doc.activeElement, closeBtn, `Shift+Tab chakkar ${i}`);
  }
  // Focus kisi tarah bahar chala jaaye (body/text dabba) to dono
  // disha ke Tab use trap ke andar wapas kheeche, bahar na jaane de.
  const input = { id: 'input' };
  doc.activeElement = input;
  assert.equal(tab(doc, true), 1);
  assert.equal(doc.activeElement, closeBtn, 'Shift+Tab andar kheeche');
  doc.activeElement = doc.body;
  assert.equal(tab(doc), 1);
  assert.equal(doc.activeElement, closeBtn, 'Tab andar kheeche');
  // Escape band kare, focus opener par wapas.
  doc.fire('keydown', { key: 'Escape' });
  assert.equal(overlay.hidden, true);
  assert.equal(doc.activeElement, zoom, 'opener par wapas');
  assert.equal(zoom.attrs['aria-expanded'], 'false');
  // Band haal: Tab/Shift+Tab/Escape kuch na roke, focus na kheeche.
  assert.equal(tab(doc), 0);
  assert.equal(tab(doc, true), 0);
  doc.activeElement = input;
  doc.fire('keydown', { key: 'Escape' });
  q.close();
  assert.equal(doc.activeElement, input, 'band dialog focus na kheeche');
});

test('koi focusable nahi: overlay khud focus le, trap atke nahi', () => {
  for (const opts of [{ close: false }, { disabled: true },
    { closeThrows: true }, { closeGone: true }]) {
    const doc = qrDoc();
    const { zoom, overlay, q } = qrSetup(doc, 'a', opts);
    zoom.focus();
    q.open();
    assert.equal(doc.activeElement, overlay,
      `focus modal ke andar ${JSON.stringify(opts)}`);
    assert.equal(overlay.tabIndex, -1, 'overlay programmatic focusable');
    assert.equal(tab(doc), 1);
    assert.equal(doc.activeElement, overlay, 'Tab overlay par hi');
    assert.equal(tab(doc, true), 1);
    assert.equal(doc.activeElement, overlay, 'Shift+Tab overlay par hi');
    doc.fire('keydown', { key: 'Escape' });
    assert.equal(overlay.hidden, true, 'Escape band kare');
    assert.equal(doc.activeElement, zoom, 'opener par wapas');
  }
  // Band button baad mein enable ho jaaye to agla Tab usi par jaaye.
  const doc = qrDoc();
  const a = qrSetup(doc, 'a', { disabled: true });
  a.zoom.focus();
  a.q.open();
  assert.equal(doc.activeElement, a.overlay);
  a.closeBtn.disabled = false;
  assert.equal(tab(doc), 1);
  assert.equal(doc.activeElement, a.closeBtn, 'enable hote hi trap wahi');
});

test('band hone ke raaste: click/backdrop/Escape, opener gaya ho to bhi', () => {
  const doc = qrDoc();
  const a = qrSetup(doc, 'a');
  a.zoom.fire('click', {});
  assert.equal(a.overlay.hidden, false, 'zoom click khole');
  assert.equal(doc.activeElement, a.closeBtn);
  a.closeBtn.fire('click', {});
  assert.equal(a.overlay.hidden, true, 'band button click band kare');
  assert.equal(doc.activeElement, a.zoom, 'opener par wapas');
  a.q.open();
  a.overlay.fire('click', { target: a.closeBtn });
  assert.equal(a.overlay.hidden, false, 'andar click band na kare');
  a.overlay.fire('click', { target: a.overlay });
  assert.equal(a.overlay.hidden, true, 'backdrop click band kare');
  assert.equal(doc.activeElement, a.zoom);
  // Opener DOM se gaya ho: band par use focus karne ki koshish na ho,
  // throw bhi na ho (browser focus body par gira dega).
  a.q.open();
  a.zoom.isConnected = false;
  const before = a.zoom.focusCount;
  a.q.close();
  assert.equal(a.overlay.hidden, true);
  assert.equal(a.zoom.focusCount, before, 'gaye opener ko focus nahi');
  // Do baar open, ek Escape: band ho jaaye, trap bacha na rahe.
  a.zoom.isConnected = true;
  a.q.open();
  a.q.open();
  doc.fire('keydown', { key: 'Escape' });
  assert.equal(a.overlay.hidden, true);
  assert.equal(tab(doc), 0, 'dohre open ka trap bacha nahi');
  // Bahar se hidden=false karke khola gaya dialog bhi trap kare.
  a.overlay.hidden = false;
  doc.activeElement = doc.body;
  assert.equal(tab(doc), 1);
  assert.equal(doc.activeElement, a.closeBtn);
  doc.fire('keydown', { key: 'Escape' });
  assert.equal(a.overlay.hidden, true);
});

test('do dialog ek ke upar ek: upar wala trap, ek Escape ek dialog', () => {
  const doc = qrDoc();
  // Wire order A phir B, par khulne ka order B phir A (A upar):
  // purana code Tab B (neeche) par bhejta tha.
  const a = qrSetup(doc, 'a');
  const b = qrSetup(doc, 'b');
  b.zoom.focus();
  b.q.open();
  a.zoom.focus();
  a.q.open();
  assert.equal(doc.activeElement, a.closeBtn, 'upar wale A par focus');
  assert.equal(tab(doc), 1);
  assert.equal(doc.activeElement, a.closeBtn, 'Tab upar wale mein atke');
  assert.equal(tab(doc, true), 1);
  assert.equal(doc.activeElement, a.closeBtn, 'Shift+Tab bhi upar wale mein');
  doc.fire('keydown', { key: 'Escape' });
  assert.equal(a.overlay.hidden, true, 'Escape sirf upar wala band kare');
  assert.equal(b.overlay.hidden, false, 'neeche wala khula rahe');
  assert.equal(doc.activeElement, a.zoom, 'A ke opener par wapas');
  // Ab neeche wala trap kare.
  assert.equal(tab(doc), 1);
  assert.equal(doc.activeElement, b.closeBtn, 'ab B ka trap');
  doc.fire('keydown', { key: 'Escape' });
  assert.equal(b.overlay.hidden, true);
  assert.equal(doc.activeElement, b.zoom, 'B ke opener par wapas');
  assert.equal(tab(doc), 0, 'dono band, trap khatm');
  // Upar wala bahar se chhup jaaye (hidden=true) to neeche wala
  // trap phir chale, mare nahi.
  b.q.open();
  a.q.open();
  a.overlay.hidden = true;
  doc.activeElement = doc.body;
  assert.equal(tab(doc), 1);
  assert.equal(doc.activeElement, b.closeBtn, 'prune ke baad B trap kare');
  b.q.close();
});

test('neeche wale ka handled Escape upar wala dialog band na kare', () => {
  const doc = qrDoc();
  const a = qrSetup(doc, 'a');
  a.zoom.focus();
  a.q.open();
  // Card ka Escape handler pehle chala, preventDefault kar diya;
  // wahi event bubble hokar doc tak aaya.
  doc.fire('keydown', { key: 'Escape', defaultPrevented: true,
    preventDefault() {} });
  assert.equal(a.overlay.hidden, false, 'ek Escape, ek hi dialog band');
  assert.equal(doc.activeElement, a.closeBtn, 'focus trap mein hi');
  doc.fire('keydown', { key: 'Escape' });
  assert.equal(a.overlay.hidden, true, 'agla Escape QR band kare');
  assert.equal(doc.activeElement, a.zoom);
});
// ------------------------------------------------------------ app fake DOM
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
const escapeBubble = (card, doc) => {
  const ev = { key: 'Escape', defaultPrevented: false,
    preventDefault() { this.defaultPrevented = true; } };
  card.fire('keydown', ev); // card handler, phir bubble doc tak
  doc.fire('keydown', ev);
  return ev;
};

test('app stacked: card ke upar QR modal, trap upar wale ka', async () => {
  const boot1 = bootFake();
  const { doc, els } = boot1;
  await settle();
  const card = els.get('card');
  const canvas = els.get('game');
  canvas.focus();
  canvas.fire('keydown', { key: '?', preventDefault() {} });
  assert.equal(card.hidden, false, 'help card khula');
  assert.equal(doc.activeElement, card.querySelector('[data-dismiss]'));
  const q = wireQrOnBoot(boot1);
  const zoom = els.get('share-qr-zoom');
  const overlay = els.get('share-qr-overlay');
  const closeBtn = els.get('share-qr-close');
  zoom.focus();
  q.open();
  assert.equal(doc.activeElement, closeBtn, 'QR khulne par band button');
  assert.equal(card.hidden, false, 'neeche card khula rahe');
  let prevented = 0;
  doc.fire('keydown', { key: 'Tab', shiftKey: true,
    preventDefault: () => { prevented += 1; } });
  assert.equal(prevented, 1);
  assert.equal(doc.activeElement, closeBtn, 'Shift+Tab modal mein atke');
  // Modal khula ho to naya card (validate) focus bahar na kheeche.
  els.get('validate').fire('click', {});
  await settle(80);
  assert.equal(card.hidden, false, 'validate card dikha');
  assert.equal(doc.activeElement, closeBtn, 'focus modal se churaaya nahi');
  // Focus card dismiss par ho aur Escape aaye: sirf card band ho,
  // QR khula rahe, focus modal ke band button par jaaye.
  card.querySelector('[data-dismiss]').focus();
  escapeBubble(card, doc);
  assert.equal(card.hidden, true, 'Escape se card band');
  assert.equal(overlay.hidden, false, 'QR ab bhi khula, do band nahi');
  assert.equal(doc.activeElement, closeBtn,
    'focus modal ke andar wapas, opener par nahi');
  // Agla Escape QR band kare, focus opener zoom par.
  doc.fire('keydown', { key: 'Escape' });
  assert.equal(overlay.hidden, true);
  assert.equal(doc.activeElement, zoom, 'opener par wapas');
  // QR phir khule aur card neeche khule: Escape (focus modal mein)
  // sirf QR band kare, card bacha rahe, trap khatm ho jaaye.
  q.open();
  canvas.fire('keydown', { key: '?', preventDefault() {} });
  assert.equal(card.hidden, false, 'card neeche khula');
  assert.equal(doc.activeElement, closeBtn, 'focus modal mein hi raha');
  doc.fire('keydown', { key: 'Escape' });
  assert.equal(overlay.hidden, true, 'Escape upar wala QR band kare');
  assert.equal(card.hidden, false, 'card bacha raha');
  assert.equal(doc.activeElement, zoom);
  prevented = 0;
  doc.fire('keydown', { key: 'Tab',
    preventDefault: () => { prevented += 1; } });
  assert.equal(prevented, 0, 'modal band, Tab azaad');
  card.querySelector('[data-dismiss]').fire('click', {});
  assert.equal(card.hidden, true);
  assert.equal(doc.activeElement, zoom, 'band card focus na kheeche');
});

test('bhasha badalne par trap/card focus mare nahi', async () => {
  const boot1 = bootFake();
  const { doc, els, setLang } = boot1;
  await settle();
  const card = els.get('card');
  const canvas = els.get('game');
  canvas.focus();
  canvas.fire('keydown', { key: '?', preventDefault() {} });
  const oldDismiss = card.querySelector('[data-dismiss]');
  assert.equal(doc.activeElement, oldDismiss);
  setLang('en', { focusLang: false });
  const newDismiss = card.querySelector('[data-dismiss]');
  assert.notEqual(newDismiss, oldDismiss, 'card naya node bana');
  assert.equal(doc.activeElement, newDismiss,
    'bhasha par focus naye dismiss par, body par nahi gira');
  // QR modal kholo, bhasha badlo: band button node bachta hai,
  // focus wahi rahe aur trap chalta rahe.
  const q = wireQrOnBoot(boot1);
  const zoom = els.get('share-qr-zoom');
  const overlay = els.get('share-qr-overlay');
  const closeBtn = els.get('share-qr-close');
  zoom.focus();
  q.open();
  assert.equal(doc.activeElement, closeBtn);
  setLang('hi', { focusLang: false });
  assert.equal(overlay.hidden, false, 'bhasha par modal band nahi hua');
  assert.equal(doc.activeElement, closeBtn, 'bhasha par focus mara nahi');
  let prevented = 0;
  doc.fire('keydown', { key: 'Tab', shiftKey: true,
    preventDefault: () => { prevented += 1; } });
  assert.equal(prevented, 1, 'bhasha ke baad bhi trap');
  assert.equal(doc.activeElement, closeBtn);
  setLang('hinglish', { focusLang: false });
  assert.equal(doc.activeElement, closeBtn, 'doosri bhasha par bhi focus');
  doc.fire('keydown', { key: 'Escape' });
  assert.equal(overlay.hidden, true, 'Escape band kare');
  assert.equal(doc.activeElement, zoom, 'opener par wapas');
  assert.equal(card.hidden, false, 'neeche card ab bhi khula');
  // Card dismiss par focus karke bhasha chakkar: har baar naya
  // dismiss focus le, aakhir Escape opener canvas par le jaaye.
  card.querySelector('[data-dismiss]').focus();
  setLang('en', { focusLang: false });
  assert.equal(doc.activeElement, card.querySelector('[data-dismiss]'));
  setLang('hi', { focusLang: false });
  assert.equal(doc.activeElement, card.querySelector('[data-dismiss]'));
  escapeBubble(card, doc);
  assert.equal(card.hidden, true);
  assert.equal(doc.activeElement, canvas, 'band par opener canvas');
});
