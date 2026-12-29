export const MUTE_STORAGE_KEY = 'kheluma.sfx.muted';
export const MAX_VOLUME = 0.25;
export const DEFAULT_VOLUME = 0.18;
export const SOUND_RECIPES = Object.freeze({
  jump: Object.freeze([
    Object.freeze({ freq: 320, freqEnd: 720, at: 0, dur: 0.16, type: 'square', gain: 0.52 }),
  ]),
  coin: Object.freeze([
    Object.freeze({ freq: 988, at: 0, dur: 0.07, type: 'square', gain: 0.52 }),
    Object.freeze({ freq: 1319, at: 0.07, dur: 0.22, type: 'square', gain: 0.52 }),
  ]),
  door: Object.freeze([
    Object.freeze({ freq: 196, freqEnd: 150, at: 0, dur: 0.28, type: 'triangle', gain: 0.70 }),
    Object.freeze({ freq: 392, at: 0.18, dur: 0.18, type: 'triangle', gain: 0.60 }),
  ]),
  win: Object.freeze([
    Object.freeze({ freq: 523, at: 0, dur: 0.14, type: 'triangle', gain: 0.68 }),
    Object.freeze({ freq: 659, at: 0.14, dur: 0.14, type: 'triangle', gain: 0.68 }),
    Object.freeze({ freq: 784, at: 0.28, dur: 0.14, type: 'triangle', gain: 0.68 }),
    Object.freeze({ freq: 1047, at: 0.42, dur: 0.34, type: 'triangle', gain: 0.72 }),
  ]),
  lose: Object.freeze([
    Object.freeze({ freq: 392, at: 0, dur: 0.18, type: 'triangle', gain: 0.66 }),
    Object.freeze({ freq: 330, at: 0.18, dur: 0.18, type: 'triangle', gain: 0.66 }),
    Object.freeze({ freq: 262, freqEnd: 196, at: 0.36, dur: 0.36, type: 'triangle', gain: 0.66 }),
  ]),
  tap: Object.freeze([
    Object.freeze({ freq: 660, at: 0, dur: 0.05, type: 'sine', gain: 0.60 }),
  ]),
  hurt: Object.freeze([
    Object.freeze({ freq: 440, freqEnd: 165, at: 0, dur: 0.22, type: 'sawtooth', gain: 0.68 }),
  ]),
  checkpoint: Object.freeze([
    Object.freeze({ freq: 659, at: 0, dur: 0.1, type: 'sine', gain: 0.60 }),
    Object.freeze({ freq: 880, at: 0.1, dur: 0.2, type: 'sine', gain: 0.60 }),
  ]),
  switch: Object.freeze([
    Object.freeze({ freq: 220, at: 0, dur: 0.05, type: 'square', gain: 0.52 }),
    Object.freeze({ freq: 440, at: 0.05, dur: 0.09, type: 'square', gain: 0.52 }),
  ]),
  key: Object.freeze([
    Object.freeze({ freq: 1175, at: 0, dur: 0.08, type: 'triangle', gain: 0.70 }),
    Object.freeze({ freq: 1568, at: 0.08, dur: 0.18, type: 'triangle', gain: 0.70 }),
  ]),
  stomp: Object.freeze([
    Object.freeze({ freq: 300, freqEnd: 160, at: 0, dur: 0.14, type: 'triangle', gain: 0.70 }),
  ]),
});
export const SOUND_NAMES = Object.freeze(Object.keys(SOUND_RECIPES));
export const EVENT_TO_SOUND = Object.freeze({
  coin: 'coin',
  key: 'key',
  doorOpen: 'door',
  switch: 'switch',
  checkpoint: 'checkpoint',
  enemyStomp: 'stomp',
  guardianHit: 'stomp',
  hurt: 'hurt',
  win: 'win',
  lose: 'lose',
  signboard: 'tap',
});
const loop = (labelHi, labelEn, labelHinglish, bpm, wave, notes, bass) => Object.freeze({
  labelHi, labelEn, labelHinglish, bpm, wave, notes: Object.freeze(notes), bass: Object.freeze(bass),
});
export const MUSIC_LOOPS = Object.freeze({
  "gali-dhun": loop("गली धुन", "Lane Tune", "Gali dhun", 112, "square",
    [[72,1],[74,1],[76,1],[79,1],[76,1],[74,1],[72,2],[69,1],[72,1],[74,2],[71,2],[72,4]], [[60,2],[67,2],[65,2],[67,2],[60,2],[67,2],[62,2],[67,2]]),
  "mela-dhun": loop("मेला धुन", "Fair Tune", "Mela dhun", 132, "triangle",
    [[79,1],[76,1],[72,1],[76,1],[79,1],[84,1],[79,2],[81,1],[79,1],[76,1],[74,1],[72,4]], [[60,1],[64,1],[67,1],[64,1],[65,1],[69,1],[67,2],[60,4]]),
  "pahad-dhun": loop("पहाड़ धुन", "Mountain Tune", "Pahad dhun", 84, "sine",
    [[69,2],[72,2],[76,2],[74,2],[72,2],[69,2],[67,2],[69,4]], [[57,4],[53,4],[55,4],[57,4]]),
});
export const MUSIC_LOOP_IDS = Object.freeze(Object.keys(MUSIC_LOOPS));
export function midiToFreq(midi) {
  const m = Number.isFinite(midi) ? Math.min(127, Math.max(0, midi)) : 69;
  return 440 * Math.pow(2, (m - 69) / 12);
}
export function loopDurationSec(loop) {
  if (!loop || !Array.isArray(loop.notes)
    || !Number.isFinite(loop.bpm) || loop.bpm <= 0) return 0;
  const beats = loop.notes.reduce(
    (a, n) => a + (Number.isFinite(n?.[1]) && n[1] > 0 ? n[1] : 0), 0);
  const dur = beats * 60 / loop.bpm;
  return Number.isFinite(dur) ? dur : 0;
}
export function soundForEvent(eventType) {
  return own(EVENT_TO_SOUND, eventType);
}
function defaultContextFactory() {
  const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
  return typeof Ctor === 'function' ? new Ctor() : null;
}
function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}
const own = (obj, key) => typeof key === 'string' &&
  Object.hasOwn(obj, key) ? obj[key] : null;
