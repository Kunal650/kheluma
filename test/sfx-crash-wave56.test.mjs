// Task 342 (Wave 56): SFX crash kinare aur gehre.
// Wave 55 ne degraded sfx (toota module/partial return) teeno
// parat par theek kiya tha; ye file asal src/sfx.js ke crash
// kinare jaanchti hai. Probe se saabit hue asal bug:
//   1. setMuted/stopMusic/setMusicVolume throw karte the jab
//      musicGain.gain access throw kare — mute button desync,
//      exit-play aadha rukta tha.
//   2. osc.stop() throw kare to started oscillator graph mein
//      leak/drone, baaki notes bhi gayab (ek hi try poore play par).
//   3. Tez repeat play par koi seema nahi — 500 coin = 1000
//      oscillator node baadh.
//   4. Band (closed) AudioContext hamesha ke liye awaaz maar
//      deta tha; interrupted state par resume hi nahi hota tha.
//   5. createSfx ke opts getter / evil naam (throwing toString)
//      throw karte the — editor frame loop mein play/soundForEvent
//      throw = requestAnimationFrame kabhi nahi = khel mara.
//   6. musicGain connect throw ke baad unconnected gain yaad
//      rehta tha — dhun chup-chaap "bajti" (musicPlaying jhooth),
//      timer oscillator churn karta rehta tha.
//   7. Mute/stop par scheduled music notes zinda rehte the —
//      unmute+restart par purani dhun nayi ke upar bajti thi;
//      music tick throw uncaught banta tha.
// Fix sirf src/sfx.js mein: never-throw API, per-note cleanup +
// onended/prune disconnect, voice cap, closed-context recovery
// (seema ke saath), tick generation guard.
// Real phone/awaaz/screen-reader UNTESTED — fake AudioContext/
// fake-DOM saboot hai. Pilot gate 0/10, users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSfx, soundForEvent, MAX_VOLUME } from '../src/sfx.js';
import { boot } from '../src/app.js';
import { TEMPLATES } from '../src/templates.js';
import { formatExportDegradedNotice } from '../src/error-messages.js';
import { buildExportHtml, EXPORT_REQUIRED_MODULES } from '../src/exporter.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const settle = (ms = 30) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------ fake audio
function param() {
  return {
    value: 0, sets: [],
    setValueAtTime(v, t) {
      if (!Number.isFinite(v) || !Number.isFinite(t)) throw new TypeError('non-finite');
      this.sets.push(v); this.value = v;
    },
    exponentialRampToValueAtTime(v, t) {
      if (!Number.isFinite(v) || v <= 0 || !Number.isFinite(t)) throw new RangeError('exp');
      this.sets.push(v);
    },
    linearRampToValueAtTime(v, t) {
      if (!Number.isFinite(v) || !Number.isFinite(t)) throw new TypeError('non-finite');
      this.sets.push(v);
    },
  };
}
function fakeCtx(over = {}) {
  const ctx = {
    currentTime: 1, state: 'running', destination: { kind: 'dest' },
    oscillators: [], gains: [], resumeCalls: 0, closed: false,
    resume() { ctx.resumeCalls += 1; ctx.state = 'running'; return Promise.resolve(); },
    close() { ctx.closed = true; ctx.state = 'closed'; return Promise.resolve(); },
    createOscillator() {
      const osc = {
        type: null, frequency: param(), connectedTo: null,
        startedAt: null, stoppedAt: null, disconnected: false, onended: null,
        connect(n) { osc.connectedTo = n; },
        disconnect() { osc.disconnected = true; },
        start(t) { osc.startedAt = t; },
        stop(t) { osc.stoppedAt = t; },
      };
      ctx.oscillators.push(osc);
      return osc;
    },
    createGain() {
      const node = {
        gain: param(), connectedTo: null, disconnected: false,
        connect(n) { node.connectedTo = n; },
        disconnect() { node.disconnected = true; },
      };
      ctx.gains.push(node);
      return node;
    },
    ...over,
  };
  return ctx;
}
const sfxOn = (ctx, extra = {}) =>
  createSfx({ contextFactory: () => ctx, storage: null, ...extra });

