// Wave 5 (Task 67): SFX loudness audit. Peak amplitudes are computed
// from the recipes and the exact envelope play() schedules (attack to
// recipe gain in min(0.01, dur/4)s, then exponential decay to 0.0001),
// sampled finely enough to catch overlapping-note sums. This proves
// level consistency and clipping headroom on paper; how it sounds on a
// real phone speaker still needs a human ear.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createSfx,
  SOUND_RECIPES,
  SOUND_NAMES,
  MAX_VOLUME,
  DEFAULT_VOLUME,
} from '../src/sfx.js';

// Waveform RMS factors: perceived level tracks RMS, not just peak, so a
// square wave at gain g is louder than a triangle at the same g.
const RMS = {
  sine: Math.SQRT1_2,
  square: 1,
  triangle: 1 / Math.sqrt(3),
  sawtooth: 1 / Math.sqrt(3),
};

// Envelope value of one note t seconds after its start, mirroring play().
function envelopeAt(note, t) {
  if (t < 0 || t > note.dur) return 0;
  const attack = Math.min(0.01, note.dur / 4);
  if (t < attack) return 0.0001 * Math.pow(note.gain / 0.0001, t / attack);
  return note.gain * Math.pow(0.0001 / note.gain, (t - attack) / (note.dur - attack));
}

// Summed-envelope peak of a whole sound (overlapping notes included).
function summedPeak(notes) {
  const total = Math.max(...notes.map((n) => n.at + n.dur));
  let peak = 0;
  for (let t = 0; t <= total; t += 0.0002) {
    const sum = notes.reduce((acc, n) => acc + envelopeAt(n, t - n.at), 0);
    if (sum > peak) peak = sum;
  }
  return peak;
}

const peaks = Object.fromEntries(
  Object.entries(SOUND_RECIPES).map(([name, notes]) => [name, {
    raw: Math.max(...notes.map((n) => n.gain)),
    rms: Math.max(...notes.map((n) => n.gain * RMS[n.type])),
    summed: summedPeak(notes),
    duration: Math.max(...notes.map((n) => n.at + n.dur)),
  }]),
);

test('all 11 sounds present, durations and frequencies sane', () => {
  assert.equal(SOUND_NAMES.length, 11);
  for (const [name, notes] of Object.entries(SOUND_RECIPES)) {
    assert.ok(peaks[name].duration >= 0.05 && peaks[name].duration <= 0.8,
      `${name} duration ${peaks[name].duration}s`);
    for (const n of notes) {
      assert.ok(n.freq >= 80 && n.freq <= 1600, `${name} freq ${n.freq}`);
      if (n.freqEnd !== undefined) {
        assert.ok(n.freqEnd >= 80 && n.freqEnd <= 1600, `${name} freqEnd ${n.freqEnd}`);
      }
    }
  }
});

test('peak amplitudes sit in one band (raw and RMS-weighted)', () => {
  const raw = Object.values(peaks).map((p) => p.raw);
  const rms = Object.values(peaks).map((p) => p.rms);
  for (const [name, p] of Object.entries(peaks)) {
    assert.ok(p.raw >= 0.5 && p.raw <= 0.75, `${name} raw peak ${p.raw}`);
    assert.ok(p.rms >= 0.35 && p.rms <= 0.55,
      `${name} RMS-weighted peak ${p.rms.toFixed(3)}`);
  }
  // No sound is dramatically louder/quieter than another: worst-case
  // ratio under 1.5x (~3.5 dB). Before Wave 5 raw was 0.40-0.80 (2x)
  // and RMS-weighted 0.23-0.50 (2.2x), with hurt the quiet outlier.
  assert.ok(Math.max(...raw) / Math.min(...raw) <= 1.5,
    `raw peak ratio ${(Math.max(...raw) / Math.min(...raw)).toFixed(2)}`);
  assert.ok(Math.max(...rms) / Math.min(...rms) <= 1.5,
    `RMS peak ratio ${(Math.max(...rms) / Math.min(...rms)).toFixed(2)}`);
});

test('no clipping: summed envelope x capped master stays far below 1.0', () => {
  for (const [name, p] of Object.entries(peaks)) {
    // Overlapping notes (door) must not stack past the band either:
    // the first note has decayed by the time the second attacks.
    assert.ok(p.summed <= 0.75, `${name} summed envelope peak ${p.summed.toFixed(3)}`);
    assert.ok(p.summed * MAX_VOLUME <= 0.2,
      `${name} absolute peak at max volume ${(p.summed * MAX_VOLUME).toFixed(3)}`);
    assert.ok(p.summed * DEFAULT_VOLUME <= 0.15,
      `${name} absolute peak at default volume ${(p.summed * DEFAULT_VOLUME).toFixed(3)}`);
  }
  // Even the five loudest sounds firing on the same tick at max volume
  // cannot reach clipping.
  const loudest5 = Object.values(peaks).map((p) => p.summed)
    .sort((a, b) => b - a).slice(0, 5)
    .reduce((acc, v) => acc + v, 0);
  assert.ok(loudest5 * MAX_VOLUME < 1,
    `5 simultaneous sounds peak ${(loudest5 * MAX_VOLUME).toFixed(3)} < 1`);
});

test('master gain cap and mute behaviour unchanged', () => {
  // Minimal fake AudioContext (same pattern as test/sfx.test.js).
  function fakeContext() {
    const ctx = {
      currentTime: 1.5,
      state: 'running',
      destination: { kind: 'destination' },
      oscillators: [],
      gains: [],
      createOscillator() {
        const osc = {
          type: null, connectedTo: null, frequency: param(),
          connect(node) { osc.connectedTo = node; },
          start() {}, stop() {},
        };
        ctx.oscillators.push(osc);
        return osc;
      },
      createGain() {
        const node = {
          connectedTo: null, gain: param(),
          connect(target) { node.connectedTo = target; },
        };
        ctx.gains.push(node);
        return node;
      },
    };
    function param() {
      return {
        value: 0, calls: [],
        setValueAtTime(v, t) { this.calls.push(['set', v, t]); this.value = v; },
        exponentialRampToValueAtTime(v, t) { this.calls.push(['exp', v, t]); },
        linearRampToValueAtTime(v, t) { this.calls.push(['lin', v, t]); },
      };
    }
    return ctx;
  }

  // Requesting absurd volume still caps the master at MAX_VOLUME, and
  // every scheduled envelope peaks exactly at its recipe gain.
  const ctx = fakeContext();
  const loud = createSfx({ contextFactory: () => ctx, storage: null, volume: 5 });
  assert.equal(loud.volume, MAX_VOLUME);
  assert.equal(loud.play('hurt'), true);
  assert.deepEqual(ctx.gains[0].gain.calls[0], ['set', MAX_VOLUME, ctx.currentTime]);
  assert.ok(ctx.gains[1].gain.calls.some(
    (c) => c[0] === 'exp' && c[1] === SOUND_RECIPES.hurt[0].gain));

  // Muted: no context, no nodes, play/unlock refuse; unmute restores.
  let created = 0;
  const sfx = createSfx({
    contextFactory: () => { created += 1; return fakeContext(); },
    storage: null,
  });
  sfx.setMuted(true);
  assert.equal(sfx.play('coin'), false);
  assert.equal(sfx.unlock(), false);
  assert.equal(created, 0, 'muted play creates no context');
  sfx.setMuted(false);
  assert.equal(sfx.play('coin'), true);
  assert.equal(created, 1);
});
