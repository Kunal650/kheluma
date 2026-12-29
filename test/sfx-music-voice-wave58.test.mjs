// Task 352 (Wave 58): music voice cap ke aur kinare.
// Wave 57 ne music voice 60-seema + suspended tick defer fix
// kiya tha. Is file mein usi ke aas-paas ke kinare pin hain:
// suspended/resume boundary, mute race (stale tick), stopMusic,
// theme badalna, lamba loop (pahad 50 cycle), cap par exact
// drop/fit.
//
// Probe se saabit asal bug (fix src/sfx.js mein):
//   Tick ke aakhir wala setTimeout try ke BAHAR tha. Wo throw
//   kare to error uncaught banta tha aur musicPlaying() zombie
//   reh jaata tha — timer chain mari hui, par dhun "chalti"
//   dikhti thi (probe: THREW, playing='gali-dhun', timers=0).
//   Defer/cap branch mein wahi throw stopMusic() karta tha.
//   Fix: aakhiri timer bhi try ke andar; throw par stopMusic,
//   playing null, voice saaf — teeno branch ek jaisi.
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
    waits: () => [...timers.values()].map((t) => t.ms),
    staleCb: () => [...timers.values()][0]?.cb,
    restore() {
      globalThis.setTimeout = realSet;
      globalThis.clearTimeout = realClear;
    },
  };
}
const GALI_DUR = loopDurationSec(MUSIC_LOOPS['gali-dhun']);
const PAHAD_DUR = loopDurationSec(MUSIC_LOOPS['pahad-dhun']);

// --------------------------------- suspended/resume boundary exact
test('352 suspended boundary: loop-ant se 0.1s pehle tak defer, exact par ek loop, phir defer', () => {
  const ft = fakeTimers();
  try {
    const ctx = fakeCtx({ state: 'suspended' });
    const sfx = sfxOn(ctx);
    assert.equal(sfx.startMusic('gali-dhun'), true);
    const nextAt = 1.05 + GALI_DUR;
    // Ant se zyada pehle: defer, wait 0.25s..dur seema mein
    ctx.currentTime = nextAt - 0.5;
    ft.fireAll();
    assert.equal(ctx.oscillators.length, 20, 'defer par naya loop nahi');
    assert.ok(ft.waits()[0] >= 250 && ft.waits()[0] <= GALI_DUR * 1000,
      'defer wait seema mein (busy-loop nahi)');
    // Exact boundary t+0.1 == nextAt: ek gapless loop schedule
    ctx.currentTime = nextAt - 0.1;
    ft.fireAll();
    assert.equal(ctx.oscillators.length, 40, 'boundary par agla loop');
    const fresh = ctx.oscillators.slice(20);
    assert.ok(Math.min(...fresh.map((o) => o.startedAt)) >= nextAt - 0.001,
      'naya loop purane ant se pehle na ghuse');
    // Ab bhi suspended, samay wahi: dobara defer, baadh nahi
    ft.fireAll(); ft.fireAll();
    assert.equal(ctx.oscillators.length, 40, 'boundary ke baad phir defer');
    assert.equal(sfx.musicPlaying(), 'gali-dhun');
    assert.equal(ft.timers.size, 1, 'ek hi timer chain');
    sfx.stopMusic();
  } finally { ft.restore(); }
});

test('352 interrupted: ruka samay defer, samay badhe to schedule; resume reject throw nahi', () => {
  const ft = fakeTimers();
  try {
    const ctx = fakeCtx({
      state: 'interrupted',
      resume: () => Promise.reject(new Error('resume mana')),
    });
    const sfx = sfxOn(ctx);
    // resume() reject kare tab bhi startMusic throw na kare
    assert.equal(sfx.startMusic('gali-dhun'), true);
    ft.fireAll(); ft.fireAll();
    assert.equal(ctx.oscillators.length, 20, 'interrupted + ruka samay = defer');
    // Samay aage badha (interrupted mein bhi awaaz chal rahi ho):
    // tick agla loop schedule kare, dhun atke nahi
    ctx.currentTime += GALI_DUR;
    ft.fireAll();
    assert.equal(ctx.oscillators.length, 40, 'samay badhne par agla loop');
    assert.ok(live(ctx).length <= 21, 'prune ke baad live seema mein');
    sfx.stopMusic();
  } finally { ft.restore(); }
});