// ------------------------------------------- band/suspended context
test('342 suspended/interrupted: resume hota hai, reject/throw bhi khel na roke', async () => {
  for (const state of ['suspended', 'interrupted']) {
    const ctx = fakeCtx({ state });
    const sfx = sfxOn(ctx);
    assert.equal(sfx.play('tap'), true, state);
    assert.equal(ctx.resumeCalls, 1, `${state} par resume`);
  }
  const rejecting = fakeCtx({ state: 'suspended' });
  rejecting.resume = () => Promise.reject(new Error('autoplay mana'));
  assert.equal(sfxOn(rejecting).play('tap'), true, 'resume reject par bhi play safe');
  await settle(); // unhandled rejection hota to process shikayat karta
  const throwing = fakeCtx({ state: 'suspended' });
  throwing.resume = () => { throw new Error('resume boom'); };
  assert.equal(sfxOn(throwing).unlock(), true, 'resume throw par unlock safe');
  const noState = fakeCtx();
  Object.defineProperty(noState, 'state', { get() { throw new Error('state boom'); } });
  assert.equal(sfxOn(noState).play('tap'), true, 'state getter throw par bhi play');
});

test('342 closed context: naya context ban ke awaaz wapas, baadh seema mein', () => {
  const first = fakeCtx();
  const second = fakeCtx();
  let made = 0;
  const sfx = createSfx({
    contextFactory: () => (++made === 1 ? first : second), storage: null,
  });
  assert.equal(sfx.play('tap'), true);
  assert.equal(sfx.startMusic('gali-dhun'), true);
  first.state = 'closed'; // beech khel mein context band
  assert.equal(sfx.play('coin'), true, 'band context ke baad awaaz wapas');
  assert.equal(second.oscillators.length, 2, 'naya context istemal hua');
  assert.equal(sfx.musicPlaying(), null, 'band context ki dhun saaf');
  sfx.stopMusic();

  // Factory har baar band context de to seema ke baad ruk jaaye,
  // har play par naya context banane ki baadh na aaye.
  let calls = 0;
  const dead = createSfx({
    contextFactory: () => { calls += 1; return fakeCtx({ state: 'closed' }); },
    storage: null,
  });
  assert.equal(dead.play('tap'), false);
  const afterFirst = calls;
  assert.ok(afterFirst <= 3, `band factory koshish seema mein (${afterFirst})`);
  assert.equal(dead.play('tap'), false);
  assert.equal(dead.unlock(), false);
  assert.equal(calls, afterFirst, 'nakami ke baad factory churn nahi');
});

test('342 factory throw/garbage/null: seema mein retry, transient nakami se recovery', () => {
  let n = 0;
  const good = fakeCtx();
  const flaky = createSfx({
    contextFactory: () => { n += 1; if (n < 3) throw new Error('no ctx'); return good; },
    storage: null,
  });
  assert.equal(flaky.play('tap'), true, 'do nakami ke baad teesri koshish safal');
  let m = 0;
  const garbage = createSfx({
    contextFactory: () => { m += 1; return m === 1 ? {} : fakeCtx(); },
    storage: null,
  });
  assert.equal(garbage.play('tap'), true, 'garbage ke baad asal context');
  for (const contextFactory of [() => null, () => { throw new Error('x'); }, () => 42]) {
    const sfx = createSfx({ contextFactory, storage: null });
    assert.equal(sfx.play('win'), false);
    assert.equal(sfx.startMusic('gali-dhun'), false);
    assert.equal(sfx.musicPlaying(), null, 'jhoothi dhun nahi');
    assert.equal(sfx.setMuted(true), true, 'mute phir bhi kaam kare');
  }
  // currentTime ajnabi (NaN/Infinity/negative) param tak na pahunche
  for (const t of [NaN, Infinity, -Infinity, -5, 'abhi']) {
    const ctx = fakeCtx({ currentTime: t });
    assert.equal(sfxOn(ctx).play('tap'), true, `currentTime=${String(t)}`);
    assert.ok(Number.isFinite(ctx.oscillators[0].startedAt), 'start time finite');
  }
});

