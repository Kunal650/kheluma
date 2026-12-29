// Wave 53 Task 328: input holder aur. Wave52 mein saajha holder
// registry aaya tha (keyboard+touch ek state, har source apna
// holder). Is wave mein: teen holder, blur/visibility par release,
// bhasha badalna daba button, exporter ke andar holder, repeat
// keydown, touch cancel. Asal bug mile: (1) blur/hidden par keyup
// nahi aata, daba atka rehta tha (keyboard+touch dono); (2) ek hi
// touch button par do ungli — ek uthi/cancel hui to doosri bhi
// band; (3) setInputHeld primitive state par throw karta tha.
// Fix src/input.js + src/touch.js mein. Normal hash pin 32c708e1
// barkarar. Real phone UNTESTED; users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEmptyGame } from '../src/schema.js';
import { createSim, stepSim, simHash } from '../src/sim.js';
import { createInputState, attachKeyboard, setInputHeld } from '../src/input.js';
import { bindTouchButtons, touchControlsHTML } from '../src/touch.js';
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
const mkBtn = (action) => {
  const h = {};
  return { dataset: { touch: action }, h,
    addEventListener(t, f) { (h[t] ??= []).push(f); },
    removeEventListener(t, f) { h[t] = (h[t] || []).filter((x) => x !== f); },
    fire(t, pointerId) {
      const ev = { preventDefault() {} };
      if (pointerId !== undefined) ev.pointerId = pointerId;
      for (const f of [...(h[t] || [])]) f(ev);
    },
    down(id) { this.fire('pointerdown', id); },
    up(id) { this.fire('pointerup', id); },
    cancel(id) { this.fire('pointercancel', id); },
    leave(id) { this.fire('pointerleave', id); } };
};
const rootOf = (btns, extra = {}) => ({
  querySelectorAll: () => btns, ...extra });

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

test('teen holder: ArrowRight+KeyD+touch, har kram mein aakhiri chhode tab band', () => {
  for (const order of [['kb1', 'kb2', 'touch'], ['touch', 'kb1', 'kb2'],
    ['kb2', 'touch', 'kb1']]) {
    const state = createInputState();
    const kb = mkKeyboard(state);
    const btn = mkBtn('right');
    bindTouchButtons(rootOf([btn]), state);
    kb.down('ArrowRight'); kb.down('KeyD'); btn.down(1);
    const release = { kb1: () => kb.up('ArrowRight'),
      kb2: () => kb.up('KeyD'), touch: () => btn.up(1) };
    release[order[0]]();
    assert.equal(state.right, true, `${order} pehla release`);
    release[order[1]]();
    assert.equal(state.right, true, `${order} doosra release`);
    release[order[2]]();
    assert.equal(state.right, false, `${order} aakhiri release`);
  }
  // Teen holder mein beech mein unbind: touch gaya, keyboard bache.
  const state = createInputState();
  const kb = mkKeyboard(state);
  const btn = mkBtn('jump');
  const unbind = bindTouchButtons(rootOf([btn]), state);
  kb.down('Space'); kb.down('KeyW'); btn.down(7);
  unbind();
  assert.equal(state.jump, true);
  kb.up('Space');
  assert.equal(state.jump, true);
  kb.up('KeyW');
  assert.equal(state.jump, false);
  // Teen holder mein beech mein blur: dono keyboard gaye, touch bacha.
  const st2 = createInputState();
  const kb2 = mkKeyboard(st2);
  const btn2 = mkBtn('right');
  bindTouchButtons(rootOf([btn2]), st2);
  kb2.down('ArrowRight'); kb2.down('KeyD'); btn2.down(1);
  kb2.target.fire('blur');
  assert.equal(st2.right, true); // touch holder ab bhi daba
  btn2.up(1);
  assert.equal(st2.right, false);
});