test('352 resume par bada time-jump: catch-up burst nahi, sirf ek loop', () => {
  const ft = fakeTimers();
  try {
    const ctx = fakeCtx({ state: 'suspended' });
    const sfx = sfxOn(ctx);
    assert.equal(sfx.startMusic('gali-dhun'), true);
    for (let i = 0; i < 5; i++) ft.fireAll();
    assert.equal(ctx.oscillators.length, 20, 'suspended mein baadh nahi');
    // Resume + tab bahut der band raha: samay 10000s aage
    ctx.state = 'running';
    ctx.currentTime += 10000;
    ft.fireAll();
    assert.equal(ctx.oscillators.length, 40,
      'miss hue loop ka burst nahi, sirf ek naya loop');
    assert.equal(live(ctx).length, 20, 'purani voice prune');
    assert.equal(sfx.musicPlaying(), 'gali-dhun');
    // Agla tick aam gapless chaal par wapas
    ctx.currentTime += GALI_DUR;
    ft.fireAll();
    assert.equal(ctx.oscillators.length, 60);
    assert.ok(live(ctx).length <= 21);
    sfx.stopMusic();
  } finally { ft.restore(); }
});

// ------------------------------------------------------- mute race
test('352 mute race: stale tick mute ke baad kuch na kare, unmute dhun na jagaye', async () => {
  const ft = fakeTimers();
  try {
    let resolveResume;
    const ctx = fakeCtx({
      state: 'suspended',
      resume: () => new Promise((r) => { resolveResume = r; }),
    });
    const sfx = sfxOn(ctx);
    assert.equal(sfx.startMusic('gali-dhun'), true);
    const stale = ft.staleCb();
    // Resume pura hone se PEHLE mute: dhun band, timer saaf
    assert.equal(sfx.setMuted(true), true);
    assert.equal(sfx.musicPlaying(), null);
    assert.equal(live(ctx).length, 0);
    assert.equal(ft.timers.size, 0, 'mute par timer saaf');
    ctx.state = 'running';
    resolveResume();
    await Promise.resolve();
    stale(); // purana tick galti se fire ho jaye to bhi kuch nahi
    assert.equal(ctx.oscillators.length, 20, 'stale tick ne loop nahi joda');
    assert.equal(sfx.musicPlaying(), null, 'resume ne dhun nahi jagayi');
    // Unmute purani dhun khud nahi chalata; nayi start saaf chalti hai
    assert.equal(sfx.setMuted(false), false);
    assert.equal(sfx.musicPlaying(), null, 'unmute par dhun khud nahi baji');
    assert.equal(sfx.startMusic('pahad-dhun'), true);
    assert.equal(live(ctx).length, 12, 'nayi dhun saaf shuru');
    stale();
    assert.equal(sfx.musicPlaying(), 'pahad-dhun', 'stale tick nayi dhun na maare');
    assert.equal(live(ctx).length, 12);
    sfx.stopMusic();
  } finally { ft.restore(); }
});

