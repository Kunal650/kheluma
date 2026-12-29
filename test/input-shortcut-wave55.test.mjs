// Wave 55 Task 339: input shortcut aur. Wave54 modifier/IME/pagehide
// ke aage ke kinare. Asal bug mile: (1) wahi pointer ka right/middle
// pointerup primary (left mouse/touch) daba kaat deta tha; (2) IME
// key='Process'/keyCode=229 (isComposing false, Safari kinara) game
// chalata tha; (3) preventDefault throw par keydown/touch press lost
// aur touch release par daba atka; kharab event getter listener se
// bahar throw karta tha; (4) focus mein touch button par Space/Enter
// be-asar tha (button keyboard se kaam nahi karta tha); (5) Ctrl+
// game-key keyup bhi preventDefault karta tha. Fix src/input.js +
// src/touch.js. Normal hash pin 32c708e1 barkarar. Real phone
// UNTESTED; users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEmptyGame } from '../src/schema.js';
import { createSim, stepSim, simHash } from '../src/sim.js';
import { createInputState, attachKeyboard } from '../src/input.js';
import { bindTouchButtons } from '../src/touch.js';
import { buildExportHtml, EXPORT_REQUIRED_MODULES } from '../src/exporter.js';
import { TEMPLATES } from '../src/templates.js';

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
    down: (code, ev = {}) => target.fire('keydown', { code, preventDefault() {}, ...ev }),
    up: (code, ev = {}) => target.fire('keyup', { code, preventDefault() {}, ...ev }) };
};
const mkBtn = (action, extra = {}) => {
  const btn = mkTarget({ dataset: { touch: action }, ...extra });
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
    { id: 'p1', type: 'movingPlatform', x: 5, y: 8, props: { wTiles: 3, distance: 2, speed: 60 } },
  );
  g.settings = { lives: 3, timeLimitSec: 60 };
  const s = createSim(g);
  for (let i = 0; i < 90; i++) stepSim(s, { right: true });
  for (let i = 0; i < 30; i++) stepSim(s, { right: true, jump: true });
  for (let i = 0; i < 60; i++) stepSim(s, {});
  assert.equal(simHash(s), '32c708e1');
});

test('touch same-pointer right/middle up: primary daba nahi katta', () => {
  const state = createInputState();
  const btn = mkBtn('right');
  bindTouchButtons(rootOf([btn]), state);
  let prevented = 0;
  const pd = () => { prevented++; };
  btn.down(1, { button: 0 }); // left mouse daba
  assert.equal(state.right, true);
  btn.down(1, { button: 2, preventDefault: pd }); // right bhi daba
  btn.up(1, { button: 2, preventDefault: pd }); // right chhoda
  assert.equal(state.right, true); // left ab bhi daba hai
  btn.down(1, { button: 1, preventDefault: pd });
  btn.up(1, { button: 1, preventDefault: pd }); // middle chhoda
  assert.equal(state.right, true);
  assert.equal(prevented, 0); // context menu/shortcut bacha
  btn.up(1, { button: 0 }); // asal primary up
  assert.equal(state.right, false);
  // Pen eraser (5) up bhi touch daba nahi kaatta.
  btn.down(7);
  btn.up(7, { button: 5 });
  assert.equal(state.right, true);
  // Cancel/leave/lostcapture button>0 par bhi chhodte hain (atke nahi).
  btn.fireEv('pointercancel', { pointerId: 7, button: 2 });
  assert.equal(state.right, false);
  btn.down(8);
  btn.fireEv('lostpointercapture', { pointerId: 8, button: 2 });
  assert.equal(state.right, false);
  btn.down(9);
  btn.fireEv('pointerleave', { pointerId: 9, button: 2 });
  assert.equal(state.right, false);
});

