// Wave 52 Task 323: sim snapshot aur. Wave51 mein snapshotInput
// aaya tha (throwing/mutating getter, har field sirf asal true, ek
// read). Is wave mein: snapshot ke baad input badalna, frozen/
// sealed input, proxy har get par alag jawab, getter doosre field
// ko badle, snapshot object khud, keyboard+touch dono ek saath,
// exporter ke andar wahi vyavhaar. Asal bug: keyboard+touch ek hi
// state par the aur ek source ka release doosre daba hue source ko
// bhi band kar deta tha (ArrowRight+KeyD par bhi). Fix: saajha
// holder registry (input.js setInputHeld, WeakMap). Normal hash
// pin 32c708e1 barkarar. Real phone UNTESTED; users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEmptyGame } from '../src/schema.js';
import * as simModule from '../src/sim.js';
import { createSim, stepSim, simHash } from '../src/sim.js';
import { createInputState, attachKeyboard } from '../src/input.js';
import { bindTouchButtons } from '../src/touch.js';
import { buildExportHtml, EXPORT_REQUIRED_MODULES } from '../src/exporter.js';
import { TEMPLATES } from '../src/templates.js';

function fresh(mut) {
  const g = createEmptyGame({ name: 'A' });
  if (mut) mut(g);
  return createSim(g);
}
function run(s, input, n) {
  for (let i = 0; i < n; i++) stepSim(s, input);
  return s;
}
function controlHash(input, dt) {
  const s = fresh();
  stepSim(s, input, dt);
  return simHash(s);
}
const mkKeyboard = (state) => {
  const h = {};
  const detach = attachKeyboard({
    addEventListener: (t, f) => { h[t] = f; },
    removeEventListener: (t) => { delete h[t]; },
  }, state);
  return { h, detach,
    down: (code) => h.keydown({ code, preventDefault() {} }),
    up: (code) => h.keyup({ code, preventDefault() {} }) };
};
const mkTouchBtn = (action) => {
  const h = {};
  return { dataset: { touch: action }, h,
    addEventListener(t, f) { this.h[t] = f; },
    removeEventListener(t) { delete this.h[t]; },
    down() { this.h.pointerdown({ preventDefault() {} }); },
    up() { this.h.pointerup({ preventDefault() {} }); } };
};

test('normal hash barkarar: mila-jula 180 tick run pin 32c708e1', () => {
  const s = fresh((g) => {
    g.entities.push(
      { id: 'e1', type: 'enemy', x: 8, y: 10, props: { speed: 60, range: 3 } },
      { id: 'p1', type: 'movingPlatform', x: 5, y: 8, props: { wTiles: 3, distance: 2, speed: 60 } },
    );
    g.settings = { lives: 3, timeLimitSec: 60 };
  });
  run(s, { right: true }, 90);
  run(s, { right: true, jump: true }, 30);
  run(s, {}, 60);
  assert.equal(simHash(s), '32c708e1');
});

test('snapshot ke baad mutation: is frame ke substep nahi badalte', () => {
  // Aakhiri read (jump) backing ke saare field palat de; snapshot
  // pehle hi ban chuka, 30 substep purane snapshot par chalte hain.
  const backing = { left: false, right: true, jump: false };
  const order = [];
  const inp = {
    get left() { order.push('left'); return backing.left; },
    get right() { order.push('right'); return backing.right; },
    get jump() {
      order.push('jump');
      backing.left = true; backing.right = false; backing.jump = true;
      return false;
    },
  };
  const s = fresh();
  stepSim(s, inp, 0.5);
  assert.deepEqual(order, ['left', 'right', 'jump']); // ek-ek read, yahi kram
  assert.equal(simHash(s), controlHash({ right: true }, 0.5));
  // Agla frame naya snapshot leta hai: palta hua backing ab dikhta hai.
  const x1 = s.player.x;
  backing.jump = false; // kood alag rakho, sirf disha jaancho
  stepSim(s, inp, 0.5);
  assert.ok(s.player.x < x1); // ab left
  // Caller frame ke beech (call ke baad) badle to pichhla hash nahi
  // badalta; agla frame naye maan par chalta hai (keyboard waisa hi).
  const plain = { right: true };
  const s2 = fresh();
  run(s2, plain, 30);
  const hashBefore = simHash(s2);
  plain.right = false; plain.left = true;
  assert.equal(simHash(s2), hashBefore);
  const x2 = s2.player.x;
  run(s2, plain, 30);
  assert.ok(s2.player.x < x2);
  // stepSim input ko na mutate karta hai na freeze.
  const untouched = { right: true };
  run(fresh(), untouched, 30);
  assert.deepEqual(untouched, { right: true });
  assert.equal(Object.isFrozen(untouched), false);
});