// -------------------------------------------------------- stopMusic
test('352 stopMusic: idempotent, stale tick/onended nayi dhun ko na chhuein, gain band/wapas', () => {
  const ft = fakeTimers();
  try {
    const ctx = fakeCtx();
    const sfx = sfxOn(ctx);
    assert.equal(sfx.startMusic('gali-dhun', 0.8), true);
    const musicGain = ctx.gains[1]; // gains[0] master
    assert.equal(musicGain.gain.value, 0.4, 'music gain volume se');
    const stale = ft.staleCb();
    const oldVoices = [...ctx.oscillators];
    sfx.stopMusic();
    sfx.stopMusic(); // dobara stop safe
    assert.equal(sfx.musicPlaying(), null);
    assert.equal(live(ctx).length, 0);
    assert.equal(ft.timers.size, 0);
    assert.equal(musicGain.gain.value, 0, 'stop par music gain band');
    // Volume stop ke baad badlo: gain ab bhi band, level yaad rahe
    assert.equal(sfx.setMusicVolume(0.4), 0.4);
    assert.equal(musicGain.gain.value, 0, 'band dhun ka gain na khule');
    assert.equal(sfx.startMusic('pahad-dhun'), true);
    assert.equal(musicGain.gain.value, 0.2, 'nayi dhun par yaad volume laga');
    assert.equal(live(ctx).length, 12);
    stale(); // purani dhun ka tick
    for (const o of oldVoices) o.onended?.(); // purani voice ke stale onended
    assert.equal(sfx.musicPlaying(), 'pahad-dhun');
    assert.equal(live(ctx).length, 12, 'stale signal nayi voice na maarein');
    sfx.stopMusic();
  } finally { ft.restore(); }
});

// ----------------------------------------------------- theme badalna
test('352 theme badalna: tez switch ek timer, invalid par purani chalti, cap par switch saaf', () => {
  const ft = fakeTimers();
  try {
    const ctx = fakeCtx();
    const sfx = sfxOn(ctx);
    assert.equal(sfx.startMusic('gali-dhun'), true);
    // Invalid theme: purani dhun band nahi hoti
    assert.equal(sfx.startMusic('aisi-dhun-nahi'), false);
    assert.equal(sfx.musicPlaying(), 'gali-dhun', 'invalid par purani zinda');
    assert.equal(live(ctx).length, 20);
    // Cap tak bharo (ruka samay, running state): 60 voice
    ft.fireAll(); ft.fireAll();
    assert.equal(live(ctx).length, 60, 'cap bhara');
    // Cap par theme switch: purani 60 saaf, nayi 12, ek timer
    assert.equal(sfx.startMusic('pahad-dhun'), true);
    assert.equal(live(ctx).length, 12, 'switch par cap voice jama nahi');
    assert.equal(ft.timers.size, 1, 'switch par ek hi timer chain');
    // 20 tez switch: aakhiri dhun hi baje, voice jama nahi
    const ids = ['gali-dhun', 'mela-dhun', 'pahad-dhun'];
    for (let i = 0; i < 20; i++) {
      assert.equal(sfx.startMusic(ids[i % 3]), true);
    }
    assert.equal(sfx.musicPlaying(), 'mela-dhun');
    assert.equal(live(ctx).length, 20, 'tez switch par sirf aakhiri loop');
    assert.equal(ft.timers.size, 1);
    sfx.stopMusic();
    assert.equal(live(ctx).length, 0);
  } finally { ft.restore(); }
});

test('352 theme fail sach: nayi dhun schedule fail ho to chup, zombie nahi; muted vol ignore', () => {
  const ft = fakeTimers();
  try {
    const ctx = fakeCtx();
    const sfx = sfxOn(ctx);
    assert.equal(sfx.startMusic('gali-dhun'), true);
    const orig = ctx.createOscillator;
    ctx.createOscillator = () => { throw new Error('osc boom'); };
    // Nayi dhun ka ek bhi note na bane: false, purani bhi band
    // (aadhi-adhoori zombie dhun nahi), timer saaf
    assert.equal(sfx.startMusic('pahad-dhun'), false);
    assert.equal(sfx.musicPlaying(), null, 'fail par zombie playing nahi');
    assert.equal(live(ctx).length, 0);
    assert.equal(ft.timers.size, 0);
    ctx.createOscillator = orig;
    assert.equal(sfx.startMusic('gali-dhun'), true, 'theek hone par dhun wapas');
    // Muted startMusic volume bhi nahi badalta (setMusicVolume alag hai)
    sfx.setMuted(true);
    const volBefore = sfx.musicVolume();
    assert.equal(sfx.startMusic('pahad-dhun', 0.1), false);
    assert.equal(sfx.musicVolume(), volBefore, 'muted start par vol ignore');
    assert.equal(sfx.setMusicVolume(0.1), 0.1, 'setMusicVolume muted mein bhi yaad');
    sfx.setMuted(false);
    assert.equal(sfx.startMusic('pahad-dhun'), true);
    assert.equal(ctx.gains[1].gain.value, 0.05, 'yaad volume nayi dhun par');
    sfx.stopMusic();
  } finally { ft.restore(); }
});

