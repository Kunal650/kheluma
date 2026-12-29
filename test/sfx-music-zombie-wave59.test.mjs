// Task 357 (Wave 59): music zombie dhun ke aur kinare.
// Wave 58 ne tick timer throw par zombie fix kiya tha. Is file
// mein beech-mein aaye mute/stop/theme-switch (reentrancy),
// setTimeout throw ki bachi branch, suspended/resume race,
// lamba loop, voice cap aur band AudioContext pin hain.
//
// Probe se saabit asal bug (fix src/sfx.js mein):
//   Tick/start ke beech (oscillator/timer callback se) mute,
//   stop ya theme-switch aaye to aadhi state overwrite hoti thi:
//   mute ke baad bhi musicPlaying()='gali-dhun', tick muted mein
//   loop schedule karta raha aur setMusicVolume gain khol deta
//   tha (muted mein awaaz); stop ke baad 18 voice + orphan timer
//   bache; switch par mili-juli 30 voice + 2 timer, stop ke baad
//   bhi orphan timer. Fix: music op queue — beech-mein aaya op
//   outer op ke baad order se chalta hai, aadhi state nahi
//   banti. Queued call ka return optimistic hai; asal state
//   musicPlaying()/isMuted() sach bolti hai.
// Asal awaaz/phone/screen-reader UNTESTED — fake AudioContext
// saboot hai. Pilot gate 0/10, users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSfx, MUSIC_LOOPS, loopDurationSec } from '../src/sfx.js';

// ------------------------------------------------------ fake audio
function param() {
  return {
    value: 0,
    setValueAtTime(v) { this.value = v; },
    exponentialRampToValueAtTime() {},
    linearRampToValueAtTime() {},
  };
}
function fakeCtx(over = {}) {
  const ctx = {
    currentTime: 1, state: 'running', destination: { kind: 'dest' },
    oscillators: [], gains: [],
    resume() { return Promise.resolve(); },
    close() { ctx.state = 'closed'; return Promise.resolve(); },
    createOscillator() {
      const osc = {
        type: null, frequency: param(), connectedTo: null,
        startedAt: null, stoppedAt: null, onended: null,
        disconnectCalls: 0, disconnected: false,
        connect(n) { osc.connectedTo = n; },
        disconnect() { osc.disconnectCalls += 1; osc.disconnected = true; },
        start(t) { osc.startedAt = t; },
        stop(t) { osc.stoppedAt = t; },
      };
      ctx.oscillators.push(osc);
      return osc;
    },
    createGain() {
      const node = {
        gain: param(), connectedTo: null,
        disconnectCalls: 0, disconnected: false,
        connect(n) { node.connectedTo = n; },
        disconnect() { node.disconnectCalls += 1; node.disconnected = true; },
      };
      ctx.gains.push(node);
      return node;
    },
    ...over,
  };
  return ctx;
}
const sfxOn = (ctx) => createSfx({ contextFactory: () => ctx, storage: null });
const live = (ctx) => ctx.oscillators.filter((o) => !o.disconnected);
function fakeTimers() {
  const realSet = globalThis.setTimeout;
  const realClear = globalThis.clearTimeout;
  const timers = new Map();
  let seq = 0;
  globalThis.setTimeout = (cb, ms) => {
    const id = ++seq;
    timers.set(id, { cb: () => { timers.delete(id); cb(); }, ms });
    return id;
  };
  globalThis.clearTimeout = (id) => timers.delete(id);
  return {
    timers,
    fireAll() { for (const t of [...timers.values()]) t.cb(); },
    restore() {
      globalThis.setTimeout = realSet;
      globalThis.clearTimeout = realClear;
    },
  };
}
const GALI_DUR = loopDurationSec(MUSIC_LOOPS['gali-dhun']);
const MELA_DUR = loopDurationSec(MUSIC_LOOPS['mela-dhun']);
const PAHAD_DUR = loopDurationSec(MUSIC_LOOPS['pahad-dhun']);
// Tick/start ke beech n-ve oscillator par fn chalao (reentrancy).
function beechOsc(ctx, n, fn) {
  const orig = ctx.createOscillator;
  let count = 0;
  ctx.createOscillator = () => {
    const osc = orig();
    if (++count === n) fn();
    return osc;
  };
  return () => { ctx.createOscillator = orig; };
}