// ---------------------------------------------- createSfx / naam throw
test('342 createSfx opts getter throw kare to bhi boot safe, evil naam safe', () => {
  const evil = { toString() { throw new Error('tostr'); } };
  for (const opts of [
    { get volume() { throw new Error('vol'); } },
    { get storage() { throw new Error('sto'); } },
    { get contextFactory() { throw new Error('fac'); } },
    new Proxy({}, { get() { throw new Error('get'); }, has() { throw new Error('has'); } }),
    null, 42, 'awaaz',
  ]) {
    const sfx = createSfx(opts);
    assert.equal(typeof sfx.play, 'function');
    assert.equal(sfx.isMuted(), false);
    assert.ok(sfx.volume > 0 && sfx.volume <= MAX_VOLUME);
  }
  const ctx = fakeCtx();
  const sfx = sfxOn(ctx);
  for (const bad of [evil, Symbol('x'), null, undefined, 42, {}, []]) {
    assert.equal(soundForEvent(bad), null, 'soundForEvent ajnabi type');
    assert.equal(sfx.play(bad), false, 'play ajnabi naam');
    assert.equal(sfx.startMusic(bad), false, 'startMusic ajnabi id');
  }
  assert.equal(ctx.oscillators.length, 0, 'ajnabi naam par node nahi bane');
  assert.equal(sfx.play('tap'), true, 'uske baad asal awaaz chale');
});

// ------------------------------------------- beech mein throw (note)
test('342 play beech mein throw: baaki notes bajein, toota node leak na ho', () => {
  // Doosra oscillator bante hi throw
  const ctxA = fakeCtx();
  const origA = ctxA.createOscillator;
  let calls = 0;
  ctxA.createOscillator = () => {
    calls += 1;
    if (calls === 2) throw new Error('osc boom');
    return origA();
  };
  assert.equal(sfxOn(ctxA).play('win'), true, 'ek note toota, baaki baje');
  assert.equal(ctxA.oscillators.length, 3, 'win ke 3 note schedule hue');

  // osc.stop har baar throw: started osc drone na bane
  const ctxB = fakeCtx();
  const origB = ctxB.createOscillator;
  ctxB.createOscillator = () => {
    const o = origB();
    o.stop = () => { throw new Error('stop boom'); };
    return o;
  };
  assert.equal(sfxOn(ctxB).play('win'), true);
  assert.equal(ctxB.oscillators.length, 4, 'chaaro note koshish hue');
  assert.ok(ctxB.oscillators.every((o) => o.disconnected),
    'stop-throw wale osc graph se hate (drone leak nahi)');

  // connect / frequency param throw: note skip, cleanup, baaki chalein
  for (const breakIt of ['connect', 'freq', 'gain']) {
    const ctx = fakeCtx();
    const origOsc = ctx.createOscillator;
    const origGain = ctx.createGain;
    let first = true;
    ctx.createOscillator = () => {
      const o = origOsc();
      if (first && breakIt === 'connect') o.connect = () => { throw new Error('c'); };
      if (first && breakIt === 'freq') {
        o.frequency.setValueAtTime = () => { throw new Error('f'); };
      }
      first = false;
      return o;
    };
    if (breakIt === 'gain') {
      let gFirst = true;
      ctx.createGain = () => {
        const g = origGain();
        if (!gFirst && ctx.gains.length === 2) {
          g.gain.setValueAtTime = () => { throw new Error('g'); };
        }
        gFirst = false;
        return g;
      };
    }
    assert.equal(sfxOn(ctx).play('coin'), true, `${breakIt} throw par doosra note baje`);
    assert.ok(ctx.oscillators[0].disconnected, `${breakIt}: toota osc saaf`);
  }
});