test('IME Process/229: game nahi, pd nahi; asal key baad mein chale', () => {
  const state = createInputState();
  const kb = mkKeyboard(state);
  let prevented = 0;
  const pd = () => { prevented++; };
  // Safari kinara: composition confirm par isComposing false,
  // key='Process' / keyCode=229 aata hai.
  kb.down('Space', { key: 'Process', isComposing: false, preventDefault: pd });
  kb.down('KeyD', { keyCode: 229, preventDefault: pd });
  kb.down('ArrowRight', { key: 'Process', keyCode: 229, preventDefault: pd });
  assert.deepEqual(state, { left: false, right: false, jump: false });
  assert.equal(prevented, 0);
  // Dabi key ka Process keyup release kare (atke nahi).
  kb.down('ArrowRight');
  assert.equal(state.right, true);
  kb.up('ArrowRight', { key: 'Process', keyCode: 229 });
  assert.equal(state.right, false);
  // Composition ke baad asal Space chalta hai.
  kb.down('Space', { key: ' ' });
  assert.equal(state.jump, true);
  kb.up('Space', { key: ' ' });
  assert.equal(state.jump, false);
});

test('browser shortcut: Ctrl+R/W/T, Meta, Alt+Arrow pd nahi hota', () => {
  const state = createInputState();
  const kb = mkKeyboard(state);
  let prevented = 0;
  const pd = () => { prevented++; };
  for (const [code, mod] of [['KeyR', 'ctrlKey'], ['KeyW', 'ctrlKey'],
    ['KeyT', 'ctrlKey'], ['KeyW', 'metaKey'], ['ArrowLeft', 'altKey'],
    ['Space', 'ctrlKey'], ['KeyD', 'metaKey']]) {
    kb.down(code, { [mod]: true, preventDefault: pd });
    kb.up(code, { [mod]: true, preventDefault: pd });
  }
  assert.deepEqual(state, { left: false, right: false, jump: false });
  assert.equal(prevented, 0); // keydown+keyup dono par shortcut bacha
  // Shift ke saath game key chalti hai (Shift+W = kood).
  kb.down('KeyW', { shiftKey: true });
  assert.equal(state.jump, true);
  kb.up('KeyW', { shiftKey: true });
  assert.equal(state.jump, false);
  // Dabi key par ctrl lag jaye to keyup release kare, pd na kare.
  kb.down('KeyD');
  kb.up('KeyD', { ctrlKey: true, preventDefault: pd });
  assert.equal(state.right, false);
  assert.equal(prevented, 0);
});

test('preventDefault throw: daba lost/atka nahi, listener throw nahi', () => {
  const state = createInputState();
  const kb = mkKeyboard(state);
  const boom = () => { throw new Error('x'); };
  kb.down('ArrowRight', { preventDefault: boom });
  assert.equal(state.right, true);
  kb.up('ArrowRight', { preventDefault: boom });
  assert.equal(state.right, false);
  const btn = mkBtn('jump');
  bindTouchButtons(rootOf([btn]), state);
  btn.down(1, { preventDefault: boom });
  assert.equal(state.jump, true);
  btn.up(1, { preventDefault: boom });
  assert.equal(state.jump, false);
  // preventDefault function hi na ho (synthetic event).
  kb.target.fire('keydown', { code: 'ArrowLeft', preventDefault: 42 });
  assert.equal(state.left, true);
  kb.target.fire('keyup', { code: 'ArrowLeft' });
  assert.equal(state.left, false);
});