// ------------------------------------------- mute/stop beech tick
test('357 mute/stop beech tick: voice/timer saaf, zombie playing nahi', () => {
  const ft = fakeTimers();
  try {
    for (const mode of ['mute', 'stop']) {
      const ctx = fakeCtx();
      const sfx = sfxOn(ctx);
      assert.equal(sfx.startMusic('gali-dhun'), true);
      ctx.currentTime += GALI_DUR + 1;
      const undo = beechOsc(ctx, 3, () => {
        if (mode === 'mute') sfx.setMuted(true); else sfx.stopMusic();
      });
      ft.fireAll(); // tick ke beech mute/stop
      undo();
      assert.equal(sfx.musicPlaying(), null, `${mode}: playing sach`);
      assert.equal(live(ctx).length, 0, `${mode}: aadhi voice nahi bachi`);
      assert.equal(ft.timers.size, 0, `${mode}: orphan timer nahi`);
      assert.equal(ctx.gains[1].gain.value, 0, `${mode}: gain band`);
      if (mode === 'mute') {
        assert.equal(sfx.isMuted(), true);
        sfx.setMuted(false);
        assert.equal(sfx.musicPlaying(), null, 'unmute dhun na jagaye');
      }
      assert.equal(sfx.startMusic('pahad-dhun'), true, `${mode} ke baad restart`);
      assert.equal(live(ctx).length, 12);
      sfx.stopMusic();
    }
  } finally { ft.restore(); }
});

test('357 theme switch beech tick: sirf nayi dhun, ek timer, stop par orphan nahi', () => {
  const ft = fakeTimers();
  try {
    const ctx = fakeCtx();
    const sfx = sfxOn(ctx);
    assert.equal(sfx.startMusic('gali-dhun'), true);
    ctx.currentTime += GALI_DUR + 1;
    const undo = beechOsc(ctx, 3, () => sfx.startMusic('pahad-dhun'));
    ft.fireAll();
    undo();
    assert.equal(sfx.musicPlaying(), 'pahad-dhun');
    assert.equal(live(ctx).length, 12, 'gali ke bache note nahi mile');
    assert.equal(ft.timers.size, 1, 'ek hi timer chain');
    sfx.stopMusic();
    assert.equal(live(ctx).length, 0);
    assert.equal(ft.timers.size, 0, 'stop ke baad orphan timer nahi');
    const made = ctx.oscillators.length;
    ft.fireAll();
    assert.equal(ctx.oscillators.length, made, 'orphan tick loop na jode');
  } finally { ft.restore(); }
});

// ------------------------------------------ mute/stop beech start
test('357 mute/stop beech startMusic: muted zombie nahi, volume gain na khole', () => {
  const ft = fakeTimers();
  try {
    for (const mode of ['mute', 'stop']) {
      const ctx = fakeCtx();
      const sfx = sfxOn(ctx);
      const undo = beechOsc(ctx, 3, () => {
        if (mode === 'mute') sfx.setMuted(true); else sfx.stopMusic();
      });
      sfx.startMusic('gali-dhun');
      undo();
      assert.equal(sfx.musicPlaying(), null, `${mode}: start ke baad bhi band sach`);
      assert.equal(live(ctx).length, 0, `${mode}: voice saaf`);
      assert.equal(ft.timers.size, 0, `${mode}: timer saaf`);
      const made = ctx.oscillators.length;
      ctx.currentTime += GALI_DUR + 1;
      ft.fireAll();
      assert.equal(ctx.oscillators.length, made, `${mode}: band dhun loop na jode`);
      if (mode === 'mute') {
        sfx.setMusicVolume(0.9);
        assert.equal(ctx.gains[1].gain.value, 0,
          'muted mein setMusicVolume gain na khole (awaaz nahi)');
      }
    }
  } finally { ft.restore(); }
});

