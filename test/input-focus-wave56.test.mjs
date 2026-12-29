// Wave 56 Task 344: input focus aur. Wave55 shortcut/IME/focus-hold,
// Wave53-54 holder/blur ke aage focus kinare: text dabbe mein typing
// hijack na ho, button focus par Space/Enter hold, focus kho jaane
// par daba atke nahi, card/dialog khulne-band hone par focus wapas
// (par kahin aur gaya focus kheeche nahi), bhasha badalne par focus
// node mare nahi, keyboard editor cursor focus, touch+keyboard ek
// saath, export ke andar focus vyavhaar.
// Asal bug mile: (1) touch button par Space+Enter ek saajha token tha
// — ek chhode to doosri dabi key ka hold kat jaata tha; modifier
// keyup preventDefault bhi karta tha. (2) role=textbox/slider dabba
// game keys hijack karta tha. (3) Card khulne par text dabbe se
// focus churaata tha (Space dismiss daba deta), band hone par kahin
// aur gaya focus wapas kheechta tha; validate button disabled hone
// se focus body par gir kar opener bhool jaata tha. (4) Bhasha
// badalne par touch button node mar kar focus body par girta tha.
// (5) QR overlay aria-modal hote hue Tab bahar jaata tha aur Escape
// kahin aur ke focus ko zoom par kheechta tha. (6) Export card par
// focus jaata hi nahi tha, Escape band nahi karta tha.
// Normal hash pin 32c708e1 barkarar. Real phone / screen-reader
// UNTESTED; users 0, revenue ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEmptyGame } from '../src/schema.js';
import { createSim, stepSim, simHash } from '../src/sim.js';
import { createInputState, attachKeyboard } from '../src/input.js';
import { bindTouchButtons } from '../src/touch.js';
import { wireShareQrZoom } from '../src/qr.js';
import { createEditorKeysState, handleEditorKey } from '../src/editor-keys.js';
import { buildExportHtml, EXPORT_REQUIRED_MODULES } from '../src/exporter.js';
import { TEMPLATES } from '../src/templates.js';
import { boot } from '../src/app.js';

const mkTarget = (extra = {}) => {
  const h = {};
  return { h, ...extra,
    addEventListener(t, f) { (h[t] ??= []).push(f); },
    removeEventListener(t, f) { h[t] = (h[t] || []).filter((x) => x !== f); },
    fire(t, ev = {}) { for (const f of [...(h[t] || [])]) f({ type: t, ...ev }); },
    count(t) { return (h[t] || []).length; } };
};
const mkKeyboard = (state, target = mkTarget()) => {
  const detach = attachKeyboard(target, state);
  return { target, detach,
    down: (code, ev = {}) => target.fire('keydown',
      { code, preventDefault() {}, ...ev }),
    up: (code, ev = {}) => target.fire('keyup',
      { code, preventDefault() {}, ...ev }) };
};
const mkBtn = (action, extra = {}) => {
  const btn = mkTarget({ dataset: { touch: action }, tagName: 'BUTTON',
    ...extra });
  btn.fireEv = (t, ev = {}) => btn.fire(t, { preventDefault() {}, ...ev });
  btn.down = (id, ev = {}) => btn.fireEv('pointerdown', { pointerId: id, ...ev });
  btn.up = (id, ev = {}) => btn.fireEv('pointerup', { pointerId: id, ...ev });
  return btn;
};
const rootOf = (btns, extra = {}) => ({ querySelectorAll: () => btns, ...extra });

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

test('text dabba focus: game keys type hon, hijack/pd na ho', () => {
  const state = createInputState();
  const kb = mkKeyboard(state);
  let prevented = 0;
  const pd = () => { prevented++; };
  const dabbe = [
    { tagName: 'INPUT', type: 'text' },
    { tagName: 'INPUT', type: 'range' }, // volume slider: arrow uska
    { tagName: 'INPUT', type: 'checkbox' },
    { tagName: 'TEXTAREA' },
    { tagName: 'SELECT' },
    { tagName: 'DIV', isContentEditable: true },
    { tagName: 'SPAN', isContentEditable: true }, // editable ke andar
    { tagName: 'DIV', getAttribute: () => 'textbox' },
    { tagName: 'DIV', role: 'searchbox' },
    { tagName: 'DIV', role: 'slider' },
    { tagName: 'DIV', role: 'combobox' },
  ];
  for (const target of dabbe) {
    for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space',
      'ArrowLeft', 'ArrowRight', 'ArrowUp']) {
      kb.down(code, { target, preventDefault: pd });
      kb.up(code, { target, preventDefault: pd });
    }
  }
  assert.deepEqual(state, { left: false, right: false, jump: false });
  assert.equal(prevented, 0);
  // Dabi game key ke beech focus text dabbe mein jaaye: keyup wahi
  // release kare, pd na kare (typing bache), daba atke nahi.
  kb.down('KeyD', { target: { tagName: 'BODY' } });
  assert.equal(state.right, true);
  kb.up('KeyD', { target: dabbe[0], preventDefault: pd });
  assert.equal(state.right, false);
  assert.equal(prevented, 0);
  // Text dabbe mein key dabakar focus bahar le jaao: repeat asal
  // dabi key ko holder deta hai, keyup chhodta hai.
  kb.down('KeyD', { target: dabbe[0] });
  assert.equal(state.right, false);
  kb.down('KeyD', { target: { tagName: 'BODY' }, repeat: true });
  assert.equal(state.right, true);
  kb.up('KeyD', { target: { tagName: 'BODY' } });
  assert.equal(state.right, false);
});