test('kharab event getter: throw nahi, daba atke nahi, touch bache', () => {
  const state = createInputState();
  const kb = mkKeyboard(state);
  const btn = mkBtn('right');
  bindTouchButtons(rootOf([btn]), state);
  btn.down(1);
  // ctrlKey getter throw: keydown chup ignore, touch daba bacha.
  const ev1 = { code: 'ArrowRight', preventDefault() {} };
  Object.defineProperty(ev1, 'ctrlKey', { get() { throw new Error('x'); } });
  for (const f of kb.target.h.keydown) f(ev1); // raw: spread getter skip karta
  assert.equal(state.right, true); // sirf touch holder
  btn.up(1);
  assert.equal(state.right, false);
  // code getter throw keyup par: keyboard ke saare holder chhoote,
  // touch holder nahi katta.
  kb.down('ArrowRight'); kb.down('Space'); btn.down(2);
  const ev2 = { preventDefault() {} };
  Object.defineProperty(ev2, 'code', { get() { throw new Error('x'); } });
  for (const f of kb.target.h.keyup) f(ev2);
  assert.deepEqual([state.right, state.jump], [true, false]); // touch bacha
  btn.up(2);
  assert.equal(state.right, false);
  // target getter throw: form-control maan kar game na chale.
  const ev3 = { code: 'KeyD', preventDefault() {} };
  Object.defineProperty(ev3, 'target', { get() { throw new Error('x'); } });
  for (const f of kb.target.h.keydown) f(ev3);
  assert.equal(state.right, false);
  // Touch pointerId getter throw release par: daba atke nahi.
  btn.down(3);
  const ev4 = { type: 'pointerup', preventDefault() {} };
  Object.defineProperty(ev4, 'pointerId', { get() { throw new Error('x'); } });
  for (const f of btn.h.pointerup) f(ev4);
  assert.equal(state.right, false);
  // Touch button getter throw press par: chup, daba nahi.
  const ev5 = { pointerId: 4, preventDefault() {} };
  Object.defineProperty(ev5, 'button', { get() { throw new Error('x'); } });
  for (const f of btn.h.pointerdown) f(ev5);
  assert.equal(state.right, false);
});

test('focus text dabbe mein: game key nahi, typing pd nahi', () => {
  const state = createInputState();
  const kb = mkKeyboard(state);
  let prevented = 0;
  const pd = () => { prevented++; };
  for (const target of [{ tagName: 'INPUT' }, { tagName: 'TEXTAREA' },
    { tagName: 'SELECT' }, { tagName: 'DIV', isContentEditable: true },
    { tagName: 'input' }]) {
    for (const code of ['KeyA', 'KeyD', 'KeyW', 'Space', 'ArrowLeft']) {
      kb.down(code, { target, preventDefault: pd });
    }
  }
  assert.deepEqual(state, { left: false, right: false, jump: false });
  assert.equal(prevented, 0);
  // Button/link/summary par Space click hai, kood nahi; Arrow chalta hai.
  for (const tagName of ['BUTTON', 'A', 'SUMMARY']) {
    kb.down('Space', { target: { tagName }, preventDefault: pd });
  }
  assert.equal(state.jump, false);
  assert.equal(prevented, 0);
  kb.down('ArrowRight', { target: { tagName: 'BUTTON' } });
  assert.equal(state.right, true);
  // Focus text mein gaya, keyup wahi: release ho, pd na ho.
  kb.up('ArrowRight', { target: { tagName: 'INPUT' }, preventDefault: pd });
  assert.equal(state.right, false);
  assert.equal(prevented, 0);
});

test('repeat keydown: holder ek, ek keyup kaafi, form repeat ignore', () => {
  const state = createInputState();
  const kb = mkKeyboard(state);
  kb.down('ArrowRight');
  for (let i = 0; i < 50; i++) kb.down('ArrowRight', { repeat: true });
  kb.up('ArrowRight');
  assert.equal(state.right, false);
  // Modifier ke saath repeat bhi ignore; modifier chhute hi repeat lage.
  kb.down('KeyD', { ctrlKey: true, repeat: true });
  assert.equal(state.right, false);
  kb.down('KeyD', { repeat: true });
  assert.equal(state.right, true);
  // Focus form mein: repeat holder nahi badalta, keyup release kare.
  kb.down('KeyD', { repeat: true, target: { tagName: 'TEXTAREA' } });
  assert.equal(state.right, true);
  kb.up('KeyD', { target: { tagName: 'TEXTAREA' } });
  assert.equal(state.right, false);
});