test('342 mute/stop/volume throw na karein jab gain access toota ho', () => {
  const ctx = fakeCtx();
  const sfx = sfxOn(ctx);
  assert.equal(sfx.startMusic('gali-dhun', 0.6), true);
  const musicGain = ctx.gains[1];
  Object.defineProperty(musicGain, 'gain', {
    get() { throw new Error('gain boom'); },
  });
  assert.equal(sfx.setMusicVolume(0.5), 0.5, 'slider handler na gire');
  assert.equal(sfx.setMuted(true), true, 'mute click na gire');
  assert.equal(sfx.isMuted(), true);
  assert.equal(sfx.musicPlaying(), null);
  sfx.stopMusic(); // throw kare to test girega
  assert.equal(sfx.setMuted(false), false);
});

// ---------------------------------------------- tez repeat / leak cap
test('342 tez repeat play: voice cap, samay/onended par jagah khaali', () => {
  const ctx = fakeCtx();
  const sfx = sfxOn(ctx);
  let ok = 0;
  for (let i = 0; i < 500; i++) if (sfx.play('coin')) ok += 1;
  assert.equal(ok, 16, '32 note cap: 16 coin (2 note each) ek saath');
  assert.equal(ctx.oscillators.length, 32, 'oscillator baadh nahi');
  ctx.currentTime += 10; // samay aage: purani voice prune
  assert.equal(sfx.play('coin'), true, 'samay beetne par awaaz wapas');
  assert.ok(ctx.gains[1].disconnected, 'prune par purana gain graph se hata');

  const ctx2 = fakeCtx();
  const sfx2 = sfxOn(ctx2);
  for (let i = 0; i < 16; i++) assert.equal(sfx2.play('coin'), true);
  assert.equal(sfx2.play('coin'), false, 'cap bhara hai');
  for (const osc of ctx2.oscillators) osc.onended?.(); // asal khatam
  assert.ok(ctx2.oscillators.every((o) => o.disconnected),
    'onended par osc disconnect (leak nahi)');
  assert.ok(ctx2.gains.slice(1).every((g) => g.disconnected),
    'onended par envelope gain disconnect');
  assert.equal(sfx2.play('coin'), true, 'onended ke baad jagah khaali');
});

// ------------------------------------------------ mute/unmute race
test('342 mute/unmute race: scheduled awaaz ruke, purani dhun upar na baje', () => {
  const ctx = fakeCtx();
  const sfx = sfxOn(ctx);
  assert.equal(sfx.play('win'), true);
  assert.equal(sfx.startMusic('pahad-dhun'), true);
  const beforeMute = [...ctx.oscillators];
  sfx.setMuted(true);
  assert.ok(beforeMute.every((o) => o.disconnected),
    'mute par scheduled sfx+music notes graph se hate');
  assert.equal(sfx.musicPlaying(), null);
  assert.equal(sfx.play('coin'), false, 'muted play chup');
  sfx.setMuted(false);
  assert.equal(sfx.startMusic('pahad-dhun'), true, 'unmute par dhun wapas');
  const fresh = ctx.oscillators.slice(beforeMute.length);
  assert.ok(fresh.length > 0 && fresh.every((o) => !o.disconnected),
    'nayi dhun ke note zinda, purane mare hue');
  // Toggle baarish: har haal mein throw nahi, aakhir sach
  for (let i = 0; i < 50; i++) sfx.setMuted(i % 2 === 0);
  assert.equal(sfx.isMuted(), false);
  assert.equal(sfx.play('tap'), true);
  sfx.stopMusic();
});

