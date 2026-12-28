// Wave 24 Task 184: mobile-speaker simulation audit, as regression tests.
//
// Model (stated assumption, not a measured device): a small phone
// speaker as a 2nd-order Butterworth high-pass, fc = 350 Hz,
// H(f) = 1/sqrt(1+(fc/f)^4). That is -23.6 dB at 90 Hz, -14.9 dB at
// 150 Hz, -4.6 dB at 300 Hz, -0.8 dB at 523 Hz. A note's phone level
// sums its harmonics through H (square odd 1/n, triangle odd 1/n^2,
// sawtooth 1/n, sine fundamental only). Numbers below were measured
// from the recipes in Node; full table in
// docs/SOUND-MOBILE-SPEAKER-AUDIT.md.
//
// This proves audibility ON PAPER under the model. It does NOT prove
// how anything sounds on a real phone speaker — that is still
// UNTESTED and needs a human ear on a real device.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createSfx, SOUND_RECIPES, MUSIC_LOOPS, midiToFreq,
  MAX_VOLUME, DEFAULT_VOLUME,
} from '../src/sfx.js';

const FC = 350;
const H = (f) => 1 / Math.sqrt(1 + Math.pow(FC / f, 4));
const harm = (type, n) => {
  if (type === 'sine') return n === 1 ? 1 : 0;
  if (type === 'square') return n % 2 ? 1 / n : 0;
  if (type === 'triangle') return n % 2 ? 1 / (n * n) : 0;
  return 1 / n; // sawtooth
};
function phoneLevel(type, f, g) {
  let s = 0;
  for (let n = 1; n <= 15; n++) s += (g * harm(type, n) * H(n * f)) ** 2;
  return Math.sqrt(s);
}
// Envelope mirroring play(): attack to gain, exponential decay.
function envelopeAt(note, t) {
  if (t < 0 || t > note.dur) return 0;
  const atk = Math.min(0.01, note.dur / 4);
  if (t < atk) return 0.0001 * Math.pow(note.gain / 0.0001, t / atk);
  return note.gain * Math.pow(0.0001 / note.gain, (t - atk) / (note.dur - atk));
}
const freqAt = (note, t) => (note.freqEnd
  ? note.freq * Math.pow(note.freqEnd / note.freq,
    Math.min(1, Math.max(0, t / note.dur)))
  : note.freq);

// Per-sound measurement: summed-envelope peak, phone-level peak.
function measure(notes) {
  const dur = Math.max(...notes.map((n) => n.at + n.dur));
  let peak = 0; let phonePeak = 0;
  for (let t = 0; t <= dur; t += 0.0002) {
    let sum = 0; let phone = 0;
    for (const n of notes) {
      const e = envelopeAt(n, t - n.at);
      sum += e;
      if (e > 0) phone += phoneLevel(n.type, freqAt(n, t - n.at), e);
    }
    peak = Math.max(peak, sum);
    phonePeak = Math.max(phonePeak, phone);
  }
  return { dur, peak, phonePeak };
}
const measured = Object.fromEntries(
  Object.entries(SOUND_RECIPES).map(([name, notes]) => [name, measure(notes)]));

test('184: no SFX note or glide goes below the 150 Hz phone floor', () => {
  // Before: stomp glided 300->90 Hz (phone level 0.42 -> 0.07 at equal
  // gain), door 196->147 Hz. Now stomp ends 160 Hz, door 150 Hz.
  for (const [name, notes] of Object.entries(SOUND_RECIPES)) {
    for (const n of notes) {
      assert.ok(n.freq >= 150, `${name} freq ${n.freq} < 150`);
      if (n.freqEnd !== undefined) {
        assert.ok(n.freqEnd >= 150, `${name} freqEnd ${n.freqEnd} < 150`);
      }
      // Nothing shrill either: highest fundamental stays in a
      // comfortable band for a small speaker at close range.
      assert.ok(Math.max(n.freq, n.freqEnd ?? 0) <= 2000, `${name} too high`);
    }
  }
  assert.equal(SOUND_RECIPES.stomp[0].freqEnd, 160);
  assert.equal(SOUND_RECIPES.door[0].freqEnd, 150);
});

test('184: every SFX is phone-audible and in one level band', () => {
  // Measured phone peaks: stomp 0.40 (quietest) .. hurt 0.76.
  const phones = Object.values(measured).map((m) => m.phonePeak);
  for (const [name, m] of Object.entries(measured)) {
    assert.ok(m.phonePeak >= 0.35, `${name} phone peak ${m.phonePeak.toFixed(3)}`);
    assert.ok(m.dur >= 0.05 && m.dur <= 0.8, `${name} duration ${m.dur}s`);
    assert.ok(m.peak * MAX_VOLUME <= 0.2, `${name} absolute peak`);
    assert.ok(m.peak * DEFAULT_VOLUME <= 0.15, `${name} default peak`);
  }
  assert.ok(Math.max(...phones) / Math.min(...phones) <= 2.2,
    `phone level ratio ${(Math.max(...phones) / Math.min(...phones)).toFixed(2)}`);
});