test('357 switch beech start + invalid beech tick: queue order sach, invalid turant false', () => {
  const ft = fakeTimers();
  try {
    const ctx = fakeCtx();
    const sfx = sfxOn(ctx);
    const undo = beechOsc(ctx, 3, () => sfx.startMusic('pahad-dhun'));
    sfx.startMusic('gali-dhun');
    undo();
    assert.equal(sfx.musicPlaying(), 'pahad-dhun', 'baad wala switch jeete');
    assert.equal(live(ctx).length, 12, 'sirf pahad voice');
    assert.equal(ft.timers.size, 1);
    // Invalid theme beech tick: queue nahi, turant false, dhun chalti rahe
    ctx.currentTime += PAHAD_DUR + 1;
    let invalidRet = null;
    const undo2 = beechOsc(ctx, 2, () => {
      invalidRet = sfx.startMusic('aisi-dhun-nahi');
    });
    ft.fireAll();
    undo2();
    assert.equal(invalidRet, false, 'invalid theme turant false');
    assert.equal(sfx.musicPlaying(), 'pahad-dhun', 'invalid par dhun zinda');
    assert.equal(ft.timers.size, 1);
    sfx.stopMusic();
  } finally { ft.restore(); }
});

test('357 mute/stop beech setTimeout: orphan timer nahi bachta', () => {
  const ft = fakeTimers();
  try {
    // Start ke pehle timer ke beech stop
    const ctx = fakeCtx();
    const sfx = sfxOn(ctx);
    const fakeSet = globalThis.setTimeout;
    let armed = true;
    globalThis.setTimeout = (cb, ms) => {
      const id = fakeSet(cb, ms);
      if (armed) { armed = false; sfx.stopMusic(); }
      return id;
    };
    sfx.startMusic('gali-dhun');
    globalThis.setTimeout = fakeSet;
    assert.equal(sfx.musicPlaying(), null);
    assert.equal(live(ctx).length, 0);
    assert.equal(ft.timers.size, 0, 'start-timer beech stop: orphan nahi');
    // Tick ke timer ke beech mute
    const ctx2 = fakeCtx();
    const sfx2 = sfxOn(ctx2);
    assert.equal(sfx2.startMusic('gali-dhun'), true);
    ctx2.currentTime += GALI_DUR + 1;
    armed = true;
    globalThis.setTimeout = (cb, ms) => {
      const id = fakeSet(cb, ms);
      if (armed) { armed = false; sfx2.setMuted(true); }
      return id;
    };
    ft.fireAll();
    globalThis.setTimeout = fakeSet;
    assert.equal(sfx2.isMuted(), true);
    assert.equal(sfx2.musicPlaying(), null);
    assert.equal(live(ctx2).length, 0);
    assert.equal(ft.timers.size, 0, 'tick-timer beech mute: orphan nahi');
  } finally { ft.restore(); }
});

