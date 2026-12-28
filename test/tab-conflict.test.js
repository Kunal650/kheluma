// Task 144: do tab mein ek hi project khula ho to warning.
// BroadcastChannel ki jagah fake hub (message doosre tab ko turant),
// localStorage ki jagah shared Map + fake storage event, ghadi aur
// heartbeat timer fake — asli browser bina pure logic jaanchi jaati hai.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createTabConflict,
  parseTabMessage,
  isConflictingPeer,
  tabConflictLabels,
  tabConflictWarning,
  applyTabConflictWarning,
  TAB_CONFLICT_LABELS,
  TAB_PRESENCE_KEY,
  TAB_HEARTBEAT_MS,
  TAB_STALE_MS,
} from '../src/tab-conflict.js';

function fakeClock(start = 1_000_000) {
  let t = start;
  return { now: () => t, advance: (ms) => { t += ms; } };
}

function fakeTimers() {
  const timers = [];
  return {
    setIntervalFn: (fn, ms) => { const h = { fn, ms, cleared: false }; timers.push(h); return h; },
    clearIntervalFn: (h) => { h.cleared = true; },
    tick: () => { for (const h of [...timers]) if (!h.cleared) h.fn(); },
  };
}

// BroadcastChannel hub: postMessage baaki sab channel ko {data} deta
// hai, khud ko nahi (asli BroadcastChannel jaisa).
function fakeHub() {
  const channels = new Set();
  return {
    endpoint() {
      const listeners = new Set();
      const chan = {
        postMessage(data) {
          for (const other of channels) {
            if (other === chan) continue;
            for (const fn of [...other._listeners]) fn({ data });
          }
        },
        addEventListener(type, fn) { if (type === 'message') listeners.add(fn); },
        removeEventListener(type, fn) { if (type === 'message') listeners.delete(fn); },
        _listeners: listeners,
      };
      channels.add(chan);
      return chan;
    },
  };
}

// Shared localStorage: ek tab likhe to doosre tab ko storage event
// jaata hai, likhne wale ko nahi (asli browser jaisa).
function fakeStorageWorld() {
  const backing = new Map();
  const targets = new Set();
  return {
    backing,
    tab() {
      const listeners = new Set();
      const target = {
        addEventListener(type, fn) { if (type === 'storage') listeners.add(fn); },
        removeEventListener(type, fn) { if (type === 'storage') listeners.delete(fn); },
        _listeners: listeners,
      };
      targets.add(target);
      const storage = {
        getItem: (k) => (backing.has(k) ? backing.get(k) : null),
        setItem(k, v) {
          const oldValue = backing.has(k) ? backing.get(k) : null;
          backing.set(k, String(v));
          for (const other of targets) {
            if (other === target) continue;
            for (const fn of [...other._listeners]) {
              fn({ key: k, oldValue, newValue: String(v) });
            }
          }
        },
        removeItem(k) {
          backing.delete(k);
          for (const other of targets) {
            if (other === target) continue;
            for (const fn of [...other._listeners]) fn({ key: k, newValue: null });
          }
        },
      };
      return { storage, storageEvents: target };
    },
  };
}

function makeTab(clock, opts = {}) {
  const timers = fakeTimers();
  const changes = [];
  const tabs = createTabConflict({
    channel: null,
    storage: null,
    storageEvents: null,
    now: clock.now,
    setIntervalFn: timers.setIntervalFn,
    clearIntervalFn: timers.clearIntervalFn,
    onConflictChange: (state) => changes.push(state),
    ...opts,
  });
  return { tabs, timers, changes };
}

// ------------------------------------------------------------------ strings

test('labels: hi/en/hinglish ek jaise key, Hindi default, naam aata hai', () => {
  const keySets = Object.values(TAB_CONFLICT_LABELS).map((l) => Object.keys(l).sort());
  assert.deepEqual(keySets[0], keySets[1]);
  assert.deepEqual(keySets[0], keySets[2]);
  assert.match(tabConflictWarning('hi', 'बारिश वाली गली'), /दूसरे टैब/);
  assert.match(tabConflictWarning('hi', 'बारिश वाली गली'), /बारिश वाली गली/);
  assert.match(tabConflictWarning('hi'), /एक टैब बंद कर दो/);
  assert.match(tabConflictWarning('en', 'My Game'), /another tab/);
  assert.match(tabConflictWarning('hinglish'), /doosre tab/);
  // Unknown lang = Hindi; khaali naam = bina naam wala text.
  assert.equal(tabConflictLabels('xx'), TAB_CONFLICT_LABELS.hi);
  assert.equal(tabConflictWarning('hi', '  '), tabConflictWarning('hi'));
  // Backend ka naam maker ko kabhi nahi dikhta (save-indicator F14 jaisa).
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.doesNotMatch(tabConflictWarning(lang, 'x'), /indexeddb|localstorage|broadcastchannel/i);
  }
});

