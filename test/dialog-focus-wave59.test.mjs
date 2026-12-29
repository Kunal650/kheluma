// Wave 59 Task 359: dialog focus aur. Wave 58 mein card Escape ke
// kinare fix hue the; is wave mein bache hue focus kinare: QR modal
// ka modifier/composing/repeat Escape aur modifier Tab, QR opener
// disabled/chhupa/throw/focus-na-lage, stacked mein neeche wala
// band ho to upar wale ka focus, share panel band hone par khule
// QR modal ka focus/aria-expanded, bhasha badalne par card focus
// mare nahi, opener na ho/focus na lage to canvas ghar, aur export
// player ke card ko app wale niyam (Wave 58 mein chhoda tha).
// Normal hash pin 32c708e1 barkarar. Real phone / screen-reader
// UNTESTED; users 0, revenue ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEmptyGame } from '../src/schema.js';
import { createSim, stepSim, simHash } from '../src/sim.js';
import { wireShareQrZoom } from '../src/qr.js';
import { buildExportHtml, EXPORT_REQUIRED_MODULES } from '../src/exporter.js';
import { TEMPLATES } from '../src/templates.js';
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

// QR unit fake: browser jaisa — disabled/chhupa element focus nahi
// leta, focus() chup-chaap na lage to activeElement wahi rehta hai.
function qrUnit() {
  const doc = new El('doc');
  doc.body = new El('body');
  doc.activeElement = doc.body;
  const canvas = new El('game');
  canvas.ownerDoc = doc;
  doc.getElementById = (id) => (id === 'game' ? canvas : null);
  const mk = (id) => {
    const el = new El(id);
    el.ownerDoc = doc;
    el.focus = () => {
      el.focusCount += 1;
      if (!el.disabled && !el.hidden && el.isConnected !== false) {
        doc.activeElement = el;
      }
    };
    return el;
  };
  const setup = (id) => {
    const zoom = mk(`${id}-zoom`);
    const overlay = mk(`${id}-overlay`);
    const closeBtn = mk(`${id}-close`);
    overlay.hidden = true;
    overlay.contains = (el) => el === closeBtn;
    const q = wireShareQrZoom({ zoomButton: zoom, overlay,
      closeButton: closeBtn, doc });
    return { zoom, overlay, closeBtn, q };
  };
  const key = (extra) => {
    const ev = { defaultPrevented: false, ...extra,
      preventDefault() { this.defaultPrevented = true; } };
    doc.fire('keydown', ev);
    return ev;
  };
  return { doc, canvas, setup, key };
}

test('QR modal: modifier/composing Escape band na kare, repeat bhi nahi', () => {
  const { doc, setup, key } = qrUnit();
  const a = setup('a');
  a.zoom.focus();
  a.q.open();
  assert.equal(doc.activeElement, a.closeBtn);
  for (const extra of [{ ctrlKey: true }, { metaKey: true },
    { altKey: true }, { isComposing: true }, { keyCode: 229 }]) {
    const ev = key({ key: 'Escape', ...extra });
    assert.equal(a.overlay.hidden, false,
      `Escape band na kare ${JSON.stringify(extra)}`);
    assert.equal(ev.defaultPrevented, false, 'roka bhi na jaaye');
    assert.equal(doc.activeElement, a.closeBtn, 'focus modal mein');
  }
  // Dabaye rakha Escape (pehla press kahin aur gaya ho): repeat
  // modal band na kare, par roka jaaye taaki neeche na jaaye.
  const rep = key({ key: 'Escape', repeat: true });
  assert.equal(a.overlay.hidden, false, 'repeat band na kare');
  assert.equal(rep.defaultPrevented, true, 'repeat roka gaya');
  // Shift+Escape saada Escape jaisa band kare, opener par wapas.
  key({ key: 'Escape', shiftKey: true });
  assert.equal(a.overlay.hidden, true, 'Shift+Escape band kare');
  assert.equal(doc.activeElement, a.zoom, 'opener par wapas');
});

