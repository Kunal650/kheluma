// Task 347 (Wave 57): sfx voice cap ke aur kinare.
// Wave 56 ne 32-note SFX voice cap + never-throw fix kiya tha.
// Is file mein cap ka asal vyavhaar pin hai: cap par sabse purani
// voice chori (steal) nahi hoti, nayi poori awaaz drop hoti hai
// (aadha sound kabhi nahi); music voice SFX cap se alag hai;
// mute par saari voice saaf; tez repeat mein oscillator leak
// nahi (fake AudioContext se gin kar); stopMusic/setMuted cap
// par throw nahi karte.
//
// Probe se saabit asal bug (fix src/sfx.js mein):
//   Suspended/interrupted context mein currentTime ruka rehta
//   hai, par music tick (setTimeout) chalta rehta tha — har
//   tick 20 oscillator aur jodta tha, koi seema nahi (probe:
//   10 frozen tick = 220 live voice). Resume par saare loop
//   ek hi pal par blast hote. Fix: scheduled loop-end yaad
//   rakho, suspended mein tick defer karo, aur music voice
//   par 60 ki baadh-seema (samay ruka ho par state running
//   bole tab bhi).
// Asal awaaz/phone/screen-reader UNTESTED — fake AudioContext
// saboot hai. Pilot gate 0/10, users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSfx } from '../src/sfx.js';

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
        stopCalls: 0, disconnectCalls: 0, disconnected: false,
        connect(n) { osc.connectedTo = n; },
        disconnect() { osc.disconnectCalls += 1; osc.disconnected = true; },
        start(t) { osc.startedAt = t; },
        stop(t) { osc.stopCalls += 1; osc.stoppedAt = t; },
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
const fillCap = (sfx) => {
  for (let i = 0; i < 32; i++) assert.equal(sfx.play('tap'), true);
};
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

// ------------------------------------------ cap: drop, steal nahi
test('347 cap boundary: nayi awaaz poori drop, purani voice chori nahi', () => {
  const ctx = fakeCtx();
  const sfx = sfxOn(ctx);
  for (let i = 0; i < 31; i++) assert.equal(sfx.play('tap'), true);
  // 31 + coin(2 note) = 33 > 32: poora coin drop, ek bhi node nahi bana
  assert.equal(sfx.play('coin'), false, '31 par coin poora drop');
  assert.equal(ctx.oscillators.length, 31, 'aadha sound schedule nahi hua');
  // 31 + tap(1) = 32: thik cap tak allowed
  assert.equal(sfx.play('tap'), true, '32vi voice allowed');
  assert.equal(live(ctx).length, 32);
  const oldest = ctx.oscillators[0];
  assert.equal(sfx.play('tap'), false, 'cap par tap drop');
  assert.equal(sfx.play('win'), false, 'cap par win drop');
  assert.equal(ctx.oscillators.length, 32, 'drop par node nahi bane');
  // Steal nahi: sabse purani voice ko stop/disconnect nahi hua
  assert.equal(oldest.stopCalls, 1, 'purani voice sirf apna scheduled stop');
  assert.equal(oldest.disconnected, false, 'purani voice graph mein zinda');
  assert.ok(live(ctx).every((o) => o.stopCalls === 1),
    'koi voice zabardasti band nahi hui');
});

test('347 cap jagah: onended ek slot, stale onended dohra slot nahi, prune exact end par', () => {
  const ctx = fakeCtx();
  const sfx = sfxOn(ctx);
  fillCap(sfx);
  const endAt = ctx.oscillators[0].stoppedAt; // tap stopAt = endAt
  // Ek voice khatam: sirf ek slot khaala
  ctx.oscillators[5].onended();
  assert.equal(ctx.oscillators[5].disconnected, true);
  assert.equal(sfx.play('coin'), false, '31+2 ab bhi cap se upar');
  assert.equal(sfx.play('tap'), true, 'khaali slot mein tap');
  assert.equal(sfx.play('tap'), false, 'cap phir bhara');
  // Wahi onended dobara (stale): throw nahi, doosra slot nahi khulta
  ctx.oscillators[5].onended();
  assert.equal(sfx.play('tap'), false, 'stale onended se slot dohra nahi khula');
  // End se thik pehle cap bhara, exact endAt par prune se jagah
  ctx.currentTime = endAt - 0.001;
  assert.equal(sfx.play('tap'), false, 'end se pehle cap bhara');
  ctx.currentTime = endAt;
  assert.equal(sfx.play('coin'), true, 'exact end par prune, awaaz wapas');
  assert.ok(ctx.oscillators.slice(0, 32).every((o) => o.disconnected),
    'prune/onended par purani saari voice graph se hati');
});