test('keyboard blur/visibility: daba atke nahi, touch holder bache', () => {
  const doc = mkTarget({ visibilityState: 'visible', hidden: false });
  const win = mkTarget({ document: doc });
  const state = createInputState();
  const kb = mkKeyboard(state, win);
  const btn = mkBtn('right');
  bindTouchButtons(rootOf([btn]), state); // bina ownerDocument: koi extra listener nahi
  kb.down('ArrowRight'); kb.down('Space'); btn.down(1);
  assert.deepEqual(state, { left: false, right: true, jump: true });
  win.fire('blur'); // keyup kabhi nahi aayega
  assert.equal(state.jump, false);
  assert.equal(state.right, true); // touch daba raha
  // Focus wapas, key ab bhi dabi hai: repeat keydown phir holder.
  kb.down('ArrowRight', { repeat: true });
  btn.up(1);
  assert.equal(state.right, true);
  kb.up('ArrowRight');
  assert.equal(state.right, false);
  // Visibility: visible par kuch nahi, hidden par release.
  kb.down('KeyD'); kb.down('ArrowLeft');
  doc.fire('visibilitychange');
  assert.deepEqual([state.left, state.right], [true, true]);
  doc.visibilityState = 'hidden'; doc.hidden = true;
  doc.fire('visibilitychange');
  assert.deepEqual([state.left, state.right], [false, false]);
  doc.visibilityState = 'visible'; doc.hidden = false;
  kb.down('KeyD');
  assert.equal(state.right, true); // wapas aakar naya dabav chalta hai
  kb.up('KeyD');
  // Target document ho (exporter fallback) to defaultView blur bhi.
  const win2 = mkTarget();
  const doc2 = mkTarget({ visibilityState: 'visible', defaultView: win2 });
  const st2 = createInputState();
  const kb2 = mkKeyboard(st2, doc2);
  kb2.down('ArrowRight');
  win2.fire('blur');
  assert.equal(st2.right, false);
  kb2.down('ArrowRight');
  doc2.visibilityState = 'hidden';
  doc2.fire('visibilitychange');
  assert.equal(st2.right, false);
  // Detach extra listener bhi hatata hai (purana pin: daba maan
  // detach par waisa hi rehta hai, app/exporter detach karte nahi).
  kb2.down('ArrowRight');
  kb2.detach();
  assert.equal(win2.count('blur'), 0);
  assert.equal(doc2.count('visibilitychange'), 0);
  assert.equal(doc2.count('keydown'), 0);
  assert.equal(st2.right, true);
});

test('touch blur/visibility: daba atke nahi, keyboard holder bache, listener leak nahi', () => {
  const win = mkTarget();
  const doc = mkTarget({ visibilityState: 'visible', hidden: false, defaultView: win });
  const state = createInputState();
  const kb = mkKeyboard(state); // alag target: uska blur yahan nahi
  const btn = mkBtn('right');
  const unbind = bindTouchButtons(rootOf([btn], { ownerDocument: doc }), state);
  assert.equal(doc.count('visibilitychange'), 1);
  assert.equal(win.count('blur'), 1);
  kb.down('ArrowRight'); btn.down(1); btn.down(2);
  doc.fire('visibilitychange'); // visible: kuch nahi
  assert.equal(state.right, true);
  doc.visibilityState = 'hidden'; doc.hidden = true;
  doc.fire('visibilitychange'); // pointercancel na aaya ho tab bhi saaf
  assert.equal(state.right, true); // keyboard holder bacha
  kb.up('ArrowRight');
  assert.equal(state.right, false); // dono ungliyan gayin
  doc.visibilityState = 'visible'; doc.hidden = false;
  btn.down(1);
  win.fire('blur');
  assert.equal(state.right, false);
  btn.down(1); // blur ke baad naya dabav chalta hai
  assert.equal(state.right, true);
  unbind();
  assert.equal(state.right, false);
  assert.equal(doc.count('visibilitychange'), 0);
  assert.equal(win.count('blur'), 0);
  // Bhasha badalne jaise bind/unbind cycle: listener jama nahi hote.
  for (let i = 0; i < 3; i++) {
    const b = mkBtn('right');
    const u = bindTouchButtons(rootOf([b], { ownerDocument: doc }), state);
    assert.equal(doc.count('visibilitychange'), 1);
    assert.equal(win.count('blur'), 1);
    u();
  }
  assert.equal(doc.count('visibilitychange'), 0);
  assert.equal(win.count('blur'), 0);
});

test('bhasha badalna daba button: atke nahi, keyboard daba rahe', () => {
  // app.js applyLang kram: unbind -> innerHTML nayi bhasha -> bind.
  const state = createInputState();
  const kb = mkKeyboard(state);
  let btn = mkBtn('right');
  let unbind = bindTouchButtons(rootOf([btn]), state);
  btn.down(1); btn.down(2); // do ungliyan dabaye hue bhasha badli
  for (const lang of ['en', 'hinglish', 'hi']) {
    unbind();
    assert.equal(state.right, false, `${lang}: purana daba atka nahi`);
    assert.ok(touchControlsHTML(lang).includes('data-touch="right"'));
    const old = btn;
    btn = mkBtn('right');
    unbind = bindTouchButtons(rootOf([btn]), state);
    assert.equal(state.right, false, `${lang}: naya button daba nahi`);
    old.up(1); old.up(2); // purane element ke der wale event be-asar
    assert.equal(state.right, false);
  }
  btn.down(1);
  assert.equal(state.right, true); // naya button chalta hai
  // Keyboard+touch dabaye bhasha badle: keyboard har cycle bacha rahe.
  kb.down('ArrowRight');
  for (let i = 0; i < 3; i++) {
    unbind();
    assert.equal(state.right, true);
    btn = mkBtn('right');
    unbind = bindTouchButtons(rootOf([btn]), state);
    assert.equal(state.right, true); // rebind normalization kaate nahi
  }
  kb.up('ArrowRight');
  assert.equal(state.right, false);
  unbind();
});