test('342 music tick: toota ctx par uncaught nahi, purana tick nayi dhun mein nahi', () => {
  const realSet = globalThis.setTimeout;
  const realClear = globalThis.clearTimeout;
  const timers = new Map();
  let seq = 0;
  globalThis.setTimeout = (cb, ms) => {
    const id = ++seq;
    // Asal timer fire hote hi khud hat-ta hai; fake bhi waisa hi.
    timers.set(id, { cb: () => { timers.delete(id); cb(); }, ms });
    return id;
  };
  globalThis.clearTimeout = (id) => timers.delete(id);
  try {
    const ctx = fakeCtx();
    const sfx = sfxOn(ctx);
    assert.equal(sfx.startMusic('gali-dhun'), true);
    assert.equal(timers.size, 1, 'ek hi music timer');
    const oldTick = [...timers.values()][0].cb;
    sfx.stopMusic();
    assert.equal(sfx.startMusic('gali-dhun'), true);
    const oscBefore = ctx.oscillators.length;
    oldTick(); // clearTimeout se bacha purana tick (race)
    assert.equal(ctx.oscillators.length, oscBefore,
      'purana tick nayi dhun ke upar loop na schedule kare');
    assert.equal(timers.size, 1, 'timer chain ek hi');
    const liveTick = [...timers.values()][0].cb;
    liveTick();
    assert.ok(ctx.oscillators.length > oscBefore, 'asal tick agla loop bajaye');
    // Beech mein ctx toot jaaye: tick throw uncaught na bane
    ctx.createOscillator = () => { throw new Error('ctx mara'); };
    const tick2 = [...timers.values()][0].cb;
    tick2(); // throw kare to test girega
    assert.equal(sfx.musicPlaying(), null, 'tooti dhun sach bole: band');
    assert.equal(timers.size, 0, 'mara timer chain saaf');
    // Band ctx par tick bhi safe
    const ctx2 = fakeCtx();
    const sfx2 = sfxOn(ctx2);
    assert.equal(sfx2.startMusic('mela-dhun'), true);
    ctx2.state = 'closed';
    [...timers.values()][0].cb();
    assert.equal(sfx2.musicPlaying(), null);
    assert.equal(timers.size, 0);
  } finally {
    globalThis.setTimeout = realSet;
    globalThis.clearTimeout = realClear;
  }
});

test('342 musicGain connect throw: agli koshish asal jude gain par baje', () => {
  const ctx = fakeCtx();
  const origGain = ctx.createGain;
  let failMusicConnect = true;
  ctx.createGain = () => {
    const g = origGain();
    const connect = g.connect;
    g.connect = (n) => {
      if (failMusicConnect && ctx.gains.length > 1) throw new Error('connect boom');
      connect(n);
    };
    return g;
  };
  const sfx = sfxOn(ctx);
  assert.equal(sfx.startMusic('gali-dhun'), false, 'connect toota to jhoothi safalta nahi');
  assert.equal(sfx.musicPlaying(), null);
  failMusicConnect = false;
  assert.equal(sfx.startMusic('gali-dhun'), true, 'dobara koshish safal');
  assert.equal(ctx.gains[2].connectedTo, ctx.gains[0],
    'naya musicGain master se juda (purana unconnected yaad nahi raha)');
  sfx.stopMusic();
  assert.ok(ctx.oscillators.every((o) => o.disconnected),
    'stop par saare music osc graph se hate');
});

// ---------------------------------------------------- volume kinare
test('342 volume NaN/Infinity: gain param tak kabhi non-finite na pahunche', () => {
  for (const volume of [NaN, Infinity, -Infinity, 'tez', {}, -3, 99]) {
    const ctx = fakeCtx();
    const sfx = sfxOn(ctx, { volume });
    assert.ok(Number.isFinite(sfx.volume) && sfx.volume >= 0 &&
      sfx.volume <= MAX_VOLUME, `volume=${String(volume)} -> ${sfx.volume}`);
    assert.equal(sfx.play('tap'), true);
    for (const g of ctx.gains) {
      for (const v of g.gain.sets) assert.ok(Number.isFinite(v), 'gain finite');
    }
  }
  const ctx = fakeCtx();
  const sfx = sfxOn(ctx);
  assert.equal(sfx.startMusic('gali-dhun', NaN), true);
  assert.equal(sfx.musicVolume(), 0.6, 'NaN music volume purana sach rakhe');
  assert.equal(sfx.setMusicVolume(Infinity), 0.6);
  assert.equal(sfx.setMusicVolume(-Infinity), 0.6);
  assert.equal(sfx.setMusicVolume('tez'), 0.6);
  assert.equal(sfx.setMusicVolume(2), 1, 'seema se upar clamp');
  assert.equal(sfx.setMusicVolume(-1), 0, 'seema se neeche clamp');
  for (const g of ctx.gains) {
    assert.ok(Number.isFinite(g.gain.value), 'music gain value finite');
  }
  sfx.stopMusic();
});