// --------------------------------------------------------------- pure logic

test('parseTabMessage: sahi shape pass, kharab data null, throw kabhi nahi', () => {
  assert.deepEqual(
    parseTabMessage({ v: 1, type: 'hello', tabId: 't-1', projectId: 'p-1', at: 5 }),
    { type: 'hello', tabId: 't-1', projectId: 'p-1', at: 5 },
  );
  assert.equal(parseTabMessage(JSON.stringify(
    { v: 1, type: 'ping', tabId: 't-1', projectId: null, at: 5 })).projectId, null);
  for (const raw of [
    null, undefined, '', 'not json', '[]', 42, {},
    { v: 2, type: 'hello', tabId: 't-1' },
    { v: 1, type: 'namaste', tabId: 't-1' },
    { v: 1, type: 'hello' },
    { v: 1, type: 'hello', tabId: '' },
    { v: 1, type: 'hello', tabId: 'x'.repeat(300) },
  ]) {
    assert.equal(parseTabMessage(raw), null, String(raw));
  }
  // Bahut lamba projectId null ho jaata hai, message phir bhi padha jaata hai.
  assert.equal(parseTabMessage(
    { v: 1, type: 'ping', tabId: 't-1', projectId: 'x'.repeat(300), at: 1 }).projectId, null);
});

test('isConflictingPeer: wahi project + taaza peer hi takraav hai', () => {
  const base = { ownTabId: 'me', projectId: 'p-1', nowMs: 20_000, staleMs: TAB_STALE_MS };
  const peer = { tabId: 'other', projectId: 'p-1', lastSeenAt: 19_000 };
  assert.equal(isConflictingPeer(peer, base), true);
  assert.equal(isConflictingPeer({ ...peer, tabId: 'me' }, base), false);
  assert.equal(isConflictingPeer({ ...peer, projectId: 'p-2' }, base), false);
  assert.equal(isConflictingPeer({ ...peer, projectId: null }, base), false);
  assert.equal(isConflictingPeer(peer, { ...base, projectId: null }), false);
  assert.equal(isConflictingPeer({ ...peer, lastSeenAt: 9_000 }, base), false); // stale
  assert.equal(isConflictingPeer(null, base), false);
});

// ------------------------------------------------------------- BroadcastChannel

test('do tab, ek project (BroadcastChannel): dono ko warning, callback ek baar', () => {
  const clock = fakeClock();
  const hub = fakeHub();
  const a = makeTab(clock, { channel: hub.endpoint(), tabId: 'tab-a', projectId: 'p-1' });
  const b = makeTab(clock, { channel: hub.endpoint(), tabId: 'tab-b' });
  a.tabs.start();
  assert.equal(a.tabs.conflict, false);
  // B baad mein khula: hello par A ko pata, A ke "here" jawaab par B ko —
  // heartbeat ka intezaar kisi ko nahi.
  b.tabs.start({ projectId: 'p-1' });
  assert.equal(a.tabs.conflict, true);
  assert.equal(b.tabs.conflict, true);
  assert.deepEqual(a.tabs.state().peers, ['tab-b']);
  assert.deepEqual(b.tabs.state().peers, ['tab-a']);
  assert.equal(a.changes.length, 1);
  assert.equal(b.changes.length, 1);
  assert.equal(a.changes[0].conflict, true);
  // Heartbeat ping baar-baar aaye to bhi callback dobara nahi.
  for (let i = 0; i < 3; i++) {
    clock.advance(TAB_HEARTBEAT_MS);
    a.timers.tick();
    b.timers.tick();
  }
  assert.equal(a.tabs.conflict, true);
  assert.equal(a.changes.length, 1);
  assert.equal(b.changes.length, 1);
});