test('repeat keydown: holder nahi badhta, form-control kinare', () => {
  const state = createInputState();
  const kb = mkKeyboard(state);
  kb.down('ArrowRight');
  for (let i = 0; i < 20; i++) kb.down('ArrowRight', { repeat: true });
  kb.up('ArrowRight'); // ek keyup kaafi
  assert.equal(state.right, false);
  // Do key ke repeat ghule-mile: ek chhodo, doosra daba rahe.
  kb.down('ArrowRight'); kb.down('KeyD');
  for (let i = 0; i < 5; i++) {
    kb.down('ArrowRight', { repeat: true });
    kb.down('KeyD', { repeat: true });
  }
  kb.up('ArrowRight');
  assert.equal(state.right, true);
  kb.up('KeyD');
  assert.equal(state.right, false);
  // Daba hua key, focus form mein gaya: repeat ignore, holder rahe,
  // keyup form mein hi release kare (atke nahi).
  const input = { tagName: 'INPUT' };
  kb.down('ArrowRight');
  kb.down('ArrowRight', { repeat: true, target: input });
  assert.equal(state.right, true);
  kb.up('ArrowRight', { target: input });
  assert.equal(state.right, false);
  // Key form mein dabi (ignore), focus bahar aaya, repeat aaya:
  // key asal mein dabi hai, holder lagta hai, keyup chhodta hai.
  kb.down('KeyD', { target: input });
  assert.equal(state.right, false);
  kb.down('KeyD', { repeat: true });
  assert.equal(state.right, true);
  kb.up('KeyD');
  assert.equal(state.right, false);
  // Button par Space (click) jump holder nahi lagata, aur uska
  // keyup touch jump holder nahi kaatta.
  const btn = mkBtn('jump');
  bindTouchButtons(rootOf([btn]), state);
  btn.down(1);
  const button = { tagName: 'BUTTON' };
  kb.down('Space', { target: button });
  kb.up('Space', { target: button });
  assert.equal(state.jump, true);
  btn.up(1);
  assert.equal(state.jump, false);
});

test('touch cancel/leave: har ungli apna holder, anjaan pointer be-asar', () => {
  const state = createInputState();
  const btn = mkBtn('right');
  bindTouchButtons(rootOf([btn]), state);
  btn.down(1); btn.down(2); // ek hi button, do ungliyan
  btn.up(1);
  assert.equal(state.right, true); // doosri ungli ab bhi dabi
  btn.cancel(2);
  assert.equal(state.right, false);
  btn.down(1); btn.down(2);
  btn.cancel(1); // cancel ek ka, doosra bacha
  assert.equal(state.right, true);
  btn.leave(2);
  assert.equal(state.right, false);
  // Anjaan pointerId ke up/cancel/leave kisi ka holder nahi kaatte.
  btn.down(1);
  btn.up(99); btn.cancel(99); btn.leave(99);
  assert.equal(state.right, true);
  btn.up(1);
  btn.cancel(1); // up ke baad cancel: no-op, throw nahi
  assert.equal(state.right, false);
  // Wahi pointerId dobara down (duplicate): ek up kaafi.
  btn.down(1); btn.down(1);
  btn.up(1);
  assert.equal(state.right, false);
  // Bina pointerId wala dabav/release (synthetic) waisa hi.
  btn.down(); btn.down();
  assert.equal(state.right, true);
  btn.up();
  assert.equal(state.right, false);
  // Bina id release, ek hi id-ungli: wahi chhodta hai.
  btn.down(5);
  btn.up();
  assert.equal(state.right, false);
  // Bina id release, do ungliyan: kiski hai pata nahi, koi nahi kat-ti.
  btn.down(5); btn.down(6);
  btn.up();
  assert.equal(state.right, true);
  btn.up(5); btn.up(6);
  assert.equal(state.right, false);
  // Cancel ke baad wahi ungli phir dabaye to chalta hai.
  btn.down(1); btn.cancel(1); btn.down(1);
  assert.equal(state.right, true);
  btn.up(1);
  assert.equal(state.right, false);
});

