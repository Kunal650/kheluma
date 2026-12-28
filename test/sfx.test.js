// Task 28 tests: synth SFX against a fake AudioContext. This proves the
// scheduling/envelope/mute logic; it does NOT prove how it sounds on a
// real phone speaker (that needs a human ear on a real device).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createSfx,
  SOUND_RECIPES,
  SOUND_NAMES,
  EVENT_TO_SOUND,
  soundForEvent,
  MAX_VOLUME,
  MUTE_STORAGE_KEY,
} from '../src/sfx.js';
import { RULE_SOUNDS } from '../src/rules.js';

// Minimal fake AudioContext recording every node and param call.
function fakeContext() {
  const ctx = {
    currentTime: 1.5,
    state: 'running',
    destination: { kind: 'destination' },
    oscillators: [],
    gains: [],
    resumeCalls: 0,
    resume() { ctx.resumeCalls += 1; ctx.state = 'running'; return Promise.resolve(); },
    createOscillator() {
      const osc = {
        kind: 'oscillator', type: null, connectedTo: null,
        startedAt: null, stoppedAt: null,
        frequency: param(),
        connect(node) { osc.connectedTo = node; },
        start(t) { osc.startedAt = t; },
        stop(t) { osc.stoppedAt = t; },
      };
      ctx.oscillators.push(osc);
      return osc;
    },
    createGain() {
      const node = {
        kind: 'gain', connectedTo: null, gain: param(),
        connect(target) { node.connectedTo = target; },
      };
      ctx.gains.push(node);
      return node;
    },
  };
  function param() {
    return {
      value: 0,
      calls: [],
      setValueAtTime(v, t) { this.calls.push(['set', v, t]); this.value = v; },
      exponentialRampToValueAtTime(v, t) { this.calls.push(['exp', v, t]); },
      linearRampToValueAtTime(v, t) { this.calls.push(['lin', v, t]); },
    };
  }
  return ctx;
}

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

test('recipes: rule sounds plus hurt/checkpoint/switch/key/stomp, all valid notes', () => {
  for (const name of RULE_SOUNDS) assert.ok(SOUND_RECIPES[name], `missing ${name}`);
  for (const name of ['hurt', 'checkpoint', 'switch', 'key', 'stomp']) {
    assert.ok(SOUND_RECIPES[name], `missing ${name}`);
  }
  for (const [name, notes] of Object.entries(SOUND_RECIPES)) {
    assert.ok(notes.length >= 1, name);
    for (const n of notes) {
      assert.ok(n.freq > 0 && n.dur > 0 && n.at >= 0, `${name} note timing/freq`);
      assert.ok(n.gain > 0 && n.gain <= 1, `${name} gain within master`);
      assert.ok(['sine', 'square', 'triangle', 'sawtooth'].includes(n.type), name);
      if (n.freqEnd !== undefined) assert.ok(n.freqEnd > 0, name);
    }
  }
  assert.deepEqual([...SOUND_NAMES].sort(), Object.keys(SOUND_RECIPES).sort());
});

test('event map covers sim events and stays silent for respawn/unknown', () => {
  assert.equal(soundForEvent('coin'), 'coin');
  assert.equal(soundForEvent('doorOpen'), 'door');
  assert.equal(soundForEvent('enemyStomp'), 'stomp');
  assert.equal(soundForEvent('hurt'), 'hurt');
  assert.equal(soundForEvent('win'), 'win');
  assert.equal(soundForEvent('lose'), 'lose');
  assert.equal(soundForEvent('respawn'), null);
  assert.equal(soundForEvent('nonsense'), null);
  for (const name of Object.values(EVENT_TO_SOUND)) assert.ok(SOUND_RECIPES[name]);
});

test('context is lazy: not created until first play/unlock', () => {
  let created = 0;
  const sfx = createSfx({
    contextFactory: () => { created += 1; return fakeContext(); },
    storage: fakeStorage(),
  });
  assert.equal(created, 0);
  assert.equal(sfx.play('tap'), true);
  assert.equal(created, 1);
  assert.equal(sfx.play('coin'), true);
  assert.equal(created, 1, 'context reused');
});

test('each sound creates one oscillator + gain envelope per recipe note', () => {
  for (const name of SOUND_NAMES) {
    const ctx = fakeContext();
    const sfx = createSfx({ contextFactory: () => ctx, storage: fakeStorage() });
    assert.equal(sfx.play(name), true, name);
    const notes = SOUND_RECIPES[name];
    assert.equal(ctx.oscillators.length, notes.length, `${name} oscillator count`);
    // gains[0] is the master; one envelope gain per note after that.
    assert.equal(ctx.gains.length, notes.length + 1, `${name} gain count`);
    assert.equal(ctx.gains[0].connectedTo, ctx.destination, 'master -> destination');
    notes.forEach((note, i) => {
      const osc = ctx.oscillators[i];
      const env = ctx.gains[i + 1];
      assert.equal(osc.type, note.type, `${name}[${i}] wave`);
      assert.equal(osc.connectedTo, env, `${name}[${i}] osc -> envelope`);
      assert.equal(env.connectedTo, ctx.gains[0], `${name}[${i}] envelope -> master`);
      assert.equal(osc.startedAt, ctx.currentTime + note.at, `${name}[${i}] start`);
      assert.ok(osc.stoppedAt > osc.startedAt, `${name}[${i}] stop after start`);
      assert.deepEqual(osc.frequency.calls[0], ['set', note.freq, osc.startedAt]);
      if (note.freqEnd) {
        assert.equal(osc.frequency.calls[1][0], 'exp', `${name}[${i}] glide`);
        assert.equal(osc.frequency.calls[1][1], note.freqEnd);
      }
      // Envelope: starts near silence, peaks at recipe gain, decays.
      const calls = env.gain.calls;
      assert.equal(calls[0][0], 'set');
      assert.ok(calls[0][1] <= 0.001, `${name}[${i}] attack from silence`);
      assert.ok(calls.some((c) => c[0] === 'exp' && c[1] === note.gain),
        `${name}[${i}] peaks at recipe gain`);
      assert.equal(calls[calls.length - 1][1], 0.0001, `${name}[${i}] decays to silence`);
    });
  }
});