test('touch button focus mein Space/Enter: hold kare, blur par chhoote', () => {
  const state = createInputState();
  const btn = mkBtn('jump');
  const unbind = bindTouchButtons(rootOf([btn]), state);
  let prevented = 0;
  const pd = () => { prevented++; };
  btn.fireEv('keydown', { code: 'Space', key: ' ', preventDefault: pd });
  assert.equal(state.jump, true);
  for (let i = 0; i < 20; i++) {
    btn.fireEv('keydown', { code: 'Space', key: ' ', repeat: true });
  }
  btn.fireEv('keyup', { code: 'Space', key: ' ' });
  assert.equal(state.jump, false); // repeat ke baad ek keyup kaafi
  assert.ok(prevented >= 1); // scroll/click-activation roka
  btn.fireEv('keydown', { code: 'Enter', key: 'Enter' });
  assert.equal(state.jump, true);
  btn.fireEv('blur'); // keyup miss (tab gaya): daba atke nahi
  assert.equal(state.jump, false);
  btn.fireEv('keyup', { code: 'Enter', key: 'Enter' }); // der wala keyup no-op
  assert.equal(state.jump, false);
  // Modifier/IME ke saath activation nahi, pd bhi nahi.
  prevented = 0;
  btn.fireEv('keydown', { code: 'Space', ctrlKey: true, preventDefault: pd });
  btn.fireEv('keydown', { code: 'Space', key: 'Process', preventDefault: pd });
  btn.fireEv('keydown', { code: 'Space', keyCode: 229, preventDefault: pd });
  assert.equal(state.jump, false);
  assert.equal(prevented, 0);
  // Unbind kbd-hold ke beech: holder chhoote, listener saaf.
  btn.fireEv('keydown', { code: 'Space', key: ' ' });
  assert.equal(state.jump, true);
  unbind();
  assert.equal(state.jump, false);
  assert.equal(btn.count('keydown'), 0);
  assert.equal(btn.count('blur'), 0);
});

test('touch+keyboard saajha holder: ek chhode doosra bache', () => {
  const state = createInputState();
  const kb = mkKeyboard(state);
  const btn = mkBtn('right');
  bindTouchButtons(rootOf([btn]), state);
  // Game key + touch pointer + touch-button Space: teen holder.
  kb.down('ArrowRight');
  btn.down(1);
  btn.fireEv('keydown', { code: 'Space', key: ' ' });
  kb.up('ArrowRight');
  assert.equal(state.right, true);
  btn.up(1);
  assert.equal(state.right, true); // button-Space holder bacha
  btn.fireEv('keyup', { code: 'Space', key: ' ' });
  assert.equal(state.right, false);
  // Window blur: keyboard+touch dono ke holder chhoote (keyup miss).
  kb.down('KeyD');
  btn.down(2);
  btn.fireEv('keydown', { code: 'Enter', key: 'Enter' });
  kb.target.fire('blur');
  assert.equal(state.right, true); // touch ab bhi daba (uska watcher alag)
  btn.up(2);
  assert.equal(state.right, true); // kbd holder bacha
  btn.fireEv('blur');
  assert.equal(state.right, false);
});

test('keyup miss: blur ke baad purana daba nahi, repeat phir lagaye', () => {
  const state = createInputState();
  const kb = mkKeyboard(state);
  kb.down('ArrowRight');
  kb.target.fire('blur'); // keyup kabhi nahi aaya
  assert.equal(state.right, false);
  kb.target.fire('focus');
  assert.equal(state.right, false); // purana daba khud wapas nahi
  kb.down('ArrowRight', { repeat: true }); // key asal mein ab bhi dabi
  assert.equal(state.right, true);
  kb.up('ArrowRight');
  assert.equal(state.right, false);
});

test('sim mein: right-up/Process khiladi na roke/na ghaseete', () => {
  const g = createEmptyGame({ name: 'A' });
  const s = createSim(g);
  const state = createInputState();
  const kb = mkKeyboard(state);
  const btn = mkBtn('right');
  bindTouchButtons(rootOf([btn]), state);
  for (let i = 0; i < 10; i++) stepSim(s, state);
  const x0 = s.player.x;
  kb.down('Space', { key: 'Process' }); // IME confirm: kood nahi
  for (let i = 0; i < 30; i++) stepSim(s, state);
  assert.equal(s.player.x, x0);
  btn.down(1, { button: 0 });
  for (let i = 0; i < 30; i++) stepSim(s, state);
  const x1 = s.player.x;
  assert.ok(x1 > x0);
  btn.up(1, { button: 2 }); // right chhoda, left daba hai
  for (let i = 0; i < 30; i++) stepSim(s, state);
  assert.ok(s.player.x > x1); // khiladi rukta nahi
  btn.up(1, { button: 0 });
  const x2 = s.player.x;
  for (let i = 0; i < 30; i++) stepSim(s, state);
  assert.equal(s.player.x, x2);
});