// --------------------------------------------- music cap se alag
test('347 music voice SFX cap se alag: dono taraf ek doosre ko na rokein', () => {
  // SFX cap bhara ho to bhi dhun baje; dhun SFX slot na khaaye
  const ctx = fakeCtx();
  const sfx = sfxOn(ctx);
  fillCap(sfx);
  assert.equal(sfx.startMusic('gali-dhun'), true, 'sfx cap par dhun shuru');
  assert.equal(live(ctx).length, 52, '32 sfx + 20 music voice ek saath');
  assert.equal(sfx.play('tap'), false, 'music chalne se sfx slot nahi khula');
  sfx.stopMusic();
  assert.equal(live(ctx).length, 32, 'stopMusic sirf music voice saaf kare');
  assert.equal(sfx.play('tap'), false, 'sfx cap ab bhi bhara (music alag tha)');
  ctx.currentTime += 10;
  assert.equal(sfx.play('tap'), true, 'samay beetne par sfx wapas');

  // Ulta: dhun baj rahi ho to bhi poora 32 sfx cap mile
  const ctx2 = fakeCtx();
  const sfx2 = sfxOn(ctx2);
  assert.equal(sfx2.startMusic('gali-dhun'), true);
  fillCap(sfx2);
  assert.equal(live(ctx2).length, 52, '20 music + 32 sfx');
  assert.equal(sfx2.play('tap'), false, '33vi sfx voice drop');
  sfx2.stopMusic();
});

test('347 startMusic baar-baar cap par: music voice jama nahi, sfx untouched', () => {
  const ctx = fakeCtx();
  const sfx = sfxOn(ctx);
  fillCap(sfx);
  for (let i = 0; i < 20; i++) {
    assert.equal(sfx.startMusic(i % 2 ? 'pahad-dhun' : 'gali-dhun'), true);
  }
  // Aakhiri dhun pahad (8 note + 4 bass = 12); purani dhun ki voice saaf
  assert.equal(live(ctx).length, 32 + 12, 'restart par music voice jama nahi');
  assert.equal(sfx.play('tap'), false, 'sfx cap restart se nahi khula');
  sfx.stopMusic();
  assert.equal(live(ctx).length, 32, 'stop par sirf sfx bache');
});

// ------------------------------------------------- mute par saaf
test('347 mute cap par: sfx+music saari voice saaf, idempotent, unmute turant awaaz', () => {
  const ctx = fakeCtx();
  const sfx = sfxOn(ctx);
  fillCap(sfx);
  assert.equal(sfx.startMusic('gali-dhun'), true);
  assert.equal(live(ctx).length, 52);
  assert.equal(sfx.setMuted(true), true);
  assert.equal(live(ctx).length, 0, 'mute par ek bhi voice zinda nahi');
  assert.equal(sfx.musicPlaying(), null);
  const stops = ctx.oscillators.reduce((a, o) => a + o.stopCalls, 0);
  assert.equal(sfx.setMuted(true), true, 'dobara mute safe');
  assert.equal(ctx.oscillators.reduce((a, o) => a + o.stopCalls, 0), stops,
    'dobara mute par dohra stop nahi');
  const made = ctx.oscillators.length;
  assert.equal(sfx.play('tap'), false, 'muted play chup');
  assert.equal(ctx.oscillators.length, made, 'muted play node na banaye');
  // Samay wahi ruka hai, phir bhi unmute par turant awaaz (slot saaf the)
  assert.equal(sfx.setMuted(false), false);
  assert.equal(sfx.play('tap'), true, 'unmute par cap khaali mila');
  assert.equal(sfx.setMuted(false), false, 'dobara unmute safe');
  assert.equal(live(ctx).length, 1, 'dobara unmute zinda voice na maare');
});

// ------------------------------- stop/mute cap par throw na karein
test('347 stopMusic/setMuted cap par throw na karein, toote stop/disconnect par bhi', () => {
  const ctx = fakeCtx();
  const sfx = sfxOn(ctx);
  fillCap(sfx);
  assert.equal(sfx.startMusic('gali-dhun'), true);
  // Har voice ka stop/disconnect aur har gain ka disconnect toota ho
  for (const o of ctx.oscillators) {
    o.stop = () => { throw new Error('stop boom'); };
    o.disconnect = () => { throw new Error('disconnect boom'); };
  }
  for (const g of ctx.gains) {
    g.disconnect = () => { throw new Error('gain boom'); };
  }
  sfx.stopMusic(); // throw kare to test girega
  assert.equal(sfx.musicPlaying(), null, 'toote node par bhi dhun band sach');
  assert.equal(sfx.setMusicVolume(0.5), 0.5, 'volume handler na gire');
  assert.equal(sfx.setMuted(true), true, 'cap par mute throw na kare');
  assert.equal(sfx.isMuted(), true);
  sfx.stopMusic();
  assert.equal(sfx.setMuted(false), false);
  // Slot andar se saaf hue the, isliye nayi awaaz baje
  assert.equal(sfx.play('tap'), true, 'toote cleanup ke baad bhi slot khaali');
});