test('master volume is capped', () => {
  const ctx = fakeContext();
  const loud = createSfx({ contextFactory: () => ctx, storage: fakeStorage(), volume: 5 });
  assert.equal(loud.volume, MAX_VOLUME);
  loud.play('tap');
  assert.deepEqual(ctx.gains[0].gain.calls[0], ['set', MAX_VOLUME, ctx.currentTime]);

  const quiet = createSfx({ contextFactory: () => fakeContext(), storage: null, volume: 0.05 });
  assert.equal(quiet.volume, 0.05);
  const bad = createSfx({ contextFactory: () => fakeContext(), storage: null, volume: NaN });
  assert.ok(bad.volume > 0 && bad.volume <= MAX_VOLUME);
});

test('muted: play creates no context and no nodes; unmute restores sound', () => {
  let created = 0;
  const sfx = createSfx({
    contextFactory: () => { created += 1; return fakeContext(); },
    storage: fakeStorage(),
  });
  sfx.setMuted(true);
  assert.equal(sfx.isMuted(), true);
  assert.equal(sfx.play('coin'), false);
  assert.equal(sfx.unlock(), false);
  assert.equal(created, 0, 'muted play must not even create a context');
  sfx.setMuted(false);
  assert.equal(sfx.play('coin'), true);
  assert.equal(created, 1);
});

test('mute persists through injected storage and is read back', () => {
  const storage = fakeStorage();
  const a = createSfx({ contextFactory: () => fakeContext(), storage });
  assert.equal(a.isMuted(), false);
  a.setMuted(true);
  assert.equal(storage.map.get(MUTE_STORAGE_KEY), '1');
  const b = createSfx({ contextFactory: () => fakeContext(), storage });
  assert.equal(b.isMuted(), true, 'new instance reads persisted mute');
  b.setMuted(false);
  assert.equal(storage.map.get(MUTE_STORAGE_KEY), '0');
  // Map-like storage works too.
  const map = new Map([[MUTE_STORAGE_KEY, 'true']]);
  assert.equal(createSfx({ contextFactory: () => fakeContext(), storage: map }).isMuted(), true);
});

test('throwing storage never crashes create/setMuted', () => {
  const broken = {
    getItem() { throw new Error('denied'); },
    setItem() { throw new Error('denied'); },
  };
  const sfx = createSfx({ contextFactory: () => fakeContext(), storage: broken });
  assert.equal(sfx.isMuted(), false);
  assert.equal(sfx.setMuted(true), true);
  assert.equal(sfx.play('coin'), false);
});

test('unknown sound name is a no-op (no context, no nodes)', () => {
  let created = 0;
  const sfx = createSfx({
    contextFactory: () => { created += 1; return fakeContext(); },
    storage: fakeStorage(),
  });
  assert.equal(sfx.play('explosion'), false);
  assert.equal(sfx.play(undefined), false);
  assert.equal(sfx.play(''), false);
  assert.equal(created, 0);
});

test('absent AudioContext (Node default) never crashes', () => {
  const sfx = createSfx({ storage: null }); // no factory: Node has none
  assert.equal(sfx.play('coin'), false);
  assert.equal(sfx.unlock(), false);
  assert.equal(sfx.setMuted(true), true);
  assert.equal(sfx.isMuted(), true);
  assert.ok(sfx.names.includes('jump'));
});

test('factory returning null / throwing / garbage is a safe no-op', () => {
  for (const contextFactory of [() => null, () => { throw new Error('no'); }, () => ({})]) {
    const sfx = createSfx({ contextFactory, storage: null });
    assert.equal(sfx.play('win'), false);
    assert.equal(sfx.play('win'), false, 'repeated play still safe');
  }
});

test('suspended context is resumed on play and unlock', () => {
  const ctx = fakeContext();
  ctx.state = 'suspended';
  const sfx = createSfx({ contextFactory: () => ctx, storage: fakeStorage() });
  assert.equal(sfx.unlock(), true);
  assert.equal(ctx.resumeCalls, 1);
  assert.equal(ctx.oscillators.length, 0, 'unlock makes no sound');
  ctx.state = 'suspended';
  assert.equal(sfx.play('tap'), true);
  assert.equal(ctx.resumeCalls, 2);
});