test('alag project ya unsaved (null) project: koi warning nahi', () => {
  const clock = fakeClock();
  const hub = fakeHub();
  const a = makeTab(clock, { channel: hub.endpoint(), tabId: 'tab-a', projectId: 'p-1' });
  const b = makeTab(clock, { channel: hub.endpoint(), tabId: 'tab-b', projectId: 'p-2' });
  const c = makeTab(clock, { channel: hub.endpoint(), tabId: 'tab-c' }); // demo, unsaved
  a.tabs.start();
  b.tabs.start();
  c.tabs.start();
  clock.advance(TAB_HEARTBEAT_MS);
  a.timers.tick(); b.timers.tick(); c.timers.tick();
  assert.equal(a.tabs.conflict, false);
  assert.equal(b.tabs.conflict, false);
  assert.equal(c.tabs.conflict, false);
  assert.equal(a.changes.length + b.changes.length + c.changes.length, 0);
  // C ka pehla save hua aur wahi project mila jo A mein khula hai:
  // setProject par turant takraav.
  c.tabs.setProject('p-1');
  assert.equal(c.tabs.conflict, true);
  assert.equal(a.tabs.conflict, true);
  assert.equal(b.tabs.conflict, false);
});

test('project badalna: leave se warning turant hati, wapas aane par phir', () => {
  const clock = fakeClock();
  const hub = fakeHub();
  const a = makeTab(clock, { channel: hub.endpoint(), tabId: 'tab-a', projectId: 'p-1' });
  const b = makeTab(clock, { channel: hub.endpoint(), tabId: 'tab-b', projectId: 'p-1' });
  a.tabs.start();
  b.tabs.start();
  assert.equal(a.tabs.conflict, true);
  b.tabs.setProject('p-2'); // B doosra game khol liya
  assert.equal(b.tabs.conflict, false);
  assert.equal(a.tabs.conflict, false); // stale intezaar nahi, leave mila
  b.tabs.setProject(null); // naya unsaved game
  assert.equal(a.tabs.conflict, false);
  b.tabs.setProject('p-1'); // wapas wahi game
  assert.equal(b.tabs.conflict, true);
  assert.equal(a.tabs.conflict, true);
  assert.deepEqual(a.changes.map((s) => s.conflict), [true, false, true]);
  assert.deepEqual(b.changes.map((s) => s.conflict), [true, false, true]);
});

test('tab band (stop/bye): doosre ki warning turant hati; dobara start chalta hai', () => {
  const clock = fakeClock();
  const hub = fakeHub();
  const a = makeTab(clock, { channel: hub.endpoint(), tabId: 'tab-a', projectId: 'p-1' });
  const b = makeTab(clock, { channel: hub.endpoint(), tabId: 'tab-b', projectId: 'p-1' });
  a.tabs.start();
  b.tabs.start();
  assert.equal(a.tabs.conflict, true);
  b.tabs.stop();
  assert.equal(a.tabs.conflict, false);
  assert.equal(b.tabs.conflict, false);
  b.tabs.stop(); // dobara stop: kuch nahi, throw nahi
  b.tabs.start(); // bfcache se wapas jaisa
  assert.equal(a.tabs.conflict, true);
  assert.equal(b.tabs.conflict, true);
});

test('peer crash (bye nahi): staleMs ke baad warning khud hati', () => {
  const clock = fakeClock();
  const hub = fakeHub();
  const a = makeTab(clock, { channel: hub.endpoint(), tabId: 'tab-a', projectId: 'p-1' });
  const b = makeTab(clock, { channel: hub.endpoint(), tabId: 'tab-b', projectId: 'p-1' });
  a.tabs.start();
  b.tabs.start();
  assert.equal(a.tabs.conflict, true);
  // B chup ho gaya (crash): uska heartbeat kabhi nahi chalta.
  clock.advance(TAB_STALE_MS - 1);
  a.timers.tick();
  assert.equal(a.tabs.conflict, true); // abhi stale nahi
  clock.advance(2);
  a.timers.tick();
  assert.equal(a.tabs.conflict, false);
  assert.deepEqual(a.changes.map((s) => s.conflict), [true, false]);
});

test('apna message aur kharab message ignore hota hai', () => {
  const clock = fakeClock();
  const hub = fakeHub();
  const a = makeTab(clock, { channel: hub.endpoint(), tabId: 'tab-a', projectId: 'p-1' });
  const raw = hub.endpoint();
  a.tabs.start();
  raw.postMessage({ v: 1, type: 'hello', tabId: 'tab-a', projectId: 'p-1', at: clock.now() });
  raw.postMessage(null);
  raw.postMessage('namaste');
  raw.postMessage({ v: 1, type: 'hello', projectId: 'p-1' });
  raw.postMessage({ v: 9, type: 'hello', tabId: 'tab-x', projectId: 'p-1', at: 1 });
  assert.equal(a.tabs.conflict, false);
  assert.equal(a.changes.length, 0);
});