test('button/link focus: Space click hai kood nahi, arrow game hai', () => {
  const state = createInputState();
  const kb = mkKeyboard(state);
  let prevented = 0;
  const pd = () => { prevented++; };
  for (const tagName of ['BUTTON', 'A', 'SUMMARY']) {
    kb.down('Space', { target: { tagName }, preventDefault: pd });
    kb.up('Space', { target: { tagName }, preventDefault: pd });
    assert.equal(state.jump, false, `${tagName} Space kood nahi`);
  }
  assert.equal(prevented, 0); // click activation bacha
  kb.down('ArrowRight', { target: { tagName: 'BUTTON' } });
  assert.equal(state.right, true);
  kb.up('ArrowRight', { target: { tagName: 'BUTTON' } });
  assert.equal(state.right, false);
  // Canvas/body focus: saari game keys chalti hain.
  for (const [code, action] of [['Space', 'jump'], ['KeyW', 'jump'],
    ['ArrowLeft', 'left'], ['KeyD', 'right']]) {
    kb.down(code, { target: { tagName: 'CANVAS' } });
    assert.equal(state[action], true, code);
    kb.up(code, { target: { tagName: 'CANVAS' } });
    assert.equal(state[action], false, code);
  }
});

test('touch button focus: Space+Enter+NumpadEnter alag holder', () => {
  const state = createInputState();
  const btn = mkBtn('jump');
  bindTouchButtons(rootOf([btn]), state);
  btn.fireEv('keydown', { code: 'Space', key: ' ' });
  btn.fireEv('keydown', { code: 'Enter', key: 'Enter' });
  btn.fireEv('keydown', { code: 'NumpadEnter', key: 'Enter' });
  assert.equal(state.jump, true);
  btn.fireEv('keyup', { code: 'Space', key: ' ' });
  assert.equal(state.jump, true, 'Enter ab bhi daba hai, hold na kate');
  btn.fireEv('keyup', { code: 'Enter', key: 'Enter' });
  assert.equal(state.jump, true, 'NumpadEnter ab bhi daba hai');
  btn.fireEv('keyup', { code: 'NumpadEnter', key: 'Enter' });
  assert.equal(state.jump, false);
  // Repeat ek hi holder, ek keyup kaafi.
  for (let i = 0; i < 20; i++) {
    btn.fireEv('keydown', { code: 'Space', key: ' ', repeat: i > 0 });
  }
  btn.fireEv('keyup', { code: 'Space', key: ' ' });
  assert.equal(state.jump, false);
  // Modifier ke saath activation nahi; modifier keyup pd nahi karta.
  let prevented = 0;
  const pd = () => { prevented++; };
  btn.fireEv('keydown', { code: 'Space', key: ' ', ctrlKey: true,
    preventDefault: pd });
  assert.equal(state.jump, false);
  btn.fireEv('keydown', { code: 'Space', key: ' ' });
  assert.equal(state.jump, true);
  btn.fireEv('keyup', { code: 'Space', key: ' ', ctrlKey: true,
    preventDefault: pd });
  assert.equal(state.jump, false, 'modifier keyup release kare');
  assert.equal(prevented, 0, 'browser shortcut bacha');
});