test('357 queue order: beech tick mute->unmute->switch isi order mein lage', () => {
  const ft = fakeTimers();
  try {
    const ctx = fakeCtx();
    const sfx = sfxOn(ctx);
    assert.equal(sfx.startMusic('gali-dhun'), true);
    ctx.currentTime += GALI_DUR + 1;
    const undo = beechOsc(ctx, 3, () => {
      sfx.setMuted(true);
      sfx.setMuted(false);
      sfx.startMusic('pahad-dhun');
    });
    ft.fireAll();
    undo();
    assert.equal(sfx.isMuted(), false, 'aakhiri mute-state jeete');
    assert.equal(sfx.musicPlaying(), 'pahad-dhun');
    assert.equal(live(ctx).length, 12);
    assert.equal(ft.timers.size, 1);
    sfx.stopMusic();
    // Start beech stop ke dropAll se: nayi dhun gain ke saath saaf baje
    assert.equal(sfx.startMusic('gali-dhun'), true);
    let once = false;
    const first = ctx.oscillators[ctx.oscillators.length - 20];
    const origDisc = first.disconnect.bind(first);
    first.disconnect = () => {
      origDisc();
      if (!once) { once = true; sfx.startMusic('pahad-dhun'); }
    };
    sfx.stopMusic();
    assert.equal(sfx.musicPlaying(), 'pahad-dhun', 'stop ke beech start jeete');
    assert.equal(live(ctx).length, 12);
    assert.equal(ctx.gains[1].gain.value, 0.3, 'nayi dhun ka gain band na ho');
    assert.equal(ft.timers.size, 1);
    sfx.stopMusic();
  } finally { ft.restore(); }
});

test('357 hostile queue seema: har note par switch maange to bhi ant-heen nahi', () => {
  const ft = fakeTimers();
  try {
    const ctx = fakeCtx();
    const sfx = sfxOn(ctx);
    const orig = ctx.createOscillator;
    ctx.createOscillator = () => {
      const osc = orig();
      sfx.startMusic('gali-dhun'); // har note par queue dabav
      return osc;
    };
    sfx.startMusic('gali-dhun'); // hang kare to test girega
    ctx.createOscillator = orig;
    assert.equal(sfx.musicPlaying(), 'gali-dhun');
    assert.equal(live(ctx).length, 20, 'seema ke baad sirf ek loop live');
    assert.equal(ft.timers.size, 1, 'ek timer chain');
    assert.ok(ctx.oscillators.length <= 20 * 34,
      'drain seema se node baadh band');
    sfx.stopMusic();
    assert.equal(live(ctx).length, 0);
  } finally { ft.restore(); }
});

// ------------------------------------- setTimeout throw har branch
test('357 setTimeout throw bachi branch: cap, pehla start, switch start — zombie nahi', () => {
  const ft = fakeTimers();
  try {
    // Cap-drop branch
    const ctx = fakeCtx();
    const sfx = sfxOn(ctx);
    assert.equal(sfx.startMusic('gali-dhun'), true);
    ft.fireAll(); ft.fireAll();
    assert.equal(live(ctx).length, 60, 'cap bhara');
    const fakeSet = globalThis.setTimeout;
    globalThis.setTimeout = () => { throw new Error('timer boom'); };
    ft.fireAll(); // cap tick: throw uncaught bane to test girega
    globalThis.setTimeout = fakeSet;
    assert.equal(sfx.musicPlaying(), null, 'cap timer fail par zombie nahi');
    assert.equal(live(ctx).length, 0);
    assert.equal(ft.timers.size, 0);
    // Pehle start ka timer throw
    globalThis.setTimeout = () => { throw new Error('timer boom'); };
    assert.equal(sfx.startMusic('gali-dhun'), false, 'start timer fail = false');
    globalThis.setTimeout = fakeSet;
    assert.equal(sfx.musicPlaying(), null);
    assert.equal(live(ctx).length, 0, 'schedule hue note bhi saaf');
    // Switch ke pehle timer throw: purani bhi band sach, restart chale
    assert.equal(sfx.startMusic('gali-dhun'), true);
    globalThis.setTimeout = () => { throw new Error('timer boom'); };
    assert.equal(sfx.startMusic('pahad-dhun'), false);
    globalThis.setTimeout = fakeSet;
    assert.equal(sfx.musicPlaying(), null, 'switch timer fail par aadhi dhun nahi');
    assert.equal(live(ctx).length, 0);
    assert.equal(ft.timers.size, 0);
    assert.equal(sfx.startMusic('pahad-dhun'), true, 'theek hone par restart');
    assert.equal(live(ctx).length, 12);
    sfx.stopMusic();
  } finally { ft.restore(); }
});

