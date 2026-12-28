// Kheluma synth SFX (Task 28) — WebAudio oscillators only, zero audio
// files, no dependencies. The AudioContext is created lazily on the first
// play()/unlock() call, which the caller must make from a user gesture
// (tap/click/keypress) so browsers allow sound. In Node (no AudioContext)
// every call is a safe no-op.
//
//   const sfx = createSfx();              // browser defaults
//   sfx.play('coin');                     // -> true if scheduled
//   sfx.setMuted(true); sfx.isMuted();    // persisted when storage works
//   sfx.names;                            // ['jump', 'coin', ...]
//
// Tests inject { contextFactory, storage } fakes; nothing here touches
// the DOM.

export const MUTE_STORAGE_KEY = 'kheluma.sfx.muted';

// Hard volume cap: master gain never exceeds this, whatever the caller
// asks for. Per-note gains in the recipes are fractions of the master.
export const MAX_VOLUME = 0.25;
export const DEFAULT_VOLUME = 0.18;

// Deterministic note recipes. Each note: { freq (Hz), freqEnd? (Hz, glide
// target), at (s offset from play), dur (s), type (oscillator wave),
// gain (0..1 fraction of master volume) }. Pure data — exported so tests
// and docs can assert exactly what will sound. The first six names match
// RULE_SOUNDS in rules.js; the rest cover sim events (hurt, checkpoint,
// switch, key, enemy stomp).
//
// Loudness normalisation (Wave 5 audit): gains are set per waveform so
// every sound's peak lands in one band — raw peak 0.52-0.72 of master,
// and RMS-weighted peak (gain x wave RMS factor: square 1, sine ~0.71,
// triangle/sawtooth ~0.58) 0.38-0.52. Square waves therefore carry lower
// raw gains than triangle/sawtooth ones. Before this, hurt peaked at
// 0.40 raw / 0.23 RMS-weighted while door/win/stomp peaked at 0.80 /
// 0.46 — hurt was roughly half as loud as the rest. The only overlapping
// notes (door) decay exponentially, so the summed envelope still peaks
// at the first note; with the master capped at MAX_VOLUME (0.25) a
// single sound's absolute peak is at most 0.72 x 0.25 = 0.18, far from
// clipping at 1.0 even if several sounds fire on the same tick.
export const SOUND_RECIPES = Object.freeze({
  jump: Object.freeze([
    Object.freeze({ freq: 320, freqEnd: 720, at: 0, dur: 0.16, type: 'square', gain: 0.52 }),
  ]),
  coin: Object.freeze([
    Object.freeze({ freq: 988, at: 0, dur: 0.07, type: 'square', gain: 0.52 }),
    Object.freeze({ freq: 1319, at: 0.07, dur: 0.22, type: 'square', gain: 0.52 }),
  ]),
  door: Object.freeze([
    Object.freeze({ freq: 196, freqEnd: 147, at: 0, dur: 0.28, type: 'triangle', gain: 0.70 }),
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
    Object.freeze({ freq: 300, freqEnd: 90, at: 0, dur: 0.14, type: 'triangle', gain: 0.70 }),
  ]),
});

export const SOUND_NAMES = Object.freeze(Object.keys(SOUND_RECIPES));

// Sim event type (src/sim.js) -> SFX name. Events not listed (respawn)
// stay silent. Note: the sim emits no jump event; the caller detects the
// jump edge itself (see integration notes) and plays 'jump' directly.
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

// Wave 9 Task 102: 3 original chiptune loops (note data only, WebAudio
// synth, zero audio files). notes: [midi, beats] melody; bass likewise.
export const MUSIC_LOOPS = Object.freeze({
  'gali-dhun': Object.freeze({
    labelHi: 'गली धुन', labelEn: 'Lane Tune', bpm: 112, wave: 'square',
    notes: Object.freeze([[72,1],[74,1],[76,1],[79,1],[76,1],[74,1],[72,2],[69,1],[72,1],[74,2],[71,2],[72,4]]),
    bass: Object.freeze([[48,2],[55,2],[53,2],[55,2],[48,2],[55,2],[50,2],[55,2]]),
  }),
  'mela-dhun': Object.freeze({
    labelHi: 'मेला धुन', labelEn: 'Fair Tune', bpm: 132, wave: 'triangle',
    notes: Object.freeze([[79,1],[76,1],[72,1],[76,1],[79,1],[84,1],[79,2],[81,1],[79,1],[76,1],[74,1],[72,4]]),
    bass: Object.freeze([[48,1],[52,1],[55,1],[52,1],[53,1],[57,1],[55,2],[48,4]]),
  }),
  'pahad-dhun': Object.freeze({
    labelHi: 'पहाड़ धुन', labelEn: 'Mountain Tune', bpm: 84, wave: 'sine',
    notes: Object.freeze([[69,2],[72,2],[76,2],[74,2],[72,2],[69,2],[67,2],[69,4]]),
    bass: Object.freeze([[45,4],[41,4],[43,4],[45,4]]),
  }),
});
export const MUSIC_LOOP_IDS = Object.freeze(Object.keys(MUSIC_LOOPS));
export function midiToFreq(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }
export function loopDurationSec(loop) {
  if (!loop) return 0;
  const beats = loop.notes.reduce((a, n) => a + n[1], 0);
  return beats * 60 / loop.bpm;
}