// --------------------------------------------- export: toota sfx file
function runtimeSources(sfx) {
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = read(`src/${name}.js`);
  }
  if (sfx !== undefined) jsModules.sfx = sfx;
  return { css: read('styles.css'), jsModules };
}
const game = () => JSON.parse(JSON.stringify(TEMPLATES[0].game));

function bootExported(html) {
  const script = html.match(/<script>\n([\s\S]*)\n<\/script>/)[1];
  const canvasCtx = new Proxy({}, {
    get: (o, k) => (k in o ? o[k] : () => {}), set: () => true,
  });
  const makeEl = (id) => ({
    id, hidden: false, textContent: '', innerHTML: '', width: 1024,
    height: 448, value: '', dataset: {}, listeners: {},
    getContext: () => canvasCtx,
    addEventListener(t, f) { (this.listeners[t] ??= []).push(f); },
    removeEventListener() {},
    setAttribute(k, v) { this[k] = v; },
    getAttribute(k) { return k === 'data-touch' ? this.dataset.touch ?? null : null; },
    querySelector() { return this._dismiss ??= makeEl('dismiss'); },
    querySelectorAll(sel) {
      if (sel !== '[data-touch]') return [];
      return this._touch ??= [...this.innerHTML.matchAll(/data-touch="(\w+)"/g)]
        .map((m) => { const b = makeEl('touch'); b.dataset.touch = m[1]; return b; });
    },
    dispatch(t, ev = {}) {
      for (const f of this.listeners[t] || []) f({ preventDefault() {}, pointerId: 1, ...ev });
    },
    click() { this.dispatch('click'); },
  });
  const els = {};
  for (const id of ['game', 'status', 'card', 'touch', 'restart', 'mute', 'music-volume']) {
    els[id] = makeEl(id);
  }
  els.card.hidden = true;
  const winListeners = {};
  const docListeners = {};
  const win = {
    devicePixelRatio: 1,
    addEventListener(t, f) { (winListeners[t] ??= []).push(f); },
    removeEventListener() {},
  };
  const doc = {
    defaultView: win,
    getElementById: (id) => els[id] ?? null,
    createElement: () => makeEl('created'),
    addEventListener(t, f) { (docListeners[t] ??= []).push(f); },
  };
  const net = [];
  const trap = (name) => function () { net.push(name); throw new Error(`external: ${name}`); };
  let raf = null;
  new Function('document', 'window', 'performance', 'requestAnimationFrame',
    'navigator', 'fetch', 'XMLHttpRequest', 'WebSocket', 'Image', 'Audio', script)(
    doc, win, performance, (cb) => { raf = cb; }, {},
    trap('fetch'), trap('XMLHttpRequest'), trap('WebSocket'), trap('Image'), trap('Audio'));
  let now = performance.now();
  return {
    els, net,
    frame() {
      now += 1000 / 60;
      const cb = raf; raf = null;
      assert.ok(cb, 'animation frame mangta rahe (loop zinda)');
      cb(now);
    },
    key(type, code) {
      for (const f of winListeners[type] || []) f({ code, preventDefault() {} });
    },
    docFire(type) { for (const f of docListeners[type] || []) f({}); },
  };
}
function playExported(html) {
  const b = bootExported(html);
  b.key('keydown', 'ArrowRight');
  for (let i = 0; i < 240; i++) b.frame();
  b.key('keyup', 'ArrowRight');
  b.docFire('pointerdown'); // dhun shuru karne ki koshish
  b.docFire('keydown');
  b.els.mute.click();
  b.els['music-volume'].dispatch('input');
  b.els.restart.click();
  for (let i = 0; i < 60; i++) b.frame();
  assert.ok(b.els.status.textContent.length > 0, 'HUD sach bole');
  assert.deepEqual(b.net, [], 'bahar se load 0');
  return b.els;
}