test('QR trap: modifier/composing Tab roka na jaaye, saada Tab atke', () => {
  const { doc, setup, key } = qrUnit();
  const a = setup('a');
  a.zoom.focus();
  a.q.open();
  for (const extra of [{ ctrlKey: true }, { metaKey: true },
    { altKey: true }, { isComposing: true }, { keyCode: 229 }]) {
    doc.activeElement = doc.body;
    const ev = key({ key: 'Tab', ...extra });
    assert.equal(ev.defaultPrevented, false,
      `Tab roka na jaaye ${JSON.stringify(extra)}`);
    assert.equal(doc.activeElement, doc.body, 'focus kheeche nahi');
  }
  // Saada Tab aur Shift+Tab trap mein hi atke (Wave 57 barkarar).
  for (const extra of [{}, { shiftKey: true }, { repeat: true }]) {
    doc.activeElement = doc.body;
    const ev = key({ key: 'Tab', ...extra });
    assert.equal(ev.defaultPrevented, true, 'Tab trap roke');
    assert.equal(doc.activeElement, a.closeBtn, 'focus andar wapas');
  }
  a.q.close(); // stack saaf: agla test is dialog se na takraaye
});

test('QR opener disabled/chhupa/gaya/throw/na-lage: focus canvas par', () => {
  for (const spoil of ['disabled', 'hidden', 'gone', 'throws', 'noland']) {
    const { doc, canvas, setup } = qrUnit();
    const a = setup('a');
    a.zoom.focus();
    a.q.open();
    assert.equal(doc.activeElement, a.closeBtn);
    if (spoil === 'disabled') a.zoom.disabled = true;
    if (spoil === 'hidden') a.zoom.hidden = true;
    if (spoil === 'gone') a.zoom.isConnected = false;
    if (spoil === 'throws') a.zoom.focus = () => { throw new Error('x'); };
    if (spoil === 'noland') a.zoom.focus = () => { a.zoom.focusCount += 1; };
    a.q.close();
    assert.equal(a.overlay.hidden, true, `band ho (${spoil})`);
    assert.equal(doc.activeElement, canvas,
      `opener ${spoil}: focus canvas ghar par, body par nahi`);
    assert.equal(a.zoom.attrs['aria-expanded'], 'false');
  }
  // Zinda bahar wala focus band hone par kheeche nahi (Wave 56).
  const { doc, setup } = qrUnit();
  const a = setup('a');
  const other = new El('other');
  other.ownerDoc = doc;
  a.q.open();
  other.focus();
  a.q.close();
  assert.equal(doc.activeElement, other, 'zinda focus kheeche nahi');
});

test('stacked QR: neeche wala band ho to upar wale ka focus na chhine', () => {
  const { doc, setup, key } = qrUnit();
  const a = setup('a');
  const b = setup('b');
  a.zoom.focus();
  a.q.open(); // neeche A
  b.zoom.focus();
  b.q.open(); // upar B
  assert.equal(doc.activeElement, b.closeBtn);
  // Focus body par gir gaya ho aur neeche wala A band ho jaaye:
  // focus A ke opener (B modal ke bahar) par na jaaye, B ke andar
  // wapas aaye. Pehle ye B ka trap tod deta tha.
  doc.activeElement = doc.body;
  a.q.close();
  assert.equal(a.overlay.hidden, true, 'A band');
  assert.equal(b.overlay.hidden, false, 'B khula');
  assert.equal(doc.activeElement, b.closeBtn, 'focus upar wale B mein');
  // Repeat Escape upar wala band na kare (stacked mein bhi).
  key({ key: 'Escape', repeat: true });
  assert.equal(b.overlay.hidden, false, 'repeat B band na kare');
  key({ key: 'Escape' });
  assert.equal(b.overlay.hidden, true, 'taaza Escape B band kare');
  assert.equal(doc.activeElement, b.zoom, 'B opener par wapas');
});