test('357 clearTimeout throw: stop/mute/switch par stale tick kuch na kare', () => {
  const ft = fakeTimers();
  try {
    const ctx = fakeCtx();
    const sfx = sfxOn(ctx);
    assert.equal(sfx.startMusic('gali-dhun'), true);
    const fakeClear = globalThis.clearTimeout;
    globalThis.clearTimeout = () => { throw new Error('clear boom'); };
    sfx.stopMusic(); // throw uncaught bane to test girega
    assert.equal(sfx.musicPlaying(), null);
    assert.equal(live(ctx).length, 0);
    globalThis.clearTimeout = fakeClear;
    const made = ctx.oscillators.length;
    ft.fireAll(); // stale timer jo clear nahi hua
    assert.equal(ctx.oscillators.length, made, 'stale tick loop na jode');
    assert.equal(sfx.musicPlaying(), null);
    // Switch par clear throw: purana stale + naya timer, purana be-asar
    assert.equal(sfx.startMusic('gali-dhun'), true);
    globalThis.clearTimeout = () => { throw new Error('clear boom'); };
    assert.equal(sfx.startMusic('pahad-dhun'), true);
    globalThis.clearTimeout = fakeClear;
    assert.equal(sfx.musicPlaying(), 'pahad-dhun');
    assert.equal(live(ctx).length, 12);
    ft.fireAll();
    assert.equal(sfx.musicPlaying(), 'pahad-dhun', 'stale gali tick pahad na maare');
    sfx.stopMusic();
    assert.equal(live(ctx).length, 0);
    assert.equal(ft.timers.size, 0);
  } finally { ft.restore(); }
});

// ------------------------------------------ suspended/resume race
test('357 suspended lamba defer + suspended switch + resume throw kinare', () => {
  const ft = fakeTimers();
  try {
    const ctx = fakeCtx({ state: 'suspended' });
    const sfx = sfxOn(ctx);
    assert.equal(sfx.startMusic('gali-dhun'), true);
    for (let i = 0; i < 100; i++) ft.fireAll();
    assert.equal(ctx.oscillators.length, 20, '100 defer tick par baadh nahi');
    assert.equal(ft.timers.size, 1, 'ek timer chain zinda');
    assert.equal(sfx.musicPlaying(), 'gali-dhun');
    // Suspended mein theme switch: nayi dhun saaf, phir defer
    assert.equal(sfx.startMusic('pahad-dhun'), true);
    assert.equal(live(ctx).length, 12, 'switch par purani voice saaf');
    assert.equal(ft.timers.size, 1);
    for (let i = 0; i < 10; i++) ft.fireAll();
    assert.equal(live(ctx).length, 12, 'suspended switch ke baad baadh nahi');
    // Resume + samay aage: sirf ek naya loop
    ctx.state = 'running';
    ctx.currentTime += PAHAD_DUR + 1;
    const made = ctx.oscillators.length;
    ft.fireAll();
    assert.equal(ctx.oscillators.length, made + 12, 'resume par ek loop');
    assert.ok(live(ctx).length <= 13);
    sfx.stopMusic();
    // Resume sync throw / catch-getter throw / non-promise: start safe
    for (const resume of [
      () => { throw new Error('resume sync boom'); },
      () => ({ get catch() { throw new Error('catch getter boom'); } }),
      () => undefined,
    ]) {
      const c = fakeCtx({ state: 'suspended', resume });
      const s = sfxOn(c);
      assert.equal(s.startMusic('gali-dhun'), true, 'resume kinara throw nahi');
      assert.equal(s.musicPlaying(), 'gali-dhun');
      s.stopMusic();
    }
  } finally { ft.restore(); }
});