export function soundForEvent(eventType) {
  return EVENT_TO_SOUND[eventType] ?? null;
}

function defaultContextFactory() {
  const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
  return typeof Ctor === 'function' ? new Ctor() : null;
}

// localStorage access itself can throw (privacy mode, disabled storage),
// so resolve it behind a guard and treat any failure as "no storage".
function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

// Accept a Web Storage-like { getItem, setItem } or a Map-like
// { get, set }. Returns null when neither shape is usable.
function storageAdapter(storage) {
  if (!storage) return null;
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
  return null;
}

function clampVolume(volume) {
  const v = typeof volume === 'number' && Number.isFinite(volume) ? volume : DEFAULT_VOLUME;
  return Math.min(MAX_VOLUME, Math.max(0, v));
}

/**
 * Create an SFX player.
 * options.contextFactory: () -> AudioContext-like | null (default: real
 *   AudioContext/webkitAudioContext, or null where absent, e.g. Node).
 * options.storage: Web Storage-like or Map-like for the mute flag
 *   (default: guarded localStorage). Pass null to disable persistence.
 * options.volume: requested master volume, clamped to [0, MAX_VOLUME].
 * Returns { play, setMuted, isMuted, names, unlock, volume }.
 * play(name) returns true only when notes were actually scheduled;
 * muted, unknown name, or missing AudioContext -> false, never a throw.
 */