test('share panel band: khula QR modal focus/aria-expanded saaf kare', async () => {
  const b = bootFake();
  await settle();
  const { doc, els } = b;
  const q = wireQrOnBoot(b);
  const zoom = els.get('share-qr-zoom');
  const overlay = els.get('share-qr-overlay');
  const closeBtn = els.get('share-qr-close');
  const canvas = els.get('game');
  zoom.hidden = false;
  zoom.focus();
  q.open();
  assert.equal(doc.activeElement, closeBtn);
  assert.equal(zoom.attrs['aria-expanded'], 'true');
  // Theme badlaav share panel band karta hai (adopt/rename bhi
  // yahi raasta): overlay chhup jaata tha, focus band button par
  // mar kar body par girta tha, aria-expanded true atka rehta tha.
  const theme = els.get('theme-select') ?? doc.getElementById('theme-select');
  theme.value = 'haveli';
  theme.fire('change', { target: theme });
  assert.equal(overlay.hidden, true, 'overlay band');
  assert.equal(zoom.attrs['aria-expanded'], 'false', 'aria sync');
  assert.equal(doc.activeElement, canvas, 'focus canvas ghar par');
  // Zinda bahar wala focus ho to panel band hone par kheeche nahi.
  zoom.hidden = false;
  q.open();
  assert.equal(doc.activeElement, closeBtn);
  theme.focus();
  theme.value = 'mela';
  theme.fire('change', { target: theme });
  assert.equal(overlay.hidden, true);
  assert.equal(doc.activeElement, theme, 'zinda focus kheeche nahi');
  assert.equal(zoom.attrs['aria-expanded'], 'false');
});

test('card band: opener focus na lage ya opener hi na ho to canvas', async () => {
  // Opener ka focus() chup-chaap na lage (throw bhi na kare):
  // pehle focus mare hue dismiss par atka rehta tha.
  {
    const b = bootFake();
    await settle();
    const { doc, els } = b;
    const card = els.get('card');
    const canvas = els.get('game');
    const validate = els.get('validate');
    validate.fire('click', {});
    await settle(80);
    assert.equal(card.hidden, false, 'validate card khula');
    validate.focus = () => { validate.focusCount += 1; };
    escapeBubble(card, doc);
    assert.equal(card.hidden, true);
    assert.equal(doc.activeElement, canvas, 'focus canvas par');
  }
  // Card body focus se khula (opener record hi nahi): band hone
  // par focus body par na gire, canvas ghar jaaye.
  {
    const b = bootFake();
    await settle();
    const { doc, els } = b;
    const card = els.get('card');
    const canvas = els.get('game');
    assert.equal(doc.activeElement, doc.body);
    canvas.fire('keydown', { key: '?', preventDefault() {} });
    assert.equal(card.hidden, false, 'help card khula');
    assert.equal(doc.activeElement, card.querySelector('[data-dismiss]'));
    escapeBubble(card, doc);
    assert.equal(card.hidden, true);
    assert.equal(doc.activeElement, canvas, 'opener na ho to canvas');
  }
});

test('bhasha badlaav: card focus mare nahi, na-lage to card dabba', async () => {
  const { doc, card, setLang } = await helpCard();
  // Naya render ka dismiss focus na le paaye (disabled jaisa):
  // focus mare hue purane button par na atke, card dabbe par jaaye.
  const dead = new El('dead-dismiss');
  dead.ownerDoc = doc;
  dead.disabled = true;
  dead.focus = () => { dead.focusCount += 1; };
  const realQuery = card.querySelector.bind(card);
  card.querySelector = (sel) => (String(sel).includes('data-dismiss')
    ? dead : realQuery(sel));
  setLang('en', { focusLang: false });
  assert.equal(card.hidden, false, 'card khula raha');
  assert.equal(doc.activeElement, card, 'focus card dabbe par');
  assert.equal(card.tabIndex, -1, 'programmatic focusable');
  card.querySelector = realQuery;
  // Theek haal mein bhasha chakkar focus dismiss par hi rakhe.
  card.querySelector('[data-dismiss]').focus();
  setLang('hi', { focusLang: false });
  assert.equal(doc.activeElement, card.querySelector('[data-dismiss]'),
    'focus naye dismiss par');
});