test('342 export: toota sfx degraded + notice teeno bhasha, file khele; saaf par notice nahi', () => {
  const out = buildExportHtml(game(),
    runtimeSources('export function createSfx() { throw new Error("boom"); }\n'));
  assert.equal(out.ok, true);
  assert.deepEqual(out.degraded, ['sfx']);
  assert.equal(out.externalRequests, 0);
  assert.match(formatExportDegradedNotice(out.warnings, 'hi'), /आवाज़ नहीं है/);
  assert.match(formatExportDegradedNotice(out.warnings, 'en'), /no sound/);
  assert.match(formatExportDegradedNotice(out.warnings, 'hinglish'), /awaaz nahi hai/);
  const els = playExported(out.html);
  assert.equal(els.mute.hidden, true, 'degraded file mein mute chhupa');

  const clean = buildExportHtml(game(), runtimeSources());
  assert.deepEqual(clean.degraded, [], 'asal sfx degraded nahi (static jaanch pass)');
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.equal(formatExportDegradedNotice(clean.warnings, lang), null,
      `${lang}: saaf export par jhootha notice nahi`);
  }
});

test('342 export asal sfx + toota AudioContext: frame loop na mare', () => {
  const clean = buildExportHtml(game(), runtimeSources());
  const saved = globalThis.AudioContext;
  try {
    for (const [label, makeClass] of [
      ['oscillator throw', () => class {
        constructor() { this.currentTime = 1; this.state = 'running'; this.destination = {}; }
        createOscillator() { throw new Error('osc mara'); }
        createGain() { return { gain: param(), connect() {}, disconnect() {} }; }
        resume() { return Promise.reject(new Error('mana')); }
      }],
      ['band context', () => {
        let made = 0;
        const cls = class {
          constructor() {
            made += 1;
            this.currentTime = 1; this.state = 'closed'; this.destination = {};
          }
          createOscillator() { throw new Error('band'); }
          createGain() { return { gain: param(), connect() {}, disconnect() {} }; }
          close() { return Promise.resolve(); }
        };
        cls.made = () => made;
        return cls;
      }],
      ['constructor throw', () => class {
        constructor() { throw new Error('ctx hi nahi'); }
      }],
    ]) {
      const Cls = makeClass();
      globalThis.AudioContext = Cls;
      const els = playExported(clean.html);
      assert.equal(els.mute.hidden, false, `${label}: mute dikhe, khel chale`);
      if (Cls.made) {
        assert.ok(Cls.made() <= 6,
          `${label}: context banane ki baadh nahi (${Cls.made()})`);
      }
    }
  } finally {
    if (saved === undefined) delete globalThis.AudioContext;
    else globalThis.AudioContext = saved;
  }
});