// ------------------------------------------------ theme aur lamba loop
test('357 theme kinare: same-theme restart, invalid vol ignore, vol clamp', () => {
  const ft = fakeTimers();
  try {
    const ctx = fakeCtx();
    const sfx = sfxOn(ctx);
    assert.equal(sfx.startMusic('gali-dhun', 0.8), true);
    ft.fireAll(); // dusra loop, cap ki ore
    assert.equal(sfx.startMusic('gali-dhun'), true, 'same-theme restart');
    assert.equal(live(ctx).length, 20, 'restart par sirf ek loop');
    assert.equal(ft.timers.size, 1, 'restart par ek timer');
    assert.equal(ctx.gains[1].gain.value, 0.4, 'restart par volume bana rahe');
    // Invalid theme volume bhi na badle
    assert.equal(sfx.startMusic('aisi-dhun-nahi', 0.1), false);
    assert.equal(sfx.musicVolume(), 0.8, 'invalid theme vol ignore');
    assert.equal(sfx.musicPlaying(), 'gali-dhun');
    // Vol clamp/NaN: NaN purana rakhe, 5 -> 1, -2 -> 0 par dhun chale
    assert.equal(sfx.startMusic('mela-dhun', Number.NaN), true);
    assert.equal(sfx.musicVolume(), 0.8, 'NaN vol purana rakhe');
    assert.equal(sfx.startMusic('mela-dhun', 5), true);
    assert.equal(sfx.musicVolume(), 1, 'vol upar clamp');
    assert.equal(ctx.gains[1].gain.value, 0.5);
    assert.equal(sfx.startMusic('mela-dhun', -2), true);
    assert.equal(sfx.musicVolume(), 0, 'vol neeche clamp');
    assert.equal(sfx.musicPlaying(), 'mela-dhun', 'vol 0 par bhi dhun state sach');
    assert.equal(ft.timers.size, 1);
    sfx.stopMusic();
  } finally { ft.restore(); }
});

test('357 lamba loop mela 60 cycle: gapless, live seema, leak nahi', () => {
  const ft = fakeTimers();
  try {
    const ctx = fakeCtx();
    const sfx = sfxOn(ctx);
    assert.equal(sfx.startMusic('mela-dhun'), true);
    for (let i = 0; i < 60; i++) {
      ctx.currentTime += MELA_DUR;
      ft.fireAll();
      assert.ok(live(ctx).length <= 21, `cycle ${i}: live seema mein`);
      assert.equal(ft.timers.size, 1, `cycle ${i}: ek timer chain`);
    }
    assert.equal(ctx.oscillators.length, 20 * 61, 'har cycle thik 20 note');
    const starts = ctx.oscillators
      .filter((_, i) => i % 20 === 0).map((o) => o.startedAt);
    assert.ok(starts.slice(1).every(
      (v, i) => Math.abs(v - starts[i] - MELA_DUR) < 1e-9),
    'loop start gapless, drift nahi');
    sfx.stopMusic();
    assert.equal(live(ctx).length, 0);
    assert.ok(ctx.gains.slice(2).every((g) => g.disconnected),
      '60 cycle ke voice gain leak nahi');
  } finally { ft.restore(); }
});