// ------------------------------------------------------- localStorage heartbeat

test('BroadcastChannel nahi: localStorage presence + storage event se pakad', () => {
  const clock = fakeClock();
  const world = fakeStorageWorld();
  const a = makeTab(clock, { tabId: 'tab-a', projectId: 'p-1', ...world.tab() });
  const b = makeTab(clock, { tabId: 'tab-b', projectId: 'p-1', ...world.tab() });
  a.tabs.start();
  assert.equal(a.tabs.conflict, false);
  // B start par A ki presence key padhta hai: B ko turant warning.
  // B apni presence likhta hai, storage event se A ko bhi warning.
  b.tabs.start();
  assert.equal(b.tabs.conflict, true);
  assert.equal(a.tabs.conflict, true);
  // Heartbeat par bhi sthir: koi flip-flop callback nahi.
  for (let i = 0; i < 3; i++) {
    clock.advance(TAB_HEARTBEAT_MS);
    a.timers.tick();
    b.timers.tick();
  }
  assert.equal(a.tabs.conflict, true);
  assert.equal(b.tabs.conflict, true);
  assert.equal(a.changes.length, 1);
  assert.equal(b.changes.length, 1);
});

test('storage event na mile to heartbeat-padhaai se pakad (ek heartbeat der)', () => {
  const clock = fakeClock();
  const world = fakeStorageWorld();
  const aSide = world.tab();
  const bSide = world.tab();
  const a = makeTab(clock, {
    tabId: 'tab-a', projectId: 'p-1', storage: aSide.storage, storageEvents: null,
  });
  const b = makeTab(clock, {
    tabId: 'tab-b', projectId: 'p-1', storage: bSide.storage, storageEvents: null,
  });
  a.tabs.start();
  b.tabs.start();
  assert.equal(b.tabs.conflict, true); // start par key padhi
  assert.equal(a.tabs.conflict, false); // A ko abhi khabar nahi
  clock.advance(TAB_HEARTBEAT_MS);
  a.timers.tick(); // heartbeat par key padhi
  assert.equal(a.tabs.conflict, true);
});

test('storage: alag project par warning nahi; purana presence nishan ignore', () => {
  const clock = fakeClock();
  const world = fakeStorageWorld();
  // Band ho chuke tab ka purana nishan pehle se pada hai.
  world.backing.set(TAB_PRESENCE_KEY, JSON.stringify({
    v: 1, type: 'ping', tabId: 'tab-gaya', projectId: 'p-1',
    at: clock.now() - TAB_STALE_MS - 1000,
  }));
  const a = makeTab(clock, { tabId: 'tab-a', projectId: 'p-1', ...world.tab() });
  a.tabs.start();
  assert.equal(a.tabs.conflict, false);
  const b = makeTab(clock, { tabId: 'tab-b', projectId: 'p-2', ...world.tab() });
  b.tabs.start();
  clock.advance(TAB_HEARTBEAT_MS);
  a.timers.tick();
  b.timers.tick();
  assert.equal(a.tabs.conflict, false);
  assert.equal(b.tabs.conflict, false);
  // Kharab presence value bhi ignore, throw nahi.
  world.backing.set(TAB_PRESENCE_KEY, 'kharab{{{');
  clock.advance(TAB_HEARTBEAT_MS);
  a.timers.tick();
  assert.equal(a.tabs.conflict, false);
});

test('stop par presence key sirf apni ho tabhi hatti hai', () => {
  const clock = fakeClock();
  const world = fakeStorageWorld();
  const hub = fakeHub();
  const a = makeTab(clock, {
    channel: hub.endpoint(), tabId: 'tab-a', projectId: 'p-1', ...world.tab(),
  });
  const b = makeTab(clock, {
    channel: hub.endpoint(), tabId: 'tab-b', projectId: 'p-1', ...world.tab(),
  });
  a.tabs.start();
  b.tabs.start(); // presence key par ab B ka naam hai
  assert.equal(JSON.parse(world.backing.get(TAB_PRESENCE_KEY)).tabId, 'tab-b');
  a.tabs.stop(); // A band: B ka nishan nahi mitna chahiye
  assert.equal(JSON.parse(world.backing.get(TAB_PRESENCE_KEY)).tabId, 'tab-b');
  assert.equal(b.tabs.conflict, false); // A ka bye mil gaya
  b.tabs.stop(); // B band: apna nishan hat gaya
  assert.equal(world.backing.has(TAB_PRESENCE_KEY), false);
});