test('setInputHeld kinare: kharab state/action throw nahi, holder alag-alag', () => {
  for (const bad of [null, undefined, 0, 'x', true]) {
    setInputHeld(bad, 'right', {}, true); // throw nahi
    setInputHeld(bad, 'right', {}, false);
  }
  const state = createInputState();
  const h1 = {};
  setInputHeld(state, 'right', h1, true);
  setInputHeld(state, 'bogus', {}, true); // anjaan action be-asar
  setInputHeld(state, 'bogus', h1, false);
  assert.equal(state.right, true);
  // Wahi holder doosre action par: ek chhodo, doosra daba rahe.
  setInputHeld(state, 'jump', h1, true);
  setInputHeld(state, 'right', h1, false);
  assert.deepEqual([state.right, state.jump], [false, true]);
  setInputHeld(state, 'jump', h1, false);
  // Wahi holder doosre state par alag hai.
  const other = createInputState();
  setInputHeld(state, 'left', h1, true);
  setInputHeld(other, 'left', h1, true);
  setInputHeld(state, 'left', h1, false);
  assert.deepEqual([state.left, other.left], [false, true]);
  // Kabhi na dabaye holder ka release doosre ko nahi kaatta.
  setInputHeld(other, 'left', {}, false);
  assert.equal(other.left, true);
  setInputHeld(other, 'left', h1, false);
  // Frozen state: throw nahi, daba lagta bhi nahi (Wave51 niyam).
  const frozen = Object.freeze(createInputState());
  setInputHeld(frozen, 'right', {}, true);
  assert.equal(frozen.right, false);
  // Kharab root (ownerDocument getter throw): bind/press/unbind chale.
  const st2 = createInputState();
  const btn = mkBtn('right');
  const hostile = { querySelectorAll: () => [btn],
    get ownerDocument() { throw new Error('x'); } };
  const unbind = bindTouchButtons(hostile, st2);
  btn.down(1);
  assert.equal(st2.right, true);
  unbind();
  assert.equal(st2.right, false);
});

test('sim mein: blur par khiladi ruke, cancel ek ungli par chalta rahe', () => {
  const g = createEmptyGame({ name: 'A' });
  const s = createSim(g);
  const state = createInputState();
  const kb = mkKeyboard(state);
  const btn = mkBtn('right');
  bindTouchButtons(rootOf([btn]), state);
  for (let i = 0; i < 10; i++) stepSim(s, state); // settle
  kb.down('ArrowRight');
  for (let i = 0; i < 30; i++) stepSim(s, state);
  const x1 = s.player.x;
  assert.ok(x1 > 100);
  kb.target.fire('blur'); // keyup kho gaya
  for (let i = 0; i < 30; i++) stepSim(s, state);
  assert.equal(s.player.x, x1); // atka hua dabav khiladi nahi ghaseet-ta
  // Do ungliyan: ek cancel, khiladi chalta rahe; doosri up, ruke.
  btn.down(1); btn.down(2);
  for (let i = 0; i < 10; i++) stepSim(s, state);
  btn.cancel(1);
  const x2 = s.player.x;
  for (let i = 0; i < 10; i++) stepSim(s, state);
  assert.ok(s.player.x > x2);
  btn.up(2);
  const x3 = s.player.x;
  for (let i = 0; i < 10; i++) stepSim(s, state);
  assert.equal(s.player.x, x3);
});

test('exporter ke andar holder: blur, do-ungli cancel, boot listener', () => {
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
  // Boot ne asal mein blur/visibility listener lagaye.
  assert.ok(fakeWindow.count('blur') >= 1, 'export boot blur listener');
  assert.ok(fakeDocument.count('visibilitychange') >= 1,
    'export boot visibility listener');
  const M = probe.modules;
  // Exported holder vyavhaar src jaisa: teen holder + blur.
  const state = M.input.createInputState();
  const win = mkTarget({ document: mkTarget({ visibilityState: 'visible' }) });
  const kb = { down: (code) => win.fire('keydown', { code, preventDefault() {} }),
    up: (code) => win.fire('keyup', { code, preventDefault() {} }) };
  M.input.attachKeyboard(win, state);
  const btn = mkBtn('right');
  const doc = mkTarget({ visibilityState: 'visible', hidden: false,
    defaultView: mkTarget() });
  const unbind = M.touch.bindTouchButtons(
    rootOf([btn], { ownerDocument: doc }), state);
  kb.down('ArrowRight'); kb.down('KeyD'); btn.down(1); btn.down(2);
  btn.cancel(1);
  assert.equal(state.right, true); // doosri ungli + keyboard
  win.fire('blur');
  assert.equal(state.right, true); // touch ungli bachi
  btn.up(2);
  assert.equal(state.right, false);
  // Exported touch visibility release + unbind listener saaf.
  btn.down(1);
  doc.visibilityState = 'hidden'; doc.hidden = true;
  doc.fire('visibilitychange');
  assert.equal(state.right, false);
  unbind();
  assert.equal(doc.count('visibilitychange'), 0);
  // Exported setInputHeld kharab state par throw nahi.
  M.input.setInputHeld(null, 'right', {}, true);
});