export function createSfx(options = {}) {
  const opts = options && typeof options === 'object' ? options : {};
  const contextFactory = typeof opts.contextFactory === 'function'
    ? opts.contextFactory
    : defaultContextFactory;
  const store = storageAdapter('storage' in opts ? opts.storage : defaultStorage());
  const volume = clampVolume(opts.volume);

  let muted = false;
  try {
    const saved = store ? store.read() : null;
    muted = saved === '1' || saved === 'true' || saved === true;
  } catch {
    muted = false; // unreadable storage: default to sound on
  }

  let ctx = null;
  let master = null;
  let contextFailed = false;

  // Lazily build context + master gain on first use (user gesture).
  function ensureContext() {
    if (ctx) return ctx;
    if (contextFailed) return null;
    try {
      ctx = contextFactory() || null;
      if (!ctx || typeof ctx.createOscillator !== 'function' ||
          typeof ctx.createGain !== 'function' || !ctx.destination) {
        ctx = null;
        contextFailed = true;
        return null;
      }
      master = ctx.createGain();
      if (master.gain && typeof master.gain.setValueAtTime === 'function') {
        master.gain.setValueAtTime(volume, ctx.currentTime || 0);
      } else if (master.gain) {
        master.gain.value = volume;
      }
      master.connect(ctx.destination);
    } catch {
      ctx = null;
      master = null;
      contextFailed = true;
      return null;
    }
    return ctx;
  }

  function resume() {
    try {
      if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        const p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    } catch { /* sound is best-effort */ }
  }

  // Call from a user gesture (e.g. the Play button) so the context exists
  // and is running before the first in-game sound. Creates no sound.
  function unlock() {
    if (muted) return false;
    const ready = ensureContext();
    if (ready) resume();
    return Boolean(ready);
  }

  function play(name) {
    const recipe = SOUND_RECIPES[name];
    if (!recipe || muted) return false; // unknown name / muted: no nodes
    const context = ensureContext();
    if (!context) return false;
    resume();
    try {
      const startAt = context.currentTime || 0;
      for (const note of recipe) {
        const t0 = startAt + note.at;
        const t1 = t0 + note.dur;
        const osc = context.createOscillator();
        const gainNode = context.createGain();
        osc.type = note.type;
        if (osc.frequency && typeof osc.frequency.setValueAtTime === 'function') {
          osc.frequency.setValueAtTime(note.freq, t0);
          if (note.freqEnd && typeof osc.frequency.exponentialRampToValueAtTime === 'function') {
            osc.frequency.exponentialRampToValueAtTime(note.freqEnd, t1);
          }
        } else if (osc.frequency) {
          osc.frequency.value = note.freq;
        }
        // Short attack, exponential decay: click-free envelope, peak is
        // the recipe gain (fraction of the capped master volume).
        const peak = Math.max(0.0001, Math.min(1, note.gain));
        const param = gainNode.gain;
        if (param && typeof param.setValueAtTime === 'function') {
          param.setValueAtTime(0.0001, t0);
          if (typeof param.exponentialRampToValueAtTime === 'function') {
            param.exponentialRampToValueAtTime(peak, t0 + Math.min(0.01, note.dur / 4));
            param.exponentialRampToValueAtTime(0.0001, t1);
          } else if (typeof param.linearRampToValueAtTime === 'function') {
            param.linearRampToValueAtTime(peak, t0 + Math.min(0.01, note.dur / 4));
            param.linearRampToValueAtTime(0, t1);
          }
        } else if (param) {
          param.value = peak;
        }
        osc.connect(gainNode);
        gainNode.connect(master);
        osc.start(t0);
        osc.stop(t1 + 0.02);
      }
      return true;
    } catch {
      return false; // a broken audio stack must never break the game
    }
  }

  function setMuted(value) {
    muted = Boolean(value);
    try {
      if (store) store.write(muted ? '1' : '0');
    } catch { /* persistence is best-effort; in-memory flag still set */ }
    return muted;
  }

  // --- Music (Task 102): loop scheduler on the same context/master.
  // Separate music gain so volume slider + mute both apply; capped.
  let musicGain = null;
  let musicTimer = null;
  let musicId = null;
  let musicVolume = 0.6; // 0..1 user level, scaled into master cap
  function ensureMusicGain(context) {
    if (musicGain) return musicGain;
    musicGain = context.createGain();
    if (musicGain.gain) musicGain.gain.value = musicVolume * 0.5;
    musicGain.connect(master);
    return musicGain;
  }
  function scheduleLoop(loop, startAt) {
    const context = ctx;
    const beat = 60 / loop.bpm;
    const playLine = (line, wave, gainPeak) => {
      let t = startAt;
      for (const [midi, beats] of line) {
        const dur = beats * beat;
        const osc = context.createOscillator();
        const g = context.createGain();
        osc.type = wave;
        if (osc.frequency) osc.frequency.value = midiToFreq(midi);
        const param = g.gain;
        if (param && typeof param.setValueAtTime === 'function') {
          param.setValueAtTime(0.0001, t);
          if (typeof param.exponentialRampToValueAtTime === 'function') {
            param.exponentialRampToValueAtTime(gainPeak, t + 0.02);
            param.exponentialRampToValueAtTime(0.0001, t + dur * 0.95);
          }
        } else if (param) param.value = gainPeak;
        osc.connect(g); g.connect(musicGain);
        osc.start(t); osc.stop(t + dur);
        t += dur;
      }
    };
    playLine(loop.notes, loop.wave, 0.32);
    playLine(loop.bass, 'triangle', 0.22);
  }
  function startMusic(id, vol) {
    const loop = MUSIC_LOOPS[id];
    if (!loop || muted) return false;
    if (typeof vol === 'number' && Number.isFinite(vol)) {
      musicVolume = Math.min(1, Math.max(0, vol));
    }
    const context = ensureContext();
    if (!context) return false;
    resume();
    stopMusic();
    try {
      ensureMusicGain(context);
      if (musicGain.gain) musicGain.gain.value = musicVolume * 0.5;
      musicId = id;
      const dur = loopDurationSec(loop);
      scheduleLoop(loop, (context.currentTime || 0) + 0.05);
      const tick = () => {
        if (musicId !== id || !ctx) return;
        scheduleLoop(loop, (ctx.currentTime || 0) + 0.05);
        musicTimer = setTimeout(tick, dur * 1000);
      };
      musicTimer = setTimeout(tick, dur * 1000);
      return true;
    } catch { musicId = null; return false; }
  }
  function stopMusic() {
    if (musicTimer) { clearTimeout(musicTimer); musicTimer = null; }
    musicId = null;
    // Wave 10 Task 114: mute/stop must silence already-scheduled notes,
    // not just cancel the next loop (classroom panic-button safety).
    // startMusic restores the gain before scheduling again.
    if (musicGain && musicGain.gain) musicGain.gain.value = 0;
  }
  function setMusicVolume(vol) {
    if (typeof vol === 'number' && Number.isFinite(vol)) {
      musicVolume = Math.min(1, Math.max(0, vol));
    }
    // Only raise the gain while music is actually playing; after a
    // mute/stop the gain stays 0 so scheduled notes stay silent.
    if (musicGain && musicGain.gain && musicId) musicGain.gain.value = musicVolume * 0.5;
    return musicVolume;
  }

  return {
    play,
    setMuted: (v) => { const m = setMuted(v); if (m) stopMusic(); return m; },
    isMuted: () => muted,
    names: SOUND_NAMES,
    unlock,
    volume,
    startMusic,
    stopMusic,
    setMusicVolume,
    musicPlaying: () => musicId,
    musicVolume: () => musicVolume,
  };
}