// Export player harness (Wave 56 jaisa): asal export script chale.
function exportBoot() {
  const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = read(`../src/${name}.js`);
  }
  const out = buildExportHtml(TEMPLATES[0].game,
    { css: read('../styles.css'), jsModules });
  assert.equal(out.ok, true);
  return out.html.match(/<script>\n([\s\S]*)\n<\/script>/)[1];
}
function exportRun(script) {
  const ctx = new Proxy({}, {
    get: (t, k) => (k in t ? t[k] : () => {}),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const els = {};
  let fakeDocument = null;
  const makeEl = (id) => {
    const el = new El(id);
    el.tagName = id === 'music-volume' ? 'INPUT'
      : id === 'game' ? 'CANVAS' : 'BUTTON';
    el.cardBtn = null;
    el.touchBtns = null;
    el.getContext = () => ctx;
    el.contains = (other) => other === el.cardBtn ||
      (el.touchBtns || []).includes(other);
    el.querySelector = () => {
      if (!el.cardBtn) {
        el.cardBtn = makeEl('dismiss');
        el.cardBtn.ownerDoc = fakeDocument;
      }
      return el.cardBtn;
    };
    el.querySelectorAll = (selector) => {
      if (selector !== '[data-touch]') return [];
      if (!el.touchBtns) {
        el.touchBtns = [...el.innerHTML.matchAll(/data-touch="(\w+)"/g)]
          .map((m) => {
            const btn = makeEl(`touch-${m[1]}`);
            btn.dataset.touch = m[1];
            btn.ownerDoc = fakeDocument;
            return btn;
          });
      }
      return el.touchBtns;
    };
    return el;
  };
  for (const id of ['game', 'status', 'card', 'touch', 'restart', 'mute',
    'music-volume']) els[id] = makeEl(id);
  els.card.hidden = true;
  const view = new El('view');
  view.devicePixelRatio = 1;
  fakeDocument = new El('doc');
  fakeDocument.defaultView = view;
  fakeDocument.visibilityState = 'visible';
  fakeDocument.body = makeEl('body');
  fakeDocument.getElementById = (id) => els[id] ?? null;
  fakeDocument.createElement = () => makeEl('created');
  view.document = fakeDocument;
  for (const el of Object.values(els)) el.ownerDoc = fakeDocument;
  fakeDocument.body.ownerDoc = fakeDocument;
  fakeDocument.activeElement = fakeDocument.body;
  let rafCb = null;
  new Function('document', 'window', 'performance',
    'requestAnimationFrame', 'navigator', script)(
    fakeDocument, view, performance,
    (cb) => { rafCb = cb; return 1; }, {});
  let now = performance.now();
  const stepFrame = () => {
    now += 16.7;
    const cb = rafCb; rafCb = null;
    if (cb) cb(now);
  };
  const runToCard = () => {
    for (let i = 0; i < 600 && els.card.hidden; i++) stepFrame();
    assert.equal(els.card.hidden, false, 'signboard card khula');
  };
  const walkToCard = () => {
    view.fire('keydown', { code: 'ArrowRight', preventDefault() {} });
    runToCard();
    view.fire('keyup', { code: 'ArrowRight', preventDefault() {} });
  };
  const escape = (extra = {}) => {
    const ev = { key: 'Escape', defaultPrevented: false, ...extra,
      preventDefault() { this.defaultPrevented = true; } };
    els.card.fire('keydown', ev);
    fakeDocument.fire('keydown', ev);
    return ev;
  };
  return { els, doc: fakeDocument, view, runToCard, walkToCard, escape, stepFrame };
}

test('export card: bahar focus Escape, modifier/repeat/typing guard', () => {
  const script = exportBoot();
  const { els, doc, escape, walkToCard } = exportRun(script);
  els.restart.focus();
  walkToCard();
  assert.equal(doc.activeElement, els.card.cardBtn, 'dismiss par focus');
  for (const extra of [{ ctrlKey: true }, { metaKey: true },
    { altKey: true }, { isComposing: true }, { keyCode: 229 },
    { repeat: true }]) {
    const ev = escape(extra);
    assert.equal(els.card.hidden, false,
      `Escape band na kare ${JSON.stringify(extra)}`);
    if (!extra.repeat) {
      assert.equal(ev.defaultPrevented, false, 'roka bhi na jaaye');
    }
  }
  // Focus card ke bahar (mute) ho to bhi Escape band kare, par
  // zinda focus kheeche nahi. Pehle handler sirf card par tha.
  els.mute.focus();
  escape();
  assert.equal(els.card.hidden, true, 'bahar focus par bhi band');
  assert.equal(doc.activeElement, els.mute, 'zinda focus kheeche nahi');
  // Typing dabbe (volume slider) mein Escape usi ka hai: card
  // band na ho, roka bhi na jaaye. Dabbe se bahar aate hi band ho.
  const r2 = exportRun(script);
  r2.els.restart.fire('click', {});
  r2.els['music-volume'].focus();
  const rightBtn = r2.els.touch.touchBtns.find(
    (b) => b.dataset.touch === 'right');
  rightBtn.fire('pointerdown', { pointerId: 1, button: 0,
    preventDefault() {} });
  r2.runToCard();
  rightBtn.fire('pointerup', { pointerId: 1, button: 0,
    preventDefault() {} });
  assert.equal(r2.doc.activeElement, r2.els['music-volume'],
    'slider ka focus churaaya nahi');
  const ev2 = r2.escape();
  assert.equal(r2.els.card.hidden, false, 'slider mein Escape band na kare');
  assert.equal(ev2.defaultPrevented, false, 'native Escape roka nahi');
  r2.els.mute.focus();
  r2.escape();
  assert.equal(r2.els.card.hidden, true, 'bahar Escape band kare');
  assert.equal(r2.doc.activeElement, r2.els.mute, 'zinda focus kheeche nahi');
});
test('export card: koi focusable nahi / opener kharab to canvas ghar', () => {
  const script = exportBoot();
  // Dismiss disabled ho to khulte samay card dabba focus le.
  {
    const { els, doc, escape, walkToCard } = exportRun(script);
    const dead = els.card.querySelector();
    dead.disabled = true;
    els.restart.focus();
    walkToCard();
    assert.equal(doc.activeElement, els.card, 'card dabba focus le');
    assert.equal(els.card.tabIndex, -1);
    escape();
    assert.equal(els.card.hidden, true, 'Escape band kare');
    assert.equal(doc.activeElement, els.restart, 'opener par wapas');
  }
  // Opener disabled/gaya/throw kare to band par canvas ghar.
  for (const spoil of ['disabled', 'gone', 'throws', 'noland']) {
    const { els, doc, escape, walkToCard } = exportRun(script);
    els.restart.focus();
    walkToCard();
    assert.equal(doc.activeElement, els.card.cardBtn);
    if (spoil === 'disabled') els.restart.disabled = true;
    if (spoil === 'gone') els.restart.isConnected = false;
    if (spoil === 'throws') {
      els.restart.focus = () => { throw new Error('x'); };
    }
    if (spoil === 'noland') els.restart.focus = () => {};
    escape();
    assert.equal(els.card.hidden, true, `band ho (${spoil})`);
    assert.equal(doc.activeElement, els.game,
      `opener ${spoil}: focus canvas par, body par nahi`);
  }
});