test('focus kho jaaye to daba atke nahi: blur/pagehide/hidden/tab', () => {
  const state = createInputState();
  const win = mkTarget();
  const doc = mkTarget({ visibilityState: 'visible', hidden: false,
    defaultView: win });
  win.document = doc;
  const kb = mkKeyboard(state, win);
  const btn = mkBtn('right', { ownerDocument: doc });
  bindTouchButtons(rootOf([btn], { ownerDocument: doc }), state);
  // Touch button Space hold, Tab se focus gaya (blur): hold chhoote,
  // keyup doosre button par aaye to wahan hold na lage.
  const btn2 = mkBtn('left', { ownerDocument: doc });
  bindTouchButtons(rootOf([btn2], { ownerDocument: doc }), state);
  btn.fireEv('keydown', { code: 'Space', key: ' ' });
  assert.equal(state.right, true);
  btn.fireEv('blur');
  assert.equal(state.right, false);
  btn2.fireEv('keyup', { code: 'Space', key: ' ' });
  assert.equal(state.left, false);
  // Keyboard + touch dono dabe, window blur: dono chhoote.
  kb.down('KeyD');
  btn.down(1);
  btn.fireEv('keydown', { code: 'Enter', key: 'Enter' });
  assert.equal(state.right, true);
  win.fire('blur');
  assert.equal(state.right, false, 'window blur par koi daba atka nahi');
  // pagehide aur tab chhupna bhi wahi.
  kb.down('KeyD');
  win.fire('pagehide');
  assert.equal(state.right, false);
  kb.down('KeyD');
  doc.visibilityState = 'hidden';
  doc.fire('visibilitychange');
  assert.equal(state.right, false);
  doc.visibilityState = 'visible';
  // Focus wapas aane par purana daba khud na lage.
  win.fire('focus');
  assert.equal(state.right, false);
});

test('touch+keyboard ek saath: har holder apna, ek chhode baaki bache', () => {
  const state = createInputState();
  const kb = mkKeyboard(state);
  const btn = mkBtn('right');
  bindTouchButtons(rootOf([btn]), state);
  kb.down('ArrowRight'); // keyboard
  btn.down(1); // touch pointer
  btn.fireEv('keydown', { code: 'Space', key: ' ' }); // button focus
  kb.up('ArrowRight');
  assert.equal(state.right, true);
  btn.up(1);
  assert.equal(state.right, true, 'button-Space holder bacha');
  // Pointer phir dabaye, button blur (focus gaya): pointer bacha.
  btn.down(2);
  btn.fireEv('blur');
  assert.equal(state.right, true, 'touch pointer holder bacha');
  btn.up(2);
  assert.equal(state.right, false);
});

test('QR dialog: Tab trap, band par focus wapas, kahin aur ka focus na kheeche', () => {
  const mkEl = (id) => {
    const el = mkTarget({ id, hidden: false, attrs: {} });
    el.setAttribute = (k, v) => { el.attrs[k] = v; };
    el.focus = () => { doc.activeElement = el; };
    return el;
  };
  const doc = mkTarget({ activeElement: null });
  doc.body = mkEl('body');
  const zoom = mkEl('zoom');
  const overlay = mkEl('overlay');
  const close = mkEl('close');
  overlay.hidden = true;
  overlay.contains = (el) => el === close;
  const q = wireShareQrZoom({ zoomButton: zoom, overlay,
    closeButton: close, doc });
  zoom.focus();
  q.open();
  assert.equal(doc.activeElement, close, 'khulne par focus band button par');
  // Tab (Shift+Tab bhi) modal se bahar na jaaye.
  let prevented = 0;
  doc.fire('keydown', { key: 'Tab', preventDefault: () => { prevented++; } });
  doc.fire('keydown', { key: 'Tab', shiftKey: true,
    preventDefault: () => { prevented++; } });
  assert.equal(prevented, 2);
  assert.equal(doc.activeElement, close);
  doc.fire('keydown', { key: 'Escape' });
  assert.equal(overlay.hidden, true);
  assert.equal(doc.activeElement, zoom, 'band par focus zoom par wapas');
  // Band haal mein Tab roka na jaaye.
  doc.fire('keydown', { key: 'Tab', preventDefault: () => { prevented++; } });
  assert.equal(prevented, 2);
  // Focus text dabbe mein chala gaya ho to Escape band kare par
  // focus kheeche nahi.
  q.open();
  const input = mkEl('input');
  input.focus();
  doc.fire('keydown', { key: 'Escape' });
  assert.equal(overlay.hidden, true);
  assert.equal(doc.activeElement, input, 'typing ka focus bacha');
});