test('184: music bass is phone-audible (octave up) and below the melody', () => {
  // Before: bass midi 41-57 (87-220 Hz); pahad-dhun bass was 100%
  // under 150 Hz at phone level 0.020-0.029 vs melody 0.25-0.31
  // (~21 dB down = gone). Now bass midi 53-69 (175-440 Hz), phone
  // level 0.059-0.188. Melody/bass gains mirror scheduleLoop (0.32/0.22).
  for (const [id, loop] of Object.entries(MUSIC_LOOPS)) {
    const melodyMin = Math.min(...loop.notes.map(([m]) => midiToFreq(m)));
    const bassFreqs = loop.bass.map(([m]) => midiToFreq(m));
    for (const f of [...loop.notes, ...loop.bass].map(([m]) => midiToFreq(m))) {
      assert.ok(f >= 150, `${id} note ${f.toFixed(1)} Hz < 150`);
    }
    assert.ok(Math.max(...bassFreqs) < melodyMin,
      `${id} bass must stay below melody register`);
    const bassPhone = Math.min(...bassFreqs.map((f) => phoneLevel('triangle', f, 0.22)));
    const melodyPhone = Math.min(...loop.notes.map(([m]) =>
      phoneLevel(loop.wave, midiToFreq(m), 0.32)));
    assert.ok(bassPhone >= 0.05, `${id} bass phone level ${bassPhone.toFixed(3)}`);
    assert.ok(bassPhone >= 0.2 * melodyPhone,
      `${id} bass ${bassPhone.toFixed(3)} vs melody ${melodyPhone.toFixed(3)}`);
  }
});

test('184: overlap headroom — realistic stacks stay under clipping', () => {
  const peaks = Object.values(measured).map((m) => m.peak)
    .sort((a, b) => b - a);
  // Music worst case: (melody 0.32 + bass 0.22) x musicGain 0.5
  // (musicVolume 1) x master MAX_VOLUME = 0.0675 absolute.
  const musicAbs = (0.32 + 0.22) * 0.5 * MAX_VOLUME;
  assert.ok(Math.abs(musicAbs - 0.0675) < 1e-9);
  // Loudest 5 SFX on one tick + music at max volume: 0.875+0.068 < 1.
  const loudest5 = peaks.slice(0, 5).reduce((a, v) => a + v, 0) * MAX_VOLUME;
  assert.ok(loudest5 + musicAbs < 1,
    `loudest5+music ${(loudest5 + musicAbs).toFixed(3)} < 1`);
  // Realistic same-tick combos measured in the audit.
  for (const combo of [
    ['coin', 'stomp', 'hurt'],
    ['coin', 'checkpoint', 'key', 'tap'],
    ['win', 'coin', 'key', 'checkpoint', 'door'],
  ]) {
    const abs = combo.reduce((a, n) => a + measured[n].peak, 0) * MAX_VOLUME;
    assert.ok(abs + musicAbs < 1, `${combo.join('+')} + music ${abs.toFixed(3)}`);
  }
  // Known limit, documented not hidden: 6+ loudest on one tick at max
  // volume sums to 1.04 on paper — that is what the limiter is for.
  const loudest6 = peaks.slice(0, 6).reduce((a, v) => a + v, 0) * MAX_VOLUME;
  assert.ok(loudest6 > 1 && loudest6 < 1.1, `loudest6 ${loudest6.toFixed(3)}`);
});

function fakeContext({ withCompressor = false, compressorThrows = false } = {}) {
  const ctx = {
    currentTime: 1.5, state: 'running',
    destination: { kind: 'destination' }, gains: [], compressors: [],
    resume() { return Promise.resolve(); },
    createOscillator() {
      return {
        type: null, frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {}, start() {}, stop() {},
      };
    },
    createGain() {
      const node = {
        kind: 'gain', connectedTo: null,
        gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect(t) { node.connectedTo = t; },
      };
      ctx.gains.push(node);
      return node;
    },
  };
  if (withCompressor) {
    ctx.createDynamicsCompressor = () => {
      if (compressorThrows) throw new Error('no compressor');
      const comp = {
        kind: 'compressor', connectedTo: null,
        threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 },
        attack: { value: 0 }, release: { value: 0 },
        connect(t) { comp.connectedTo = t; },
      };
      ctx.compressors.push(comp);
      return comp;
    };
  }
  return ctx;
}

test('184: limiter sits between master and destination when available', () => {
  const ctx = fakeContext({ withCompressor: true });
  const sfx = createSfx({ contextFactory: () => ctx, storage: null, volume: 5 });
  assert.equal(sfx.play('win'), true);
  assert.equal(ctx.compressors.length, 1);
  const [comp] = ctx.compressors;
  assert.equal(ctx.gains[0].connectedTo, comp, 'master -> limiter');
  assert.equal(comp.connectedTo, ctx.destination, 'limiter -> destination');
  // -12 dB threshold = 0.25: above single-sound+music peak (~0.25),
  // so normal play is untouched; only stacked peaks are caught.
  assert.equal(comp.threshold.value, -12);
  assert.equal(comp.ratio.value, 20);
  assert.equal(comp.knee.value, 0);
});

test('184: no compressor (or a throwing one) still plays, direct connect', () => {
  for (const opts of [{}, { withCompressor: true, compressorThrows: true }]) {
    const ctx = fakeContext(opts);
    const sfx = createSfx({ contextFactory: () => ctx, storage: null });
    assert.equal(sfx.play('coin'), true, JSON.stringify(opts));
    assert.equal(ctx.gains[0].connectedTo, ctx.destination, 'master -> destination');
  }
});