// ------------------------------------------ editor playtest crash
class El {
  constructor(id = '') {
    this.id = id; this.listeners = {}; this.children = []; this.style = {};
    this.dataset = {}; this.hidden = false; this.value = '';
    this.width = 1024; this.height = 448;
    this.clientLeft = 0; this.clientTop = 0;
    this.clientWidth = 1024; this.clientHeight = 448;
    this.classList = { add() {}, remove() {}, toggle: (n, f) => !!f, contains: () => false };
    this._text = ''; this._html = ''; this.attrs = {}; this._dismiss = null;
  }
  get textContent() { return this._text; }
  set textContent(v) { this._text = String(v); }
  get innerHTML() { return this._html; }
  set innerHTML(v) { this._html = String(v); this._dismiss = new El('dismiss'); }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  removeEventListener(t, f) {
    const a = this.listeners[t] ?? []; const i = a.indexOf(f);
    if (i >= 0) a.splice(i, 1);
  }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; }
  appendChild(c) { this.children.push(c); return c; }
  append(...c) { this.children.push(...c); }
  replaceChildren(...c) { this.children = [...c]; }
  querySelectorAll(sel) { return sel === 'button' ? [...this.children] : []; }
  querySelector() { return this._dismiss; }
  contains() { return false; }
  getContext() {
    return new Proxy({}, { get: (o, k) => (k === 'canvas' ? this : () => {}), set: () => true });
  }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1024, height: 448 }; }
  setPointerCapture() {} focus() {} select() {} scrollIntoView() {}
  click() { this.fire('click', {}); }
  fire(t, ev) { for (const f of [...(this.listeners[t] ?? [])]) f(ev); }
}
const HIDDEN_AT_BOOT = new Set([
  'card', 'draft-banner', 'tab-conflict-banner', 'backup-banner',
  'update-banner', 'win-share', 'tutorial', 'palette', 'share-card',
  'remix', 'install', 'share-link', 'share-qr', 'share-qr-zoom',
  'share-qr-overlay', 'landing-share-notice', 'export-notice',
]);
function bootEditor() {
  const els = new Map();
  const store = new Map([['kheluma-onboarding-seen-v1', 'skipped']]);
  const view = new El('view');
  Object.assign(view, {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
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
        if (HIDDEN_AT_BOOT.has(id)) el.hidden = true;
        els.set(id, el);
      }
      return els.get(id);
    },
    createElement() { return new El(); },
    querySelectorAll: (sel) => (sel === '[data-tool]' ? toolBtns : []),
    querySelector: () => null,
  });
  let rafCb = null;
  const armRaf = () => { globalThis.requestAnimationFrame = (cb) => { rafCb = cb; return 1; }; };
  armRaf();
  const app = boot(doc);
  let now = performance.now();
  const stepFrames = (n) => {
    for (let i = 0; i < n; i++) {
      now += 1000 / 60;
      const cb = rafCb; rafCb = null; armRaf();
      assert.ok(cb, 'editor frame loop zinda (rAF mangta rahe)');
      cb(now);
    }
  };
  return { app, els, view, stepFrames };
}

test('342 editor playtest: toota AudioContext khel/frame loop na roke', async () => {
  const savedCtx = globalThis.AudioContext;
  const savedRaf = globalThis.requestAnimationFrame;
  let oscAttempts = 0;
  globalThis.AudioContext = class {
    constructor() { this.currentTime = 1; this.state = 'suspended'; this.destination = {}; }
    createOscillator() { oscAttempts += 1; throw new Error('osc mara'); }
    createGain() { return { gain: param(), connect() {}, disconnect() {} }; }
    resume() { return Promise.reject(new Error('autoplay mana')); }
  };
  try {
    const { app, els, view, stepFrames } = bootEditor();
    await settle();
    els.get('mode').click(); // play: unlock + startMusic crash koshish
    assert.equal(app.session.mode, 'play', 'play mode chalu');
    view.fire('keydown', { code: 'ArrowRight', preventDefault() {} });
    stepFrames(120);
    view.fire('keyup', { code: 'ArrowRight', preventDefault() {} });
    view.fire('keydown', { code: 'Space', preventDefault() {} }); // jump awaaz
    stepFrames(60);
    view.fire('keyup', { code: 'Space', preventDefault() {} });
    assert.ok(oscAttempts > 0, 'awaaz ki koshish asal mein hui');
    els.get('mute').click(); // setMuted crash raasta
    assert.equal(els.get('mute').getAttribute('aria-pressed'), 'true',
      'mute button sach bole (desync nahi)');
    stepFrames(30);
    els.get('mute').click();
    assert.equal(els.get('mute').getAttribute('aria-pressed'), 'false');
    els.get('mode').click(); // exit play: stopMusic crash raasta
    assert.equal(app.session.mode, 'edit', 'edit par wapas');
    stepFrames(10);
  } finally {
    if (savedCtx === undefined) delete globalThis.AudioContext;
    else globalThis.AudioContext = savedCtx;
    if (savedRaf === undefined) delete globalThis.requestAnimationFrame;
    else globalThis.requestAnimationFrame = savedRaf;
  }
});