test('keyboard editor cursor focus: canvas par chale, dabbe/button par nahi', () => {
  const s = createEditorKeysState({ width: 5, height: 5, x: 2, y: 2 });
  const canvas = { tagName: 'CANVAS' };
  assert.equal(handleEditorKey(s,
    { key: 'd', code: 'KeyD', target: canvas }).intent.type, 'move');
  assert.equal(handleEditorKey(s,
    { key: ' ', code: 'Space', target: canvas }).intent.type, 'paint');
  for (const target of [{ tagName: 'INPUT' }, { tagName: 'TEXTAREA' },
    { tagName: 'SELECT' }, { tagName: 'DIV', isContentEditable: true },
    { tagName: 'DIV', role: 'textbox' }]) {
    const r = handleEditorKey(s, { key: 'd', code: 'KeyD', target });
    assert.equal(r.intent.type, 'none');
    assert.equal(r.preventDefault, false, 'typing roki nahi');
  }
  // Button par Space/Enter click hai, paint nahi.
  for (const key of [' ', 'Enter']) {
    const r = handleEditorKey(s,
      { key, code: key === ' ' ? 'Space' : 'Enter',
        target: { tagName: 'BUTTON' } });
    assert.equal(r.intent.type, 'none');
    assert.equal(r.preventDefault, false);
  }
  // Kharab target getter: throw nahi, typing safe.
  const kharab = {};
  Object.defineProperty(kharab, 'tagName', { get() { throw new Error('x'); } });
  assert.equal(handleEditorKey(s,
    { key: 'd', code: 'KeyD', target: kharab }).intent.type, 'none');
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

test('app card: khulne par focus dismiss par, band par opener par wapas', async () => {
  const { doc, els } = bootFake();
  await settle();
  const card = els.get('card');
  const canvas = els.get('game');
  canvas.focus();
  canvas.fire('keydown', { key: '?', preventDefault() {} });
  assert.equal(card.hidden, false, 'help card khula');
  assert.equal(doc.activeElement, card.querySelector('[data-dismiss]'),
    'focus dismiss par');
  // Escape band kare, focus canvas (editor cursor) par wapas.
  card.fire('keydown', { key: 'Escape', preventDefault() {} });
  assert.equal(card.hidden, true);
  assert.equal(doc.activeElement, canvas, 'focus opener canvas par');
});

test('app card: text dabbe se focus na churaaye, band par na kheeche', async () => {
  const { doc, els } = bootFake();
  await settle();
  const card = els.get('card');
  const input = els.get('share-link');
  input.focus(); // user link dabbe mein hai
  els.get('game').fire('keydown', { key: '?', preventDefault() {} });
  assert.equal(card.hidden, false, 'card dikha');
  assert.equal(doc.activeElement, input, 'typing ka focus churaaya nahi');
  card.querySelector('[data-dismiss]').fire('click', {});
  assert.equal(card.hidden, true);
  assert.equal(doc.activeElement, input, 'band hone par focus kheecha nahi');
  // Card khula ho aur focus kahin aur chala jaaye, tab bhi yank nahi.
  els.get('validate').click();
  await settle(80);
  assert.equal(card.hidden, false);
  input.focus();
  card.querySelector('[data-dismiss]').fire('click', {});
  assert.equal(card.hidden, true);
  assert.equal(doc.activeElement, input);
});

test('app validate: disabled se focus gire to bhi band par validate par wapas', async () => {
  const { doc, els } = bootFake();
  await settle();
  const card = els.get('card');
  const validateBtn = els.get('validate');
  validateBtn.click(); // focus validate par, phir disabled -> body
  await settle(80);
  assert.equal(card.hidden, false);
  assert.equal(doc.activeElement, card.querySelector('[data-dismiss]'));
  card.querySelector('[data-dismiss]').click();
  assert.equal(card.hidden, true);
  assert.equal(doc.activeElement, validateBtn,
    'opener yaad raha, focus body par nahi atka');
});

test('bhasha badalne par touch focus node mare nahi, daba atke nahi', async () => {
  const { app, doc, els, setLang } = bootFake();
  await settle();
  const touchEl = els.get('touch');
  const oldJump = touchEl.querySelector('[data-touch="jump"]');
  assert.ok(oldJump, 'touch jump button hai');
  oldJump.focus();
  oldJump.fire('keydown', { code: 'Space', key: ' ', preventDefault() {} });
  assert.equal(app.input.jump, true, 'button Space hold');
  setLang('en', { focusLang: false }); // focus touch button par hi hai
  const newJump = touchEl.querySelector('[data-touch="jump"]');
  assert.notEqual(newJump, oldJump, 'naya node bana');
  assert.equal(doc.activeElement, newJump,
    'focus naye wahi-action button par, body par nahi gira');
  assert.equal(app.input.jump, false, 'purana hold atka nahi');
  newJump.fire('keydown', { code: 'Space', key: ' ', preventDefault() {} });
  assert.equal(app.input.jump, true, 'naya button keyboard se chale');
  newJump.fire('keyup', { code: 'Space', key: ' ', preventDefault() {} });
  assert.equal(app.input.jump, false);
  // Lang select par focus ho to wahi rahe (node bachta hai).
  setLang('hi');
  assert.equal(doc.activeElement, els.get('lang'));
});

test('export ke andar focus: card dismiss focus, Escape band, opener wapas', () => {
  const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = read(`../src/${name}.js`);
  }
  const out = buildExportHtml(TEMPLATES[0].game,
    { css: read('../styles.css'), jsModules });
  assert.equal(out.ok, true);
  const script = out.html.match(/<script>\n([\s\S]*)\n<\/script>/)[1];
  const ctx = new Proxy({}, {
    get: (t, k) => (k in t ? t[k] : () => {}),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const els = {};
  let fakeDocument = null;
  const makeEl = (id) => {
    const el = mkTarget({
      id, hidden: false, textContent: '', innerHTML: '', width: 1024,
      height: 448, value: '', dataset: {}, touchBtns: null, cardBtn: null,
      ownerDocument: null,
      tagName: id === 'music-volume' ? 'INPUT' : 'BUTTON',
      getContext: () => ctx,
      setAttribute(name, value) { this[name] = value; },
      getAttribute(name) {
        return name === 'data-touch' ? this.dataset.touch ?? null : null;
      },
      focus() { if (fakeDocument) fakeDocument.activeElement = this; },
      contains(other) {
        return other === this.cardBtn ||
          (this.touchBtns || []).includes(other);
      },
      querySelector() {
        if (!this.cardBtn) {
          this.cardBtn = makeEl('dismiss');
          this.cardBtn.ownerDocument = fakeDocument;
        }
        return this.cardBtn;
      },
      querySelectorAll(selector) {
        if (selector !== '[data-touch]') return [];
        if (!this.touchBtns) {
          this.touchBtns = [...this.innerHTML.matchAll(/data-touch="(\w+)"/g)]
            .map((m) => {
              const btn = makeEl(`touch-${m[1]}`);
              btn.dataset.touch = m[1];
              btn.ownerDocument = fakeDocument;
              return btn;
            });
        }
        return this.touchBtns;
      },
    });
    return el;
  };
  for (const id of ['game', 'status', 'card', 'touch', 'restart', 'mute',
    'music-volume']) els[id] = makeEl(id);
  els.card.hidden = true;
  const fakeWindow = mkTarget({ devicePixelRatio: 1 });
  fakeDocument = mkTarget({
    defaultView: fakeWindow, visibilityState: 'visible', hidden: false,
    activeElement: null, body: makeEl('body'),
    getElementById: (id) => els[id] ?? null,
    createElement: () => makeEl('created'),
  });
  fakeWindow.document = fakeDocument;
  for (const el of Object.values(els)) el.ownerDocument = fakeDocument;
  fakeDocument.body.ownerDocument = fakeDocument;
  fakeDocument.activeElement = fakeDocument.body;
  let rafCb = null;
  new Function('document', 'window', 'performance',
    'requestAnimationFrame', 'navigator', script)(
    fakeDocument, fakeWindow, performance,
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
  // Restart button par focus, arrow se chalo: card khule to focus
  // dismiss par jaaye (keyboard se band ho sake).
  els.restart.focus();
  fakeWindow.fire('keydown', { code: 'ArrowRight', preventDefault() {} });
  runToCard();
  fakeWindow.fire('keyup', { code: 'ArrowRight', preventDefault() {} });
  assert.equal(fakeDocument.activeElement, els.card.cardBtn,
    'export card dismiss par focus');
  els.card.fire('keydown', { key: 'Escape', preventDefault() {} });
  assert.equal(els.card.hidden, true, 'Escape se band');
  assert.equal(fakeDocument.activeElement, els.restart,
    'focus opener par wapas');
  // Volume slider (INPUT) par focus ho to card focus na churaaye,
  // band hone par kheeche bhi nahi. Slider par arrow game nahi
  // chalata, isliye touch pointer se board tak jaao.
  els.restart.fire('click', {});
  els['music-volume'].focus();
  const rightBtn = els.touch.touchBtns.find(
    (b) => b.dataset.touch === 'right');
  rightBtn.fire('pointerdown', { pointerId: 1, button: 0,
    preventDefault() {} });
  runToCard();
  rightBtn.fire('pointerup', { pointerId: 1, button: 0,
    preventDefault() {} });
  assert.equal(fakeDocument.activeElement, els['music-volume'],
    'slider ka focus churaaya nahi');
  els.card.cardBtn.fire('click', {});
  assert.equal(els.card.hidden, true);
  assert.equal(fakeDocument.activeElement, els['music-volume'],
    'band par focus kheecha nahi');
});