test('frozen/sealed/preventExtensions input: asal true chalta hai', () => {
  for (const inp of [
    Object.freeze({ right: true }),
    Object.seal({ right: true }),
    Object.preventExtensions({ right: true }),
    Object.freeze({ get right() { return true; } }),
    Object.seal({ get right() { return true; } }),
  ]) {
    const s = fresh();
    const x0 = s.player.x;
    run(s, inp, 30);
    assert.ok(s.player.x > x0);
    assert.equal(s.tick, 30);
    assert.equal(s.won, false);
  }
  // Non-writable prop wala input bhi sirf padha jaata hai.
  const ro = {};
  Object.defineProperty(ro, 'right', { value: true, writable: false });
  const s2 = fresh();
  run(s2, ro, 30);
  assert.ok(s2.player.x > 100);
  // Revoked proxy: hang/throw nahi, tick chalta hai, chalna nahi.
  const { proxy, revoke } = Proxy.revocable({ right: true }, {});
  revoke();
  const s3 = fresh();
  const x3 = s3.player.x;
  run(s3, proxy, 30);
  assert.equal(s3.tick, 30);
  assert.equal(s3.player.x, x3);
  // Sealed state par keyboard+touch cross-holder kaam karta hai
  // (maujooda prop writable hai); frozen/non-writable par throw nahi.
  const sealed = Object.seal(createInputState());
  const kb = mkKeyboard(sealed);
  const btn = mkTouchBtn('right');
  bindTouchButtons({ querySelectorAll: () => [btn] }, sealed);
  kb.down('ArrowRight'); btn.down(); btn.up();
  assert.equal(sealed.right, true);
  kb.up('ArrowRight');
  assert.equal(sealed.right, false);
  const frozen = Object.freeze(createInputState());
  const kb2 = mkKeyboard(frozen);
  const btn2 = mkTouchBtn('right');
  bindTouchButtons({ querySelectorAll: () => [btn2] }, frozen);
  kb2.down('ArrowRight'); btn2.down(); btn2.up(); kb2.up('ArrowRight');
  assert.equal(frozen.right, false); // daba nahi lagta, throw bhi nahi
});

test('proxy har get par alag jawab: frame mein ek snapshot, deterministic', () => {
  // Bade dt par bhi har field ek hi read; poora frame ek disha.
  let reads = 0;
  const alt = new Proxy({}, {
    get: (t, k) => { reads++; return k === 'right' ? reads % 3 === 2 : false; },
  });
  const s = fresh();
  stepSim(s, alt, 0.5); // left(false) right(true) jump(false) ek baar
  assert.equal(reads, 3);
  assert.equal(simHash(s), controlHash({ right: true }, 0.5));
  // Frame-dar-frame palatne wala proxy: do run ka hash barabar,
  // jeet/hang nahi.
  const mkAlt = () => {
    let n = 0;
    return new Proxy({}, { get: (t, k) => k === 'right' ? (++n % 2 === 1) : false });
  };
  const a = run(fresh(), mkAlt(), 60);
  const b = run(fresh(), mkAlt(), 60);
  assert.equal(simHash(a), simHash(b));
  assert.equal(a.tick, 60);
  assert.equal(a.won, false);
  // Har get par true (anjaan field bhi): left+right cancel, jagah wahi.
  const allTrue = new Proxy({}, { get: () => true });
  const s2 = fresh();
  const x0 = s2.player.x;
  stepSim(s2, allTrue, 0.5);
  assert.equal(s2.player.x, x0);
  // Sirf jump get throw kare to right chalta hai, kood nahi.
  const sel = new Proxy({ right: true }, {
    get: (t, k) => { if (k === 'jump') throw new Error('x'); return t[k]; },
  });
  const s3 = fresh();
  run(s3, sel, 30);
  assert.ok(s3.player.x > x0);
  assert.equal(s3.player.jumpHeld, false);
});