// ------------------------------------------------------- voice cap aur
test('357 cap kinare: cap-drop ke baad bada jump ek loop, partial fail degraded sach', () => {
  const ft = fakeTimers();
  try {
    const ctx = fakeCtx();
    const sfx = sfxOn(ctx);
    assert.equal(sfx.startMusic('gali-dhun'), true);
    ft.fireAll(); ft.fireAll();
    assert.equal(live(ctx).length, 60, 'cap bhara');
    const made = ctx.oscillators.length;
    ft.fireAll();
    assert.equal(ctx.oscillators.length, made, 'cap par poora loop drop');
    // Cap-drop ke baad samay bada jump: prune + sirf ek loop, burst nahi
    ctx.currentTime += 10000;
    ft.fireAll();
    assert.equal(ctx.oscillators.length, made + 20, 'jump par ek loop');
    assert.equal(live(ctx).length, 20, 'purani cap voice prune');
    assert.equal(sfx.musicPlaying(), 'gali-dhun');
    // Partial fail tick: 19 note fail, 1 baje to dhun degraded chale sach
    ctx.currentTime += GALI_DUR + 1;
    const orig = ctx.createOscillator;
    let n = 0;
    ctx.createOscillator = () => {
      if (++n <= 19) throw new Error('osc boom');
      return orig();
    };
    ft.fireAll();
    ctx.createOscillator = orig;
    assert.equal(sfx.musicPlaying(), 'gali-dhun', 'partial loop par dhun zinda');
    assert.equal(live(ctx).length, 1, 'sirf bacha note live, zombie voice nahi');
    assert.equal(ft.timers.size, 1);
    // Saare note fail tick: saaf band, zombie playing nahi, restart chale
    ctx.currentTime += GALI_DUR + 1;
    ctx.createOscillator = () => { throw new Error('osc boom'); };
    ft.fireAll();
    ctx.createOscillator = orig;
    assert.equal(sfx.musicPlaying(), null, 'all-fail tick par band sach');
    assert.equal(live(ctx).length, 0);
    assert.equal(ft.timers.size, 0);
    assert.equal(sfx.startMusic('gali-dhun'), true, 'fail ke baad restart');
    sfx.stopMusic();
  } finally { ft.restore(); }
});

// ------------------------------------------------- AudioContext band
test('357 band context: play/unlock par dhun band sach, naya context; repeat seema', () => {
  const ft = fakeTimers();
  try {
    const c1 = fakeCtx();
    const c2 = fakeCtx();
    const c3 = fakeCtx();
    const madeCtxs = [c1, c2, c3];
    const sfx = createSfx({
      contextFactory: () => madeCtxs.shift() ?? fakeCtx(),
      storage: null,
    });
    assert.equal(sfx.startMusic('gali-dhun'), true);
    c1.state = 'closed';
    // Tick se pehle SFX play: band context pehchane, dhun zombie na rahe
    assert.equal(sfx.play('tap'), true, 'naye context par SFX baje');
    assert.equal(sfx.musicPlaying(), null, 'band context ki dhun band sach');
    assert.equal(live(c1).length, 0, 'purani voice saaf');
    assert.equal(ft.timers.size, 0, 'purana timer saaf');
    assert.equal(sfx.startMusic('gali-dhun'), true, 'naye context par dhun');
    assert.equal(live(c2).length, 21, '20 music + 1 tap SFX naye context par');
    // Unlock bhi band context par wahi sach rakhe
    c2.state = 'closed';
    assert.equal(sfx.unlock(), true, 'unlock naya context banaye');
    assert.equal(sfx.musicPlaying(), null, 'unlock par zombie dhun nahi');
    assert.equal(ft.timers.size, 0);
    sfx.stopMusic();

    // Baar-baar band hona: seema tak naya context, uske baad saaf false
    const ctxs = [];
    const s2 = createSfx({
      contextFactory: () => { const c = fakeCtx(); ctxs.push(c); return c; },
      storage: null,
    });
    for (let i = 0; i < 9; i++) {
      assert.equal(s2.startMusic('gali-dhun'), true, `band cycle ${i}: dhun`);
      ctxs[ctxs.length - 1].state = 'closed';
    }
    assert.equal(s2.startMusic('gali-dhun'), false, 'seema ke baad false sach');
    assert.equal(s2.musicPlaying(), null, 'seema ke baad zombie nahi');
    assert.equal(ft.timers.size, 0);
    assert.equal(s2.play('tap'), false, 'seema ke baad SFX bhi false sach');

    // Factory band context deta rahe: bounded koshish, phir false sach
    let calls = 0;
    const s3 = createSfx({
      contextFactory: () => { calls += 1; return fakeCtx({ state: 'closed' }); },
      storage: null,
    });
    assert.equal(s3.startMusic('gali-dhun'), false);
    assert.equal(s3.musicPlaying(), null);
    assert.ok(calls <= 3, 'band factory par ant-heen koshish nahi');
    assert.equal(ft.timers.size, 0);
  } finally { ft.restore(); }
});