test('heartbeat presence payload: tabId/projectId/at sahi likha jaata hai', () => {
  const clock = fakeClock();
  const world = fakeStorageWorld();
  const a = makeTab(clock, { tabId: 'tab-a', projectId: 'p-9', ...world.tab() });
  a.tabs.start();
  clock.advance(1234);
  a.tabs.ping();
  const stored = JSON.parse(world.backing.get(TAB_PRESENCE_KEY));
  assert.deepEqual(stored, {
    v: 1, type: 'ping', tabId: 'tab-a', projectId: 'p-9', at: clock.now(),
  });
  // Unsaved project par presence nahi likhi jaati (key nahi kuchli jaati).
  a.tabs.setProject(null);
  clock.advance(1234);
  a.tabs.ping();
  assert.equal(JSON.parse(world.backing.get(TAB_PRESENCE_KEY)).at, clock.now() - 1234);
});

// ------------------------------------------------------------------ majbooti

test('channel/storage throw kare to bhi editor nahi rukta', () => {
  const clock = fakeClock();
  const badChannel = {
    postMessage() { throw new Error('band'); },
    addEventListener() { throw new Error('band'); },
    removeEventListener() { throw new Error('band'); },
  };
  const badStorage = {
    getItem() { throw new Error('quota'); },
    setItem() { throw new Error('quota'); },
    removeItem() { throw new Error('quota'); },
  };
  const a = makeTab(clock, {
    channel: badChannel, storage: badStorage, tabId: 'tab-a', projectId: 'p-1',
    onConflictChange() { throw new Error('banner fail'); },
  });
  a.tabs.start();
  a.tabs.setProject('p-2');
  a.tabs.ping();
  a.timers.tick();
  a.tabs.stop();
  assert.equal(a.tabs.conflict, false);
});

test('channel bhi nahi storage bhi nahi: chup-chaap band, conflict kabhi nahi', () => {
  const clock = fakeClock();
  const a = makeTab(clock, { tabId: 'tab-a', projectId: 'p-1' });
  a.tabs.start();
  a.tabs.setProject('p-1');
  a.timers.tick();
  assert.equal(a.tabs.conflict, false);
  assert.deepEqual(a.tabs.state(), {
    conflict: false, projectId: 'p-1', peerCount: 0, peers: [],
  });
  a.tabs.stop();
});

test('setProject start se pehle: yaad rehta hai, start par hello jaata hai', () => {
  const clock = fakeClock();
  const hub = fakeHub();
  const a = makeTab(clock, { channel: hub.endpoint(), tabId: 'tab-a', projectId: 'p-1' });
  const b = makeTab(clock, { channel: hub.endpoint(), tabId: 'tab-b' });
  a.tabs.start();
  b.tabs.setProject('p-1');
  assert.equal(a.tabs.conflict, false); // B abhi start nahi hua
  b.tabs.start();
  assert.equal(a.tabs.conflict, true);
  assert.equal(b.tabs.conflict, true);
});

// ------------------------------------------------------------------ banner

test('applyTabConflictWarning: dikhao/chhupao, aria, element na ho to null', () => {
  const el = {
    hidden: true, textContent: '', attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; },
  };
  const shown = applyTabConflictWarning(el, { conflict: true }, 'hi', 'मेरा गेम');
  assert.equal(el.hidden, false);
  assert.match(el.textContent, /मेरा गेम/);
  assert.match(el.textContent, /दूसरे टैब/);
  assert.equal(el.attrs['aria-live'], 'polite');
  assert.equal(shown.conflict, true);
  applyTabConflictWarning(el, { conflict: false }, 'hi', 'मेरा गेम');
  assert.equal(el.hidden, true);
  assert.equal(el.textContent, '');
  applyTabConflictWarning(el, true, 'hinglish');
  assert.match(el.textContent, /doosre tab/);
  assert.equal(applyTabConflictWarning(null, true, 'hi'), null);
});