test('getter doosre field ko badle: kram pin, snapshot atomic nahi', () => {
  // left getter right ko true kare to right read mein dikhta hai
  // (kram left->right->jump; ye seema doc mein sach likhi hai).
  const backing = { right: false };
  const inp = {
    get left() { backing.right = true; return false; },
    get right() { return backing.right; },
  };
  const s = fresh();
  stepSim(s, inp, 0.5);
  assert.equal(simHash(s), controlHash({ right: true }, 0.5));
  // Padha ja chuka field baad ke getter se nahi badalta: right
  // getter backing.left band kare, snapshot mein left+right dono.
  const b2 = { left: true };
  const inp2 = {
    get left() { return b2.left; },
    get right() { b2.left = false; return true; },
  };
  const s2 = fresh();
  const x0 = s2.player.x;
  stepSim(s2, inp2, 0.5);
  assert.equal(s2.player.x, x0); // cancel, hash control ke barabar
  assert.equal(simHash(s2), controlHash({ left: true, right: true }, 0.5));
  // Getter badalkar throw kare: apna field false, badla hua chalta hai.
  const b3 = { right: false };
  const inp3 = {
    get left() { b3.right = true; throw new Error('x'); },
    get right() { return b3.right; },
  };
  const s3 = fresh();
  stepSim(s3, inp3, 0.5);
  assert.equal(simHash(s3), controlHash({ right: true }, 0.5));
  assert.equal(s3.tick, 30);
});

test('snapshot object khud: bahar nahi milta, input alias surakshit', () => {
  // snapshotInput export nahi hai; bahar wala use freeze/mutate
  // kar hi nahi sakta, stepSim state hi lautata hai input nahi.
  assert.equal('snapshotInput' in simModule, false);
  const s = fresh();
  const inp = { right: true };
  assert.equal(stepSim(s, inp), s);
  // Input wahi object ho jo player hai (alias) to bhi snapshot
  // boolean copy hai; sim bigadta nahi.
  const s2 = fresh();
  s2.player.right = true;
  const x0 = s2.player.x;
  run(s2, s2.player, 30);
  assert.ok(s2.player.x > x0);
  assert.equal(s2.won, false);
});

test('keyboard+touch ek saath: ek chhode to doosra daba rahe', () => {
  const state = createInputState();
  const kb = mkKeyboard(state);
  const btn = mkTouchBtn('right');
  const unbind = bindTouchButtons({ querySelectorAll: () => [btn] }, state);
  kb.down('ArrowRight');
  btn.down(); btn.up(); // touch chhoda, keyboard ab bhi daba
  assert.equal(state.right, true);
  kb.up('ArrowRight');
  assert.equal(state.right, false);
  btn.down();
  kb.down('KeyD'); kb.up('KeyD'); // keyboard chhoda, touch daba
  assert.equal(state.right, true);
  kb.up('ArrowRight'); // bina dabaye keyup touch holder nahi kaatta
  assert.equal(state.right, true);
  unbind(); // unbind sirf apna holder chhodta hai
  assert.equal(state.right, false);
  // Do key ek hi action: ArrowRight+KeyD, ek chhodo to doosra daba.
  const st2 = createInputState();
  const kb2 = mkKeyboard(st2);
  kb2.down('ArrowRight'); kb2.down('KeyD');
  kb2.down('ArrowRight'); // key repeat holder nahi badhata
  kb2.up('ArrowRight');
  assert.equal(st2.right, true);
  kb2.up('KeyD');
  assert.equal(st2.right, false);
  // Teen holder: keyboard + do touch button, aakhiri chhode tab band.
  const st3 = createInputState();
  const kb3 = mkKeyboard(st3);
  const b1 = mkTouchBtn('jump');
  const b2 = mkTouchBtn('jump');
  bindTouchButtons({ querySelectorAll: () => [b1, b2] }, st3);
  kb3.down('Space'); b1.down(); b2.down();
  kb3.up('Space'); b1.up();
  assert.equal(st3.jump, true);
  b2.up();
  assert.equal(st3.jump, false);
  // Unbind/rebind (app language badalne par) keyboard daba rahe.
  const st4 = createInputState();
  const kb4 = mkKeyboard(st4);
  const oldBtn = mkTouchBtn('right');
  const unbindOld = bindTouchButtons({ querySelectorAll: () => [oldBtn] }, st4);
  kb4.down('ArrowRight'); oldBtn.down();
  unbindOld();
  assert.equal(st4.right, true); // keyboard holder bacha
  const newBtn = mkTouchBtn('right');
  bindTouchButtons({ querySelectorAll: () => [newBtn] }, st4);
  assert.equal(st4.right, true); // rebind normalization daba nahi kaatta
  kb4.up('ArrowRight');
  assert.equal(st4.right, false);
  // Seema pin: haath se true kiya state holder nahi hai; touch
  // press+release use false kar deta hai (purana vyavhaar).
  const st5 = createInputState();
  st5.right = true;
  const b5 = mkTouchBtn('right');
  bindTouchButtons({ querySelectorAll: () => [b5] }, st5);
  b5.down(); b5.up();
  assert.equal(st5.right, false);
});

