// Wave 54 Task 334: input blur aur. Wave52/53 holder/blur/visibility
// ke aur kinare. Asal bug mile: (1) setInputHeld inherited action
// ('toString'/'__proto__') par throw; (2) pagehide (bfcache/nav) par
// daba atka; (3) Ctrl/Meta/Alt shortcut + IME composition game
// chalate the, preventDefault shortcut bhi rokta tha; (4) element
// (canvas) keyboard target par window blur/visibility miss; (5)
// touch right/middle mouse daba lagata tha; (6) lostpointercapture
// bina up/cancel ke daba atka sakta tha; (7) touch root ke paas doc
// na ho to button ka ownerDocument miss; (8) unbind/detach remove
// throw par holder atka; (9) rebind normalization non-boolean maan
// par daba keyboard holder kaat deti thi. Fix src/input.js +
// src/touch.js. Normal hash pin 32c708e1 barkarar. Real phone
// UNTESTED; users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEmptyGame } from '../src/schema.js';
import { createSim, stepSim, simHash } from '../src/sim.js';
import { createInputState, attachKeyboard, setInputHeld, watchBlurHidden }
  from '../src/input.js';
import { bindTouchButtons } from '../src/touch.js';
import { buildExportHtml, EXPORT_REQUIRED_MODULES } from '../src/exporter.js';
import { TEMPLATES } from '../src/templates.js';