function safeGet(obj, key) {
  try { return obj?.[key]; } catch { return undefined; }
}
function storageAdapter(storage) {
  if (!storage) return null;
  try {
    if (typeof storage.getItem === 'function' && typeof storage.setItem === 'function') {
      return {
        read: () => storage.getItem(MUTE_STORAGE_KEY),
        write: (v) => storage.setItem(MUTE_STORAGE_KEY, v),
      };
    }
    if (typeof storage.get === 'function' && typeof storage.set === 'function') {
      return {
        read: () => storage.get(MUTE_STORAGE_KEY),
        write: (v) => storage.set(MUTE_STORAGE_KEY, v),
      };
    }
  } catch { return null; } // Task 342
  return null;
}
function clampVolume(volume) {
  const v = typeof volume === 'number' && Number.isFinite(volume) ? volume : DEFAULT_VOLUME;
  return Math.min(MAX_VOLUME, Math.max(0, v));
}
const MAX_VOICES = 32;
const MAX_MUSIC_VOICES = 60; // Task 347
export function createSfx(options = {}) {
  const opts = options && typeof options === 'object' ? options : {};
  const cf = safeGet(opts, 'contextFactory');
  const contextFactory = typeof cf === 'function'
    ? cf
    : defaultContextFactory;
  let hs = false;
  try { hs = 'storage' in opts; } catch { hs = false; }
  const store = storageAdapter(
    hs ? safeGet(opts, 'storage') : defaultStorage());
  const volume = clampVolume(safeGet(opts, 'volume'));
  let muted = false;
  try {
    const saved = store ? store.read() : null;
    muted = saved === '1' || saved === 'true' || saved === true;
  } catch {
    muted = false;
  }
  let ctx = null;
  let master = null;
  let contextFailed = false;
  let ctxFails = 0;
  let closedN = 0;
  let musicGain = null;
  let musicTimer = null;
  let musicId = null;
  let musicGen = 0;
  let musicNextAt = 0;
  let musicVolume = 0.6;
  const sfxV = new Set();
  const musicV = new Set();
  // Task 357
  let musicBusy = false;
  const musicQueue = [];
  function musicOp(fn, queuedReturn) {
    if (musicBusy) { musicQueue.push(fn); return queuedReturn; }
    musicBusy = true;
    try { return fn(); } finally {
      musicBusy = false;
      let drained = 0;
      while (musicQueue.length && drained < 32) {
        drained += 1;
        const next = musicQueue.shift();
        musicBusy = true;
        quiet(next);
        musicBusy = false;
      }
      musicQueue.length = 0;
    }
  }
  function now(context) {
    const t = safeGet(context, 'currentTime');
    return typeof t === 'number' && Number.isFinite(t) && t > 0 ? t : 0;
  }
  function ctxState(context) {
    const s = safeGet(context, 'state');
    return typeof s === 'string' ? s : null;
  }
  const quiet = (f) => { try { f(); } catch {} };
  function dropV(set, voice, stopIt) {
    set.delete(voice);
    if (stopIt) quiet(() => voice.osc.stop());
    quiet(() => voice.osc.disconnect?.());
    quiet(() => voice.gain.disconnect?.());
  }
  const dropAll = (set) => {
    for (const voice of [...set]) dropV(set, voice, true);
  };
  function pruneV(set, t) {
    for (const voice of [...set]) {
      if (voice.endAt <= t) dropV(set, voice, false);
    }
  }
  function failContext(made) {
    quiet(() => made?.close?.()?.catch?.(() => {}));
    ctx = master = musicGain = null;
    if (++ctxFails >= 3) contextFailed = true;
  }
  function ensureContext() {
    if (ctx && ctxState(ctx) === 'closed') {
      stopMusicNow();
      dropAll(sfxV);
      ctx = master = musicGain = null;
      if (++closedN > 8) { contextFailed = true; return null; }
    }
    if (ctx || contextFailed) return ctx;
    while (!contextFailed) {
      let made = null;
      try {
        made = contextFactory() || null;
        if (!made || typeof made.createOscillator !== 'function' ||
            typeof made.createGain !== 'function' || !made.destination) {
          failContext(made);
          continue;
        }
        if (ctxState(made) === 'closed') { failContext(made); continue; }
        ctx = made;
        master = ctx.createGain();
        if (master.gain && typeof master.gain.setValueAtTime === 'function') {
          master.gain.setValueAtTime(volume, now(ctx));
        } else if (master.gain) {
          master.gain.value = volume;
        }
        let out = ctx.destination;
        try {
          if (typeof ctx.createDynamicsCompressor === 'function') {
            const comp = ctx.createDynamicsCompressor();
            if (comp && typeof comp.connect === 'function') {
              if (comp.threshold) comp.threshold.value = -12;
              if (comp.knee) comp.knee.value = 0;
              if (comp.ratio) comp.ratio.value = 20;
              if (comp.attack) comp.attack.value = 0.003;
              if (comp.release) comp.release.value = 0.25;
              comp.connect(ctx.destination);
              out = comp;
            }
          }
        } catch { out = ctx.destination; /* limiter is optional, sound is not */ }
        master.connect(out);
      } catch {
        failContext(made);
        continue;
      }
      ctxFails = 0;
      return ctx;
      }
    return null;
  }
  function resume() {
    quiet(() => {
      const state = ctxState(ctx);
      if (ctx && (state === 'suspended' || state === 'interrupted')) {
        ctx.resume?.()?.catch?.(() => {});
      }
    });
  }
  function unlock() {
    if (muted) return false;
    const ready = ensureContext();
    if (ready) resume();
    return Boolean(ready);
  }
  function addVoice(set, dest, type, freq, freqEnd, t0, t1, peak, decayAt, stopAt) {
    let osc = null;
    let gainNode = null;
    let voice = null;
    let started = false;
    try {
      osc = ctx.createOscillator();
      gainNode = ctx.createGain();
      osc.type = type;
      if (osc.frequency && typeof osc.frequency.setValueAtTime === 'function') {
        osc.frequency.setValueAtTime(freq, t0);
        if (freqEnd && typeof osc.frequency.exponentialRampToValueAtTime === 'function') {
          osc.frequency.exponentialRampToValueAtTime(freqEnd, t1);
        }
      } else if (osc.frequency) {
        osc.frequency.value = freq;
      }
      const param = gainNode.gain;
      if (param && typeof param.setValueAtTime === 'function') {
        param.setValueAtTime(0.0001, t0);
        const attackAt = t0 + Math.min(0.01, (t1 - t0) / 4);
        if (typeof param.exponentialRampToValueAtTime === 'function') {
          param.exponentialRampToValueAtTime(peak, attackAt);
          param.exponentialRampToValueAtTime(0.0001, decayAt);
        } else if (typeof param.linearRampToValueAtTime === 'function') {
          param.linearRampToValueAtTime(peak, attackAt);
          param.linearRampToValueAtTime(0, decayAt);
        }
      } else if (param) {
        param.value = peak;
      }
      osc.connect(gainNode);
      gainNode.connect(dest);
      osc.start(t0);
      started = true;
      voice = { osc, gain: gainNode, endAt: stopAt };
      set.add(voice);
      quiet(() => { osc.onended = () => dropV(set, voice, false); });
      osc.stop(stopAt);
      return 1;
    } catch {
      if (voice) dropV(set, voice, started);
      else if (osc || gainNode) {
        dropV(set, { osc: osc ?? {}, gain: gainNode ?? {}, endAt: 0 }, started);
      }
      return started ? 1 : 0;
    }
  }
  function play(name) {
    const recipe = own(SOUND_RECIPES, name);
    if (!recipe || muted) return false;
    if (!ensureContext()) return false;
    resume();
    const startAt = now(ctx);
    pruneV(sfxV, startAt);
    if (sfxV.size + recipe.length > MAX_VOICES) return false;
    let scheduled = 0;
    for (const note of recipe) {
      const t0 = startAt + note.at;
      const t1 = t0 + note.dur;
      scheduled += addVoice(sfxV, master, note.type, note.freq,
        note.freqEnd, t0, t1, Math.max(0.0001, Math.min(1, note.gain)),
        t1, t1 + 0.02);
    }
    return scheduled > 0;
  }
  function setMuted(value) {
    muted = Boolean(value);
    try {
      if (store) store.write(muted ? '1' : '0');
    } catch {}
    return muted;
  }
  function ensureMusicGain(context) {
    if (musicGain) return musicGain;
    const gain = context.createGain();
    if (gain.gain) gain.gain.value = musicVolume * 0.5;
    gain.connect(master);
    musicGain = gain;
    return musicGain;
  }
  function scheduleLoop(loop, startAt) {
    const beat = 60 / loop.bpm;
    let scheduled = 0;
    const playLine = (line, wave, gainPeak) => {
      let t = startAt;
      for (const [midi, beats] of line) {
        const dur = beats * beat;
        scheduled += addVoice(musicV, musicGain, wave, midiToFreq(midi),
          null, t, t + dur, gainPeak, t + dur * 0.95, t + dur);
        t += dur;
      }
    };
    playLine(loop.notes, loop.wave, 0.32);
    playLine(loop.bass, 'triangle', 0.22);
    return scheduled;
  }
  function stopMusicNow() {
    musicGen += 1;
    if (musicTimer) { quiet(() => clearTimeout(musicTimer)); musicTimer = null; }
    musicId = null;
    musicNextAt = 0;
    dropAll(musicV);
    quiet(() => { if (musicGain?.gain) musicGain.gain.value = 0; });
  }
  function startMusicNow(id, vol) {
    const loop = own(MUSIC_LOOPS, id);
    if (!loop || muted) return false;
    if (typeof vol === 'number' && Number.isFinite(vol)) {
      musicVolume = Math.min(1, Math.max(0, vol));
    }
    if (!ensureContext()) return false;
    resume();
    stopMusicNow();
    try {
      ensureMusicGain(ctx);
      if (musicGain.gain) musicGain.gain.value = musicVolume * 0.5;
      const dur = loopDurationSec(loop);
      const startAt = now(ctx) + 0.05;
      if (!(dur > 0) || scheduleLoop(loop, startAt) === 0) {
        stopMusicNow();
        return false;
      }
      musicNextAt = startAt + dur;
      musicId = id;
      const gen = ++musicGen;
      const tickNow = () => {
        if (gen !== musicGen || musicId !== id) return;
        try {
          if (!ctx || ctxState(ctx) === 'closed') { stopMusicNow(); return; }
          const t = now(ctx);
          pruneV(musicV, t);
          const state = ctxState(ctx);
          if ((state === 'suspended' || state === 'interrupted') &&
              t + 0.1 < musicNextAt) {
            const wait = Math.min(dur, Math.max(0.25, musicNextAt - t));
            musicTimer = setTimeout(tick, wait * 1000);
            return;
          }
          if (musicV.size + loop.notes.length + loop.bass.length >
              MAX_MUSIC_VOICES) {
            musicTimer = setTimeout(tick, dur * 1000);
            return;
          }
          const nextAt = Math.max(t + 0.05, musicNextAt);
          if (scheduleLoop(loop, nextAt) === 0) {
            stopMusicNow();
            return;
          }
          musicNextAt = nextAt + dur;
          musicTimer = setTimeout(tick, dur * 1000);
        } catch { stopMusicNow(); return; }
      };
      const tick = () => musicOp(tickNow);
      musicTimer = setTimeout(tick, dur * 1000);
      return true;
    } catch { stopMusicNow(); return false; }
  }
  function setMusicVolume(vol) {
    if (typeof vol === 'number' && Number.isFinite(vol)) {
      musicVolume = Math.min(1, Math.max(0, vol));
    }
    quiet(() => {
      if (musicGain?.gain && musicId) musicGain.gain.value = musicVolume * 0.5;
    });
    return musicVolume;
  }
  return {
    play: (name) => musicOp(() => play(name), true),
    setMuted: (v) => musicOp(() => {
      const m = setMuted(v);
      if (m) {
        stopMusicNow();
        dropAll(sfxV);
      }
      return m;
    }, Boolean(v)),
    isMuted: () => muted,
    names: SOUND_NAMES,
    unlock: () => musicOp(unlock, true),
    volume,
    // Invalid theme: turant mana
    startMusic: (id, vol) => own(MUSIC_LOOPS, id)
      ? musicOp(() => startMusicNow(id, vol), true) : false,
    stopMusic: () => musicOp(stopMusicNow),
    setMusicVolume,
    musicPlaying: () => musicId,
    musicVolume: () => musicVolume,
  };
}
