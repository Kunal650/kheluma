// Wave 51 Task 318: sim input boolean aur. Wave50 mein input
// 'false'/1/object dabaa maana jaana fix hua tha; is wave mein
// keyboard/touch/replay/export player ke input roop: poora input
// string/number/null/array, throwing/mutating getter, frozen/
// kharab state, left+right ek saath, jump held vs tap. Asal bug:
// throwing getter/proxy input stepSim throw karta tha (frame loop
// rukta = hang), mutating getter ek hi frame ke substeps mein
// disha badal deta tha, frozen/string state par keyboard/touch
// handler throw karte the. Fix: stepSim input ek baar snapshot
// (sirf asal true, throw par false), keyboard/touch write guard.
// Normal hash pin 32c708e1 barkarar. Real phone UNTESTED; users 0,
// revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEmptyGame } from '../src/schema.js';
import { createSim, stepSim, simHash } from '../src/sim.js';
import {
  createInputState, attachKeyboard, keyToAction, replayInputs,
} from '../src/input.js';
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

test('normal hash barkarar: mila-jula 180 tick run Wave48/49/50 pin', () => {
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

test('poora input kharab roop: chalna/kudna/jeet nahi, tick chalta hai', () => {
  for (const inp of ['right', 'jump', 1, 0, true, false, null, undefined,
    42n, Symbol('x'), ['right'], [true], { right: 'false', jump: 1 }]) {
    const s = fresh();
    const x0 = s.player.x;
    run(s, inp, 30);
    assert.equal(s.player.x, x0, String(typeof inp));
    assert.equal(s.tick, 30);
    assert.equal(s.won, false);
    assert.equal(s.dead, false);
  }
  // Extra god/fly/won field ignore; asal true waisa hi chalta hai.
  const s = fresh();
  run(s, { right: true, fly: true, god: true, won: true, lives: 99 }, 30);
  assert.ok(s.player.x > 100);
  assert.equal(s.won, false);
  // Array/function par asal true prop object jaisa hi hai (god-mode nahi).
  for (const inp of [Object.assign([], { right: true }),
    Object.assign(() => {}, { right: true })]) {
    const s2 = fresh();
    run(s2, inp, 30);
    assert.ok(s2.player.x > 100);
    assert.equal(s2.won, false);
  }
  // Input object stepSim se mutate nahi hota; frozen input chalta hai.
  const inp = { right: true };
  run(fresh(), inp, 30);
  assert.deepEqual(inp, { right: true });
  const s3 = fresh();
  run(s3, Object.freeze({ right: true }), 30);
  assert.ok(s3.player.x > 100);
});

test('throwing getter/proxy input: hang nahi, baaki field kaam kare', () => {
  const s = fresh();
  const x0 = s.player.x;
  run(s, { left: true, get right() { throw new Error('boom'); },
    get jump() { throw new Error('boom'); } }, 30);
  assert.equal(s.tick, 30);
  assert.ok(s.player.x < x0); // left asal true chala, kharab field false
  const s2 = fresh();
  const proxy = new Proxy({}, { get() { throw new Error('proxy'); } });
  run(s2, proxy, 30);
  assert.equal(s2.tick, 30);
  assert.equal(s2.player.x, x0);
  assert.equal(s2.won, false);
  // Replay mein throwing entry bhi poora replay nahi todta.
  const r = replayInputs(createEmptyGame({ name: 'A' }),
    [{ right: true }, { get right() { throw new Error('x'); } }, null]);
  assert.equal(r.state.tick, 3);
});

test('mutating getter: ek frame mein snapshot, disha beech mein nahi badalti', () => {
  let reads = 0;
  const inp = {
    get right() { reads++; return true; },
    get left() { return reads > 1; }, // purana code: substep 2 se left
  };
  const s = fresh();
  stepSim(s, inp, 0.5); // 30 substep ek hi call mein
  assert.equal(reads, 1); // har field ek hi baar padha
  const control = fresh();
  stepSim(control, { right: true }, 0.5);
  assert.equal(simHash(s), simHash(control));
  // Jump toggle getter udaan nahi deta: apex held jump se zyada nahi.
  const tog = fresh();
  run(tog, {}, 10);
  const y0 = tog.player.y;
  let n = 0;
  let minTog = y0;
  for (let i = 0; i < 240; i++) {
    stepSim(tog, { get jump() { n++; return n % 2 === 1; } });
    minTog = Math.min(minTog, tog.player.y);
  }
  const held = fresh();
  run(held, {}, 10);
  let minHeld = y0;
  for (let i = 0; i < 240; i++) {
    stepSim(held, { jump: true });
    minHeld = Math.min(minHeld, held.player.y);
  }
  assert.ok(minTog >= minHeld, `toggle apex ${y0 - minTog} <= held ${y0 - minHeld}`);
  run(tog, {}, 120); // input band to zameen par wapas, hawa mein atka nahi
  assert.equal(tog.player.y, y0);
});

test('left+right ek saath: rukta hai, ek chhodo to doosra chalta hai', () => {
  const s = fresh();
  const x0 = s.player.x;
  const facing0 = s.player.facing;
  run(s, { left: true, right: true, jump: false }, 60);
  assert.equal(s.player.x, x0);
  assert.equal(s.player.vx, 0);
  assert.equal(s.player.facing, facing0);
  // Keyboard: dono dabao, right chhodo -> left chale.
  const state = createInputState();
  const handlers = {};
  const target = {
    addEventListener: (t, f) => { handlers[t] = f; },
    removeEventListener: (t) => { delete handlers[t]; },
  };
  const detach = attachKeyboard(target, state);
  const ev = (code) => ({ code, preventDefault() {} });
  handlers.keydown(ev('ArrowLeft'));
  handlers.keydown(ev('ArrowRight'));
  assert.deepEqual(state, { left: true, right: true, jump: false });
  handlers.keyup(ev('ArrowRight'));
  assert.deepEqual(state, { left: true, right: false, jump: false });
  const s2 = fresh();
  run(s2, state, 30);
  assert.ok(s2.player.x < x0);
  detach();
  // Touch: ek action ke do holder, ek chhodo to daba rahe.
  const mkBtn = (action) => {
    const h = {};
    return { dataset: { touch: action }, h,
      addEventListener: (t, f) => { h[t] = f; },
      removeEventListener: (t) => { delete h[t]; } };
  };
  const b1 = mkBtn('right');
  const b2 = mkBtn('right');
  const touchState = createInputState();
  const unbind = bindTouchButtons(
    { querySelectorAll: () => [b1, b2] }, touchState);
  b1.h.pointerdown({ preventDefault() {} });
  b2.h.pointerdown({ preventDefault() {} });
  b1.h.pointerup({ preventDefault() {} });
  assert.equal(touchState.right, true);
  b2.h.pointercancel({ preventDefault() {} });
  assert.equal(touchState.right, false);
  unbind();
});

test('jump held vs tap: held ek hi kood, tap chhota, dobara dabao to phir', () => {
  const held = fresh();
  run(held, {}, 10);
  const y0 = held.player.y;
  let jumps = 0;
  let prevVy = 0;
  let minHeld = y0;
  for (let i = 0; i < 240; i++) {
    stepSim(held, { jump: true });
    if (held.player.vy < -300 && prevVy >= -300) jumps++;
    prevVy = held.player.vy;
    minHeld = Math.min(minHeld, held.player.y);
  }
  assert.equal(jumps, 1); // zameen par wapas aakar auto-kood nahi
  assert.equal(held.player.y, y0);
  assert.ok(y0 - minHeld > 60);
  const tap = fresh();
  run(tap, {}, 10);
  stepSim(tap, { jump: true });
  let minTap = y0;
  for (let i = 0; i < 120; i++) {
    stepSim(tap, {});
    minTap = Math.min(minTap, tap.player.y);
  }
  assert.ok(y0 - minTap > 5 && y0 - minTap < y0 - minHeld);
  // Chhodkar dobara dabane par phir koodta hai.
  run(tap, {}, 10);
  stepSim(tap, { jump: true });
  assert.ok(tap.player.vy < 0);
  // Beech-kood kharab jump maan release hai, atka held nahi.
  const cut = fresh();
  run(cut, {}, 10);
  run(cut, { jump: true }, 3);
  run(cut, { jump: 'false' }, 120);
  assert.equal(cut.player.jumpHeld, false);
  assert.equal(cut.player.y, y0);
  // State mein kharab jumpHeld kood nahi rokta.
  const kharab = fresh();
  run(kharab, {}, 10);
  kharab.player.jumpHeld = 'false';
  stepSim(kharab, { jump: true });
  assert.ok(kharab.player.vy < 0);
});

test('keyboard/touch frozen/kharab state: handler throw nahi karta', () => {
  const mkTarget = () => {
    const h = {};
    return { h, addEventListener: (t, f) => { h[t] = f; },
      removeEventListener: (t) => { delete h[t]; } };
  };
  for (const state of [Object.freeze(createInputState()), null, undefined,
    'x', 42, true]) {
    const target = mkTarget();
    const detach = attachKeyboard(target, state);
    target.h.keydown({ code: 'ArrowRight', preventDefault() {} });
    target.h.keyup({ code: 'ArrowRight', preventDefault() {} });
    detach();
  }
  // Normal state waisa hi boolean banta hai; kharab code null hai.
  const state = createInputState();
  const target = mkTarget();
  attachKeyboard(target, state);
  target.h.keydown({ code: 'Space', preventDefault() {} });
  assert.equal(state.jump, true);
  for (const code of ['__proto__', 'constructor', null, 42, {},
    Object.create(null), Symbol('s'), ['ArrowLeft'], undefined]) {
    assert.equal(keyToAction(code), null);
  }
  assert.equal(keyToAction('KeyD'), 'right');
  const mkBtn = (action) => {
    const h = {};
    return { dataset: { touch: action }, h,
      addEventListener: (t, f) => { h[t] = f; },
      removeEventListener: (t) => { delete h[t]; } };
  };
  for (const st of [Object.freeze(createInputState()), 'x', 42, null,
    undefined, true]) {
    const btn = mkBtn('right');
    const unbind = bindTouchButtons({ querySelectorAll: () => [btn] }, st);
    btn.h.pointerdown({ preventDefault() {} });
    btn.h.pointerup({ preventDefault() {} });
    unbind();
  }
  // Touch bind kharab purane maan boolean false par lata hai.
  const st = { left: 'false', right: 1, jump: {} };
  bindTouchButtons({ querySelectorAll: () => [] }, st);
  assert.deepEqual(st, { left: false, right: false, jump: false });
});

test('replay: kharab script roop, deterministic hash manual run ke barabar', () => {
  for (const script of ['right', null, 42, {}]) {
    assert.throws(() => replayInputs(createEmptyGame({ name: 'A' }), script),
      TypeError);
  }
  const script = [null, 'right', 1, { right: 'false' }, [],
    ...Array(30).fill({ right: true }), { jump: true }, {}];
  const a = replayInputs(createEmptyGame({ name: 'A' }), script);
  const b = replayInputs(createEmptyGame({ name: 'A' }), script);
  assert.equal(a.hash, b.hash);
  const manual = fresh();
  for (const inp of script) stepSim(manual, inp);
  assert.equal(a.hash, simHash(manual));
  assert.equal(a.state.won, false);
});

test('export player input: wahi snapshot/guard, hash src ke barabar', () => {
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
  // Exported sim: throwing getter hang nahi, kharab input nahi chalta.
  const es = M.sim.createSim(structuredClone(probe.game));
  const x0 = es.player.x;
  for (let i = 0; i < 30; i++) {
    M.sim.stepSim(es, { get right() { throw new Error('x'); } });
  }
  assert.equal(es.tick, 30);
  assert.equal(es.player.x, x0);
  // Exported keyboard/touch frozen state throw nahi karta.
  const handlers = {};
  M.input.attachKeyboard({
    addEventListener: (t, f) => { handlers[t] = f; },
    removeEventListener() {},
  }, Object.freeze(M.input.createInputState()));
  handlers.keydown({ code: 'ArrowRight', preventDefault() {} });
  const btn = { dataset: { touch: 'right' }, h: {},
    addEventListener(t, f) { this.h[t] = f; }, removeEventListener() {} };
  const unbind = M.touch.bindTouchButtons(
    { querySelectorAll: () => [btn] },
    Object.freeze(M.input.createInputState()));
  btn.h.pointerdown({ preventDefault() {} });
  unbind();
  // Normal script par exported hash src hash ke barabar.
  const scriptInputs = [...Array(60).fill({ right: true }),
    ...Array(30).fill({ right: true, jump: true }),
    ...Array(60).fill({})];
  const e2 = M.sim.createSim(structuredClone(probe.game));
  for (const inp of scriptInputs) M.sim.stepSim(e2, inp);
  const s2 = createSim(structuredClone(probe.game));
  for (const inp of scriptInputs) stepSim(s2, inp);
  // Bundle mein simHash tree-shake hota hai; src hash dono state par.
  assert.equal(simHash(e2), simHash(s2));
});