const mkTarget = (extra = {}) => {
  const h = {};
  return { h, ...extra,
    addEventListener(t, f) { (h[t] ??= []).push(f); },
    removeEventListener(t, f) { h[t] = (h[t] || []).filter((x) => x !== f); },
    fire(t, ev = {}) { for (const f of [...(h[t] || [])]) f(ev); },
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
  btn.up = (id) => btn.fireEv('pointerup', { pointerId: id });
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

test('setInputHeld inherited action: throw nahi, proto saaf, asal holder bache', () => {
  const state = createInputState();
  const h1 = {};
  setInputHeld(state, 'right', h1, true);
  for (const bad of ['toString', 'constructor', '__proto__', 'hasOwnProperty',
    'valueOf', Symbol('x'), 42, null]) {
    setInputHeld(state, bad, {}, true); // throw nahi
    setInputHeld(state, bad, h1, false); // asal holder nahi kat-ta
  }
  assert.equal(state.right, true);
  assert.deepEqual({ ...state }, { left: false, right: true, jump: false });
  assert.equal({}.polluted, undefined);
  setInputHeld(state, 'right', h1, false);
  assert.equal(state.right, false);
});

test('watchBlurHidden kharab kinare: nodes/fn/getter throw nahi', () => {
  let calls = 0;
  const fn = () => { calls++; };
  watchBlurHidden(null, null, fn)(); // throw nahi
  watchBlurHidden(undefined, undefined, fn)();
  watchBlurHidden('x', null, fn)();
  const single = mkTarget(); // array nahi, akela node
  const un1 = watchBlurHidden(single, null, fn);
  single.fire('blur');
  assert.equal(calls, 1);
  un1(); un1(); // double unwatch no-op
  single.fire('blur');
  assert.equal(calls, 1);
  // fn function na ho / throw kare: listener throw nahi karta.
  const n2 = mkTarget();
  watchBlurHidden([n2], null, null);
  n2.fire('blur'); n2.fire('pagehide');
  watchBlurHidden([n2], null, () => { throw new Error('x'); });
  n2.fire('blur');
  // visibilityState getter throw, hidden true: phir bhi release.
  const doc = mkTarget({ hidden: true });
  Object.defineProperty(doc, 'visibilityState',
    { get() { throw new Error('x'); } });
  watchBlurHidden([], doc, fn);
  doc.fire('visibilitychange');
  assert.equal(calls, 2);
  // hidden akela / visibilityState akela, dono release; visible nahi.
  const doc2 = mkTarget({ hidden: true, visibilityState: 'visible' });
  watchBlurHidden([], doc2, fn);
  doc2.fire('visibilitychange');
  assert.equal(calls, 3);
  doc2.hidden = false; doc2.visibilityState = 'hidden';
  doc2.fire('visibilitychange');
  assert.equal(calls, 4);
  doc2.visibilityState = 'visible';
  doc2.fire('visibilitychange');
  assert.equal(calls, 4);
});

test('pagehide: keyboard+touch daba chhoote, wapas aane par purana daba nahi', () => {
  const doc = mkTarget({ visibilityState: 'visible', hidden: false });
  const win = mkTarget({ document: doc });
  const state = createInputState();
  doc.defaultView = win;
  const kb = mkKeyboard(state, win);
  const btn = mkBtn('jump');
  bindTouchButtons(rootOf([btn], { ownerDocument: doc }), state);
  kb.down('ArrowRight'); btn.down(1);
  assert.deepEqual([state.right, state.jump], [true, true]);
  win.fire('pagehide'); // bfcache/nav: keyup/pointerup nahi aayega
  assert.deepEqual([state.right, state.jump], [false, false]);
  win.fire('pageshow'); win.fire('focus'); // purana daba wapas nahi lagta
  doc.fire('visibilitychange');
  assert.deepEqual([state.right, state.jump], [false, false]);
  // Der wale stale keyup/up naye holder ko nahi kaatte.
  kb.down('ArrowRight'); btn.down(2);
  kb.up('ArrowRight'); // ye asal keyup hai, keyboard gaya
  assert.deepEqual([state.right, state.jump], [false, true]);
  btn.up(1); // stale ungli ka up: nayi ungli bachi
  assert.equal(state.jump, true);
  btn.up(2);
  assert.equal(state.jump, false);
  // Detach pagehide listener bhi hatata hai.
  kb.detach();
  assert.equal(win.count('pagehide'), 1); // sirf touch watcher bacha
});

test('modifier/composition: shortcut game nahi chalata, shift chalta hai', () => {
  const state = createInputState();
  const kb = mkKeyboard(state);
  let prevented = 0;
  const pd = () => { prevented++; };
  for (const mod of ['ctrlKey', 'metaKey', 'altKey']) {
    kb.down('KeyD', { [mod]: true, preventDefault: pd });
    kb.down('ArrowLeft', { [mod]: true, preventDefault: pd });
    kb.down('Space', { [mod]: true, preventDefault: pd });
  }
  kb.down('Space', { isComposing: true, preventDefault: pd });
  assert.deepEqual(state, { left: false, right: false, jump: false });
  assert.equal(prevented, 0); // browser shortcut/IME bacha
  kb.down('ArrowRight', { shiftKey: true }); // shift ke saath daba chalta hai
  assert.equal(state.right, true);
  kb.up('ArrowRight', { shiftKey: true });
  assert.equal(state.right, false);
  // Ctrl daba kar key dabayi (ignore), ctrl chhoda key ab bhi dabi:
  // repeat holder lagata hai, keyup chhodta hai.
  kb.down('KeyD', { ctrlKey: true });
  assert.equal(state.right, false);
  kb.down('KeyD', { repeat: true });
  assert.equal(state.right, true);
  // Dabi key ke saath ctrl+keyup: release ho, atke nahi.
  kb.up('KeyD', { ctrlKey: true });
  assert.equal(state.right, false);
});

test('element keyboard target: window blur + visibility dono mile', () => {
  const win = mkTarget();
  const doc = mkTarget({ visibilityState: 'visible', hidden: false, defaultView: win });
  const el = mkTarget({ ownerDocument: doc });
  const state = createInputState();
  const kb = mkKeyboard(state, el);
  assert.equal(win.count('blur'), 1);
  assert.equal(doc.count('visibilitychange'), 1);
  kb.down('ArrowRight');
  win.fire('blur'); // canvas focus mein tha, window gaya
  assert.equal(state.right, false);
  kb.down('ArrowRight');
  doc.visibilityState = 'hidden'; doc.hidden = true;
  doc.fire('visibilitychange');
  assert.equal(state.right, false);
  kb.detach();
  assert.equal(win.count('blur'), 0);
  assert.equal(doc.count('visibilitychange'), 0);
  // ownerDocument getter throw: target blur phir bhi kaam kare.
  const hostile = mkTarget();
  Object.defineProperty(hostile, 'ownerDocument',
    { get() { throw new Error('x'); } });
  const st2 = createInputState();
  const kb2 = mkKeyboard(st2, hostile);
  kb2.down('ArrowRight');
  hostile.fire('blur');
  assert.equal(st2.right, false);
  kb2.detach();
});

test('touch mouse button: right/middle daba nahi, primary chalta hai', () => {
  const state = createInputState();
  const kb = mkKeyboard(state);
  const btn = mkBtn('right');
  bindTouchButtons(rootOf([btn]), state);
  let prevented = 0;
  for (const button of [1, 2, 5]) {
    btn.down(1, { button, preventDefault: () => { prevented++; } });
  }
  assert.equal(state.right, false);
  assert.equal(prevented, 0); // context menu bacha
  btn.down(1, { button: 0 }); // primary mouse
  assert.equal(state.right, true);
  btn.up(1);
  btn.down(2); // bina button (touch/synthetic) waisa hi
  assert.equal(state.right, true);
  // Right-click ka up asal touch holder nahi kaatta.
  btn.fireEv('pointerup', { pointerId: 9, button: 2 });
  assert.equal(state.right, true);
  kb.down('ArrowRight');
  btn.up(2);
  assert.equal(state.right, true); // keyboard bacha
  kb.up('ArrowRight');
  assert.equal(state.right, false);
});

test('lostpointercapture: capture khoye to daba chhoote, doosra bache', () => {
  const state = createInputState();
  const kb = mkKeyboard(state);
  const btn = mkBtn('right');
  bindTouchButtons(rootOf([btn]), state);
  btn.down(1); btn.down(2);
  btn.fireEv('lostpointercapture', { pointerId: 1 }); // ek ungli capture khoyi
  assert.equal(state.right, true); // doosri bachi
  btn.up(2);
  btn.fireEv('lostpointercapture', { pointerId: 2 }); // up ke baad: no-op
  assert.equal(state.right, false);
  // Keyboard daba ho to lost capture use nahi kaatta.
  kb.down('ArrowRight');
  btn.down(3);
  btn.fireEv('lostpointercapture', { pointerId: 3 });
  assert.equal(state.right, true);
  kb.up('ArrowRight');
  assert.equal(state.right, false);
  // Capture khoye wahi ungli phir dabaye to chalta hai.
  btn.down(3);
  assert.equal(state.right, true);
  btn.up(3);
  assert.equal(state.right, false);
});

test('touch watcher fallback + unbind/detach throw par holder saaf', () => {
  // Root ke paas doc nahi, button ke paas hai: watcher lage.
  const win = mkTarget();
  const doc = mkTarget({ visibilityState: 'visible', hidden: false, defaultView: win });
  const btn = mkBtn('right', { ownerDocument: doc });
  const state = createInputState();
  const unbind = bindTouchButtons(rootOf([btn]), state);
  assert.equal(doc.count('visibilitychange'), 1);
  assert.equal(win.count('blur'), 1);
  btn.down(1);
  win.fire('pagehide');
  assert.equal(state.right, false);
  unbind();
  assert.equal(doc.count('visibilitychange'), 0);
  // Root ownerDocument getter throw, button doc phir bhi mile.
  const btn2 = mkBtn('right', { ownerDocument: doc });
  const hostile = { querySelectorAll: () => [btn2],
    get ownerDocument() { throw new Error('x'); } };
  const un2 = bindTouchButtons(hostile, state);
  assert.equal(doc.count('visibilitychange'), 1);
  un2();
  // removeEventListener throw: unbind holder phir bhi chhode.
  const btn3 = mkBtn('right');
  btn3.removeEventListener = () => { throw new Error('x'); };
  const un3 = bindTouchButtons(rootOf([btn3]), state);
  btn3.down(1);
  assert.equal(state.right, true);
  un3(); // throw nahi
  assert.equal(state.right, false);
  un3(); // double unbind no-op
  // Keyboard detach remove throw + double detach: watcher saaf.
  const tgt = mkTarget();
  const kb = mkKeyboard(state, tgt);
  tgt.removeEventListener = () => { throw new Error('x'); };
  kb.detach(); kb.detach();
});

test('rebind normalization: non-boolean maan holder se sync', () => {
  const state = createInputState();
  const kb = mkKeyboard(state);
  kb.down('ArrowRight');
  state.right = 1; // haath se non-boolean, holder ab bhi daba
  const btn = mkBtn('right');
  const unbind = bindTouchButtons(rootOf([btn]), state);
  assert.equal(state.right, true); // normalization ne holder nahi kaata
  kb.up('ArrowRight');
  assert.equal(state.right, false);
  unbind();
  // Non-boolean, koi holder nahi: false.
  state.jump = 'yes';
  bindTouchButtons(rootOf([mkBtn('jump')]), state);
  assert.equal(state.jump, false);
  // Haath se true (boolean) bind par bacha, press+release false (pin).
  const st2 = createInputState();
  st2.right = true;
  const b2 = mkBtn('right');
  bindTouchButtons(rootOf([b2]), st2);
  assert.equal(st2.right, true);
  b2.down(1); b2.up(1);
  assert.equal(st2.right, false);
});

test('sim mein: pagehide/ctrl/right-click khiladi nahi ghaseette', () => {
  const g = createEmptyGame({ name: 'A' });
  const s = createSim(g);
  const state = createInputState();
  const kb = mkKeyboard(state);
  const btn = mkBtn('right');
  bindTouchButtons(rootOf([btn]), state);
  for (let i = 0; i < 10; i++) stepSim(s, state); // settle
  const x0 = s.player.x;
  kb.down('KeyD', { ctrlKey: true }); // shortcut, daba nahi
  btn.down(1, { button: 2 }); // right-click, daba nahi
  for (let i = 0; i < 30; i++) stepSim(s, state);
  assert.equal(s.player.x, x0);
  kb.down('ArrowRight');
  for (let i = 0; i < 30; i++) stepSim(s, state);
  const x1 = s.player.x;
  assert.ok(x1 > x0);
  kb.target.fire('pagehide');
  for (let i = 0; i < 30; i++) stepSim(s, state);
  assert.equal(s.player.x, x1); // atka dabav ghaseet-ta nahi
});

test('exporter ke andar Wave54: pagehide, modifier, right-click, proto', () => {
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
  assert.ok(fakeWindow.count('pagehide') >= 1, 'export boot pagehide listener');
  const M = probe.modules;
  const state = M.input.createInputState();
  M.input.setInputHeld(state, '__proto__', {}, true); // throw nahi
  M.input.setInputHeld(state, 'toString', {}, true);
  const win = mkTarget({ document: mkTarget({ visibilityState: 'visible' }) });
  M.input.attachKeyboard(win, state);
  const btn = mkBtn('right');
  const doc = mkTarget({ visibilityState: 'visible', hidden: false,
    defaultView: mkTarget() });
  M.touch.bindTouchButtons(rootOf([btn], { ownerDocument: doc }), state);
  win.fire('keydown', { code: 'KeyD', ctrlKey: true, preventDefault() {} });
  assert.equal(state.right, false); // exported modifier guard
  btn.down(1, { button: 2 });
  assert.equal(state.right, false); // exported right-click guard
  win.fire('keydown', { code: 'ArrowRight', preventDefault() {} });
  btn.down(1);
  assert.equal(state.right, true);
  win.fire('pagehide'); // keyboard gaya, touch bacha
  assert.equal(state.right, true);
  btn.fireEv('lostpointercapture', { pointerId: 1 });
  assert.equal(state.right, false);
});