// ------------------------------------------------- tez repeat leak
test('347 tez repeat gin kar: 1000 coin = 32 oscillator, cycle par leak nahi', () => {
  const ctx = fakeCtx();
  const sfx = sfxOn(ctx);
  for (let cycle = 0; cycle < 5; cycle++) {
    let ok = 0;
    for (let i = 0; i < 1000; i++) if (sfx.play('coin')) ok += 1;
    assert.equal(ok, 16, `cycle ${cycle}: 16 coin = 32 note cap`);
    assert.equal(live(ctx).length, 32, `cycle ${cycle}: live voice seema mein`);
    for (const o of live(ctx)) o.onended();
    assert.equal(live(ctx).length, 0, `cycle ${cycle}: khatam par sab disconnect`);
  }
  assert.equal(ctx.oscillators.length, 160, '5 cycle mein kul 160 oscillator');
  // Har voice ka envelope gain bhi graph se hata (master gain index 0)
  assert.ok(ctx.gains.slice(1).every((g) => g.disconnected),
    'voice gain leak nahi');
  assert.equal(ctx.gains[0].disconnected, false, 'master gain zinda');
});

// ------------------------------------- asal bug: frozen music tick
test('347 suspended dhun: ruka currentTime par tick voice baadh na kare, resume par gapless', () => {
  const ft = fakeTimers();
  try {
    const ctx = fakeCtx({ state: 'suspended' });
    const sfx = sfxOn(ctx);
    assert.equal(sfx.startMusic('gali-dhun'), true);
    assert.equal(ctx.oscillators.length, 20, 'pehla loop 12 note + 8 bass');
    // currentTime ruka hai (suspended), tick 10 baar fire ho
    for (let i = 0; i < 10; i++) ft.fireAll();
    assert.equal(ctx.oscillators.length, 20,
      'suspended tick naya loop na jode (pehle 220 ho jaate the)');
    assert.equal(live(ctx).length, 20);
    assert.equal(sfx.musicPlaying(), 'gali-dhun', 'dhun band nahi, ruki hai');
    assert.equal(ft.timers.size, 1, 'ek hi timer chain');
    // Resume: samay pehle loop ke ant ke paas pahunche, tick agla
    // loop thik ant se schedule kare (overlap blast nahi)
    const firstEnd = Math.max(...ctx.oscillators.map((o) => o.stoppedAt));
    ctx.state = 'running';
    ctx.currentTime = firstEnd - 0.05;
    ft.fireAll();
    assert.equal(ctx.oscillators.length, 40, 'resume par agla loop schedule');
    const fresh = ctx.oscillators.slice(20);
    assert.ok(Math.min(...fresh.map((o) => o.startedAt)) >= firstEnd - 0.001,
      'naya loop purane ke ant se pehle na ghuse');
    assert.ok(live(ctx).length <= 22, 'prune ke baad live voice seema mein');
    sfx.stopMusic();
    assert.equal(ft.timers.size, 0, 'stop par timer saaf');
  } finally {
    ft.restore();
  }
});

test('347 ruka samay par running state bole tab bhi music voice 60 seema mein', () => {
  const ft = fakeTimers();
  try {
    const ctx = fakeCtx(); // state running, par currentTime kabhi na badhe
    const sfx = sfxOn(ctx);
    assert.equal(sfx.startMusic('gali-dhun'), true);
    for (let i = 0; i < 20; i++) ft.fireAll();
    assert.equal(ctx.oscillators.length, 60,
      'music voice baadh 60 par ruki (pehle bina seema badhti thi)');
    assert.equal(live(ctx).length, 60);
    assert.equal(sfx.musicPlaying(), 'gali-dhun', 'cap par dhun band nahi hoti');
    assert.equal(ft.timers.size, 1, 'timer chain zinda');
    // Samay aage badhe to prune + naya loop, dhun wapas aam haal mein
    ctx.currentTime += 1000;
    ft.fireAll();
    assert.equal(live(ctx).length, 20, 'samay beetne par purani voice prune');
    assert.equal(sfx.musicPlaying(), 'gali-dhun');
    sfx.stopMusic();
  } finally {
    ft.restore();
  }
});

// -------------------------------------------- cap per-instance hai
test('347 voice cap per-instance: do sfx ek context par alag-alag 32', () => {
  const ctx = fakeCtx();
  const a = sfxOn(ctx);
  const b = sfxOn(ctx);
  fillCap(a);
  fillCap(b);
  assert.equal(live(ctx).length, 64, 'har instance ka apna 32 cap');
  assert.equal(a.play('tap'), false);
  assert.equal(b.play('tap'), false);
  a.setMuted(true);
  assert.equal(live(ctx).length, 32, 'ek ka mute doosre ki voice na maare');
  assert.equal(b.play('tap'), false, 'doosra ab bhi cap bhara');
  a.setMuted(false);
  assert.equal(a.play('tap'), true, 'pehle ke slot saaf the');
  b.setMuted(true);
});