test('exporter ke andar Wave55: right-up, Process, button Space', () => {
  const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = read(`../src/${name}.js`);
  }
  const out = buildExportHtml(TEMPLATES[0].game,
    { css: read('../styles.css'), jsModules });
  assert.equal(out.ok, true);
  const match = out.html.match(/<script>\n([\s\S]*)\n<\/script>/);
  assert.ok(match);
  const ctx = new Proxy({}, {
    get: (t, k) => (k in t ? t[k] : () => {}),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const makeEl = (id) => ({
    id, hidden: false, textContent: '', innerHTML: '', width: 1024,
    height: 448, value: '', dataset: {}, listeners: {}, touchBtns: null,
    ownerDocument: null,
    getContext: () => ctx,
    addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); },
    removeEventListener() {},
    setAttribute(name, value) { this[name] = value; },
    getAttribute(name) {
      return name === 'data-touch' ? this.dataset.touch ?? null : null;
    },
    querySelector() { return makeEl('dismiss'); },
    querySelectorAll(selector) {
      if (selector !== '[data-touch]') return [];
      if (!this.touchBtns) {
        this.touchBtns = [...this.innerHTML.matchAll(/data-touch="(\w+)"/g)]
          .map((m) => {
            const btn = makeEl(`touch-${m[1]}`);
            btn.dataset.touch = m[1];
            btn.ownerDocument = this.ownerDocument;
            return btn;
          });
      }
      return this.touchBtns;
    },
  });
  const els = {};
  for (const id of ['game', 'status', 'card', 'touch', 'restart', 'mute',
    'music-volume']) els[id] = makeEl(id);
  els.card.hidden = true;
  const fakeWindow = mkTarget({ devicePixelRatio: 1 });
  const fakeDocument = mkTarget({
    defaultView: fakeWindow,
    visibilityState: 'visible', hidden: false,
    getElementById: (id) => els[id] ?? null,
    createElement: () => makeEl('created'),
  });
  fakeWindow.document = fakeDocument;
  for (const el of Object.values(els)) el.ownerDocument = fakeDocument;
  delete globalThis.__khelumaProbe;
  const script = match[1] +
    '\n;globalThis.__khelumaProbe={modules:__kheluma_modules,game:__KHELUMA_GAME__};';
  new Function('document', 'window', 'performance',
    'requestAnimationFrame', 'navigator', script)(
    fakeDocument, fakeWindow, performance, () => {}, {});
  const probe = globalThis.__khelumaProbe;
  delete globalThis.__khelumaProbe;
  assert.ok(probe && probe.modules.input && probe.modules.touch);
  const M = probe.modules;
  const state = M.input.createInputState();
  const win = mkTarget({ document: mkTarget({ visibilityState: 'visible' }) });
  M.input.attachKeyboard(win, state);
  const btn = mkBtn('right');
  const doc = mkTarget({ visibilityState: 'visible', hidden: false,
    defaultView: mkTarget() });
  M.touch.bindTouchButtons(rootOf([btn], { ownerDocument: doc }), state);
  win.fire('keydown', { code: 'Space', key: 'Process', preventDefault() {} });
  assert.equal(state.jump, false); // exported IME Process guard
  btn.down(1, { button: 0 });
  btn.up(1, { button: 2 });
  assert.equal(state.right, true); // exported right-up guard
  btn.up(1, { button: 0 });
  assert.equal(state.right, false);
  btn.fireEv('keydown', { code: 'Space', key: ' ' });
  assert.equal(state.right, true); // exported button-Space hold
  btn.fireEv('blur');
  assert.equal(state.right, false);
});