// -------------------------------------------------------- lamba loop
test('352 lamba loop pahad 50 cycle: gapless start, live seema, leak nahi', () => {
  const ft = fakeTimers();
  try {
    const ctx = fakeCtx();
    const sfx = sfxOn(ctx);
    assert.equal(sfx.startMusic('pahad-dhun'), true);
    for (let i = 0; i < 50; i++) {
      ctx.currentTime += PAHAD_DUR;
      ft.fireAll();
      assert.ok(live(ctx).length <= 13,
        `cycle ${i}: live voice seema mein (12 + ant wala 1)`);
      assert.equal(ft.timers.size, 1, `cycle ${i}: ek timer chain`);
    }
    assert.equal(ctx.oscillators.length, 12 * 51, 'har cycle thik 12 note');
    // Har loop ka pehla note pichle se thik dur baad (gapless)
    const starts = ctx.oscillators
      .filter((_, i) => i % 12 === 0).map((o) => o.startedAt);
    assert.ok(starts.slice(1).every(
      (v, i) => Math.abs(v - starts[i] - PAHAD_DUR) < 1e-9),
    'loop start gapless, drift nahi');
    assert.equal(sfx.musicPlaying(), 'pahad-dhun');
    sfx.stopMusic();
    assert.equal(live(ctx).length, 0, 'stop par sab saaf');
    // Voice gain leak nahi (master + musicGain bache)
    assert.ok(ctx.gains.slice(2).every((g) => g.disconnected),
      '50 cycle ke voice gain graph se hate');
    assert.equal(ctx.gains[0].disconnected, false, 'master zinda');
    assert.equal(ctx.gains[1].disconnected, false, 'musicGain zinda');
  } finally { ft.restore(); }
});

// ------------------------------------------------------- cap par drop
test('352 cap exact: 41 par poora loop drop, 40 par exact 60 fit, pahad 12x5=60', () => {
  const ft = fakeTimers();
  try {
    const ctx = fakeCtx(); // running, samay ruka
    const sfx = sfxOn(ctx);
    assert.equal(sfx.startMusic('gali-dhun'), true);
    ft.fireAll(); ft.fireAll();
    assert.equal(live(ctx).length, 60, 'cap bhara');
    // Music cap par bhi SFX baje (alag cap, Wave 57 pin dobara kinare par)
    assert.equal(sfx.play('tap'), true, 'music cap SFX na roke');
    // 19 voice khatam -> 41 live: 41+20=61 > 60, poora loop drop
    ctx.oscillators.slice(0, 19).forEach((o) => o.onended());
    const made = ctx.oscillators.length;
    ft.fireAll();
    assert.equal(ctx.oscillators.length, made, '41 par aadha loop bhi nahi');
    assert.equal(sfx.musicPlaying(), 'gali-dhun', 'cap drop par dhun band nahi');
    assert.equal(ft.timers.size, 1, 'cap drop par timer zinda');
    assert.ok(Math.abs(ft.waits()[0] - GALI_DUR * 1000) < 1,
      'cap drop par agla tick ek loop baad');
    // Ek aur khatam -> 40 live: 40+20=60 exact fit allowed
    ctx.oscillators[19].onended();
    ft.fireAll();
    assert.equal(ctx.oscillators.length, made + 20, '40 par exact fit');
    assert.equal(live(ctx).length, 61, '60 music + 1 sfx tap');
    sfx.stopMusic();

    // Pahad 12-note loop: 5 loop = exact 60, chhatha drop
    const ctx2 = fakeCtx();
    const sfx2 = sfxOn(ctx2);
    assert.equal(sfx2.startMusic('pahad-dhun'), true);
    for (let i = 0; i < 10; i++) ft.fireAll();
    assert.equal(ctx2.oscillators.length, 60, 'pahad cap exact 60 par ruka');
    assert.equal(sfx2.musicPlaying(), 'pahad-dhun');
    sfx2.stopMusic();
  } finally { ft.restore(); }
});