test('keyboard left + touch right: sim mein cancel, ek chhode to chale', () => {
  const state = createInputState();
  const kb = mkKeyboard(state);
  const btn = mkTouchBtn('right');
  bindTouchButtons({ querySelectorAll: () => [btn] }, state);
  const s = fresh();
  const x0 = s.player.x;
  kb.down('ArrowLeft'); btn.down();
  run(s, state, 60);
  assert.equal(s.player.x, x0);
  btn.up(); // touch chhoda, keyboard left daba hai
  run(s, state, 30);
  assert.ok(s.player.x < x0);
  kb.up('ArrowLeft');
  // Space+touch jump: Space chhodo, touch daba rahe to held hi
  // rehta hai — landing par auto-kood nahi, ek hi kood.
  const st2 = createInputState();
  const kb2 = mkKeyboard(st2);
  const jbtn = mkTouchBtn('jump');
  bindTouchButtons({ querySelectorAll: () => [jbtn] }, st2);
  const s2 = fresh();
  run(s2, {}, 10);
  const y0 = s2.player.y;
  kb2.down('Space'); jbtn.down();
  run(s2, st2, 5);
  kb2.up('Space');
  assert.equal(st2.jump, true);
  let jumps = 0;
  let prevVy = s2.player.vy;
  for (let i = 0; i < 240; i++) {
    stepSim(s2, st2);
    if (s2.player.vy < -300 && prevVy >= -300) jumps++;
    prevVy = s2.player.vy;
  }
  assert.equal(jumps, 0); // pehla kood pehle ho chuka, dobara nahi
  assert.equal(s2.player.y, y0);
  jbtn.up();
  run(s2, st2, 10);
  jbtn.down();
  stepSim(s2, st2);
  assert.ok(s2.player.vy < 0); // chhodkar dabao to phir kood
  jbtn.up();
});

test('exporter andar wahi snapshot + cross-holder vyavhaar', () => {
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
  const fakeWindow = {
    devicePixelRatio: 1, addEventListener() {}, removeEventListener() {},
  };
  const fakeDocument = {
    defaultView: fakeWindow,
    getElementById: (id) => els[id] ?? null,
    createElement: () => makeEl('created'),
    addEventListener() {},
  };
  delete globalThis.__khelumaProbe;
  const script = match[1] +
    '\n;globalThis.__khelumaProbe={modules:__kheluma_modules,game:__KHELUMA_GAME__};';
  new Function('document', 'window', 'performance',
    'requestAnimationFrame', 'navigator', script)(
    fakeDocument, fakeWindow, performance, () => {}, {});
  const probe = globalThis.__khelumaProbe;
  delete globalThis.__khelumaProbe;
  assert.ok(probe && probe.modules.sim && probe.modules.input
    && probe.modules.touch);
  const M = probe.modules;
  // Exported keyboard+touch cross-holder (touch->input import bundle
  // mein sahi bandha hai ya nahi, yahi saboot hai).
  const state = M.input.createInputState();
  const handlers = {};
  M.input.attachKeyboard({
    addEventListener: (t, f) => { handlers[t] = f; },
    removeEventListener() {},
  }, state);
  const btn = mkTouchBtn('right');
  const unbind = M.touch.bindTouchButtons(
    { querySelectorAll: () => [btn] }, state);
  handlers.keydown({ code: 'ArrowRight', preventDefault() {} });
  btn.down(); btn.up();
  assert.equal(state.right, true); // keyboard daba raha
  handlers.keyup({ code: 'ArrowRight', preventDefault() {} });
  assert.equal(state.right, false);
  btn.down();
  handlers.keydown({ code: 'KeyD', preventDefault() {} });
  handlers.keyup({ code: 'KeyD', preventDefault() {} });
  assert.equal(state.right, true); // touch daba raha
  unbind();
  assert.equal(state.right, false);
  // Exported sim snapshot: palatne wala proxy + sealed input,
  // hash src control ke barabar.
  const es = M.sim.createSim(structuredClone(probe.game));
  let reads = 0;
  const alt = new Proxy({}, {
    get: (t, k) => { reads++; return k === 'right' ? reads % 3 === 2 : false; },
  });
  M.sim.stepSim(es, alt, 0.5);
  assert.equal(reads, 3);
  const cs = createSim(structuredClone(probe.game));
  stepSim(cs, { right: true }, 0.5);
  assert.equal(simHash(es), simHash(cs));
  const es2 = M.sim.createSim(structuredClone(probe.game));
  for (let i = 0; i < 30; i++) M.sim.stepSim(es2, Object.seal({ right: true }));
  const cs2 = createSim(structuredClone(probe.game));
  for (let i = 0; i < 30; i++) stepSim(cs2, { right: true });
  assert.equal(simHash(es2), simHash(cs2));
});
