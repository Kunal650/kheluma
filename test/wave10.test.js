// Wave 10 (Tasks 111-115) coordinator boss-check tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSfx } from '../src/sfx.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('114: mute/stop silences already-scheduled music (gain 0), restart restores', () => {
  const gains = [];
  const ctx = {
    currentTime: 0, state: 'running', destination: {},
    createOscillator: () => ({ type: '', frequency: { value: 0 }, connect() {}, start() {}, stop() {} }),
    createGain: () => {
      const g = { gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} };
      gains.push(g);
      return g;
    },
    resume: async () => {},
  };
  const sfx = createSfx({ contextFactory: () => ctx, storage: null });
  assert.equal(sfx.startMusic('gali-dhun', 0.8), true);
  const musicGain = gains[1]; // gains[0] = master, gains[1] = music, rest = notes
  assert.ok(musicGain.gain.value > 0, 'music audible after start');
  sfx.setMuted(true);
  assert.equal(sfx.musicPlaying(), null);
  assert.equal(musicGain.gain.value, 0, 'mute zeroes music gain immediately');
  sfx.setMusicVolume(1);
  assert.equal(musicGain.gain.value, 0, 'volume slider cannot un-silence stopped music');
  sfx.setMuted(false);
  assert.equal(sfx.startMusic('gali-dhun', 0.8), true);
  assert.ok(musicGain.gain.value > 0, 'restart restores gain');
  sfx.stopMusic();
  assert.equal(musicGain.gain.value, 0, 'stop zeroes gain');
});

test('112: pilot-pack.html printable, zero external refs, safeguarding present', () => {
  const html = read('pilot-pack.html');
  assert.ok(!/https?:\/\//.test(html), 'no external URLs');
  assert.ok(!/<script/.test(html), 'no scripts needed to print');
  assert.match(html, /@media print/);
  assert.match(html, /guardian/);
  assert.match(html, /play-and-earn/);
  assert.match(html, /users 0|Users 0/);
});

test('111+113: phone guide + follow-up plan honest, no personal contacts', () => {
  const phone = read('docs/PHONE-CHECK-HINDI.md');
  assert.match(phone, /UNTESTED/);
  assert.match(phone, /verify\.html/);
  const plan = read('docs/FOLLOW-UP-TIMING-PLAN.md');
  assert.match(plan, /2027-01-04/);
  assert.ok(!/@gmail\.com/.test(phone + plan), 'no personal email in public docs');
});