// ------------------------------------------- asal bug: timer throw
test('352 tick timer throw: uncaught nahi, zombie playing nahi, teeno branch ek jaisi', () => {
  const ft = fakeTimers();
  try {
    // Aam tick: loop schedule ke baad timer throw (pehle bug tha)
    const ctx = fakeCtx();
    const sfx = sfxOn(ctx);
    assert.equal(sfx.startMusic('gali-dhun'), true);
    ctx.currentTime += GALI_DUR + 1;
    const fakeSet = globalThis.setTimeout;
    let armed = true;
    globalThis.setTimeout = (cb, ms) => {
      if (armed) { armed = false; throw new Error('timer boom'); }
      return fakeSet(cb, ms);
    };
    ft.fireAll(); // throw kare to test girega
    globalThis.setTimeout = fakeSet;
    assert.equal(sfx.musicPlaying(), null, 'timer fail par zombie playing nahi');
    assert.equal(live(ctx).length, 0, 'timer fail par voice saaf');
    assert.equal(ft.timers.size, 0, 'mari chain ka timer nahi bacha');
    // Theek hone par dhun dobara shuru ho sakti hai
    assert.equal(sfx.startMusic('gali-dhun'), true, 'fail ke baad restart');
    assert.equal(live(ctx).length, 20);
    sfx.stopMusic();

    // Suspended defer branch mein wahi throw: wahi natija
    const ctx2 = fakeCtx({ state: 'suspended' });
    const sfx2 = sfxOn(ctx2);
    assert.equal(sfx2.startMusic('gali-dhun'), true);
    globalThis.setTimeout = () => { throw new Error('timer boom'); };
    ft.fireAll();
    globalThis.setTimeout = fakeSet;
    assert.equal(sfx2.musicPlaying(), null, 'defer timer fail par bhi saaf band');
    assert.equal(live(ctx2).length, 0);
  } finally { ft.restore(); }
});

// ------------------------------------------------- closed context kinara
test('352 closed context: tick dhun saaf band kare, naya context par dhun wapas', () => {
  const ft = fakeTimers();
  try {
    const ctx1 = fakeCtx();
    const ctx2 = fakeCtx();
    let made = 0;
    const sfx = createSfx({
      contextFactory: () => (++made === 1 ? ctx1 : ctx2),
      storage: null,
    });
    assert.equal(sfx.startMusic('gali-dhun'), true);
    ctx1.state = 'closed';
    ft.fireAll(); // tick closed dekhe: throw nahi, saaf band
    assert.equal(sfx.musicPlaying(), null, 'closed par dhun band sach');
    assert.equal(live(ctx1).length, 0, 'closed par voice saaf');
    assert.equal(ft.timers.size, 0);
    // Nayi dhun: naya context bane, wahi theme baj sake
    assert.equal(sfx.startMusic('gali-dhun'), true, 'naye context par dhun');
    assert.equal(live(ctx2).length, 20, 'naye context par loop');
    assert.equal(sfx.musicPlaying(), 'gali-dhun');
    sfx.stopMusic();
  } finally { ft.restore(); }
});
