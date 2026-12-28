// Task 134: crash ke baad draft recovery banner — flag logic unit tests.
// Pichla session bina saaf band hue khatam (flag "open" + heartbeat) aur
// unsaved draft ho to agle open par banner; saaf exit par kabhi nahi.
// localStorage ki jagah Map adapter; heartbeat timers fake.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createDraftRecovery,
  decideRecovery,
  parseSessionFlag,
  parseDraft,
  draftRecoveryLabels,
  DRAFT_STORAGE_KEY,
  SESSION_FLAG_KEY,
} from '../src/draft-recovery.js';
import { createEmptyGame } from '../src/schema.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

function game(name = 'मेरा अधूरा गेम') {
  return createEmptyGame({ name, width: 20, height: 12 });
}

function fakeClock(start = 1_000_000) {
  let t = start;
  return { now: () => t, advance: (ms) => { t += ms; } };
}

function fakeTimers() {
  const timers = [];
  return {
    timers,
    setIntervalFn: (fn, ms) => { const h = { fn, ms, cleared: false }; timers.push(h); return h; },
    clearIntervalFn: (h) => { h.cleared = true; },
    tick: () => { for (const h of timers) if (!h.cleared) h.fn(); },
  };
}

function session(storage, clock, timers, sessionId) {
  return createDraftRecovery({
    storage,
    now: clock.now,
    sessionId,
    setIntervalFn: timers.setIntervalFn,
    clearIntervalFn: timers.clearIntervalFn,
  });
}

// ---------------------------------------------------------------- pure logic

test('decideRecovery: open flag + draft = banner; clean exit = kabhi nahi', () => {
  const draft = { game: game(), savedAt: 1, projectId: null };
  assert.deepEqual(
    decideRecovery({ flag: { state: 'open' }, draft }),
    { showBanner: true, reason: 'crash-draft' },
  );
  assert.deepEqual(
    decideRecovery({ flag: { state: 'clean' }, draft }),
    { showBanner: false, reason: 'clean-exit' },
  );
  assert.deepEqual(
    decideRecovery({ flag: { state: 'open' }, draft: null }),
    { showBanner: false, reason: 'no-draft' },
  );
  assert.deepEqual(
    decideRecovery({ flag: null, draft: null }),
    { showBanner: false, reason: 'no-draft' },
  );
  // Flag kharab/hata hua par draft bacha hai: kaam bachao, banner dikhao.
  assert.equal(decideRecovery({ flag: null, draft }).showBanner, true);
});

test('parseSessionFlag / parseDraft: kharab data par null, throw kabhi nahi', () => {
  for (const raw of [null, undefined, '', 'not json', '[]', '42', '{"state":"weird"}']) {
    assert.equal(parseSessionFlag(raw), null, String(raw));
  }
  const flag = parseSessionFlag(JSON.stringify({
    state: 'open', sessionId: 's-1', startedAt: 10, heartbeatAt: 20, endedAt: null,
  }));
  assert.deepEqual(flag, {
    state: 'open', sessionId: 's-1', startedAt: 10, heartbeatAt: 20, endedAt: null,
  });
  for (const raw of [null, '', 'not json', '{"game":{"name":1}}', '{"game":null}']) {
    assert.equal(parseDraft(raw), null, String(raw));
  }
  const draft = parseDraft(JSON.stringify({ game: game(), savedAt: 5, projectId: 'p-1' }));
  assert.equal(draft.game.name, 'मेरा अधूरा गेम');
  assert.equal(draft.projectId, 'p-1');
  assert.equal(draft.savedAt, 5);
});

// ------------------------------------------------------------- session flow

test('crash: open flag + draft ke baad agla open banner dikhata hai, draft sahi milta hai', () => {
  const storage = new Map();
  const clock = fakeClock();
  const timers = fakeTimers();

  const first = session(storage, clock, timers, 's-first');
  assert.equal(first.begin().showBanner, false, 'pehla open: banner nahi');
  assert.equal(first.noteDraft(game(), { projectId: 'p-9' }), true);
  clock.advance(5000);
  timers.tick(); // heartbeat
  const flag = parseSessionFlag(storage.get(SESSION_FLAG_KEY));
  assert.equal(flag.state, 'open');
  assert.equal(flag.heartbeatAt, 1_005_000);
  // Crash: markCleanExit kabhi nahi chala.
  first.stop();

  const second = session(storage, clock, fakeTimers(), 's-second');
  const candidate = second.begin();
  assert.equal(candidate.showBanner, true);
  assert.equal(candidate.reason, 'crash-draft');
  assert.equal(candidate.draft.game.name, 'मेरा अधूरा गेम');
  assert.equal(candidate.draft.projectId, 'p-9');
  assert.equal(candidate.previousHeartbeatAt, 1_005_000);
  second.stop();
});

test('saaf exit: banner nahi aata aur purana draft hata diya jaata hai', () => {
  const storage = new Map();
  const clock = fakeClock();

  const first = session(storage, clock, fakeTimers(), 's-first');
  first.begin();
  first.noteDraft(game());
  assert.equal(first.markCleanExit({ hasUnsaved: false }), true);
  assert.equal(parseSessionFlag(storage.get(SESSION_FLAG_KEY)).state, 'clean');

  const second = session(storage, clock, fakeTimers(), 's-second');
  const candidate = second.begin();
  assert.equal(candidate.showBanner, false);
  assert.equal(candidate.reason, 'clean-exit');
  assert.equal(storage.has(DRAFT_STORAGE_KEY), false, 'stale draft saaf');

  // Uske baad crash ho (koi naya edit nahi) to purana draft wapas nahi aata.
  second.stop();
  const third = session(storage, clock, fakeTimers(), 's-third');
  assert.equal(third.begin().showBanner, false);
  third.stop();
});

test('band hote waqt unsaved ho to saaf-exit nishan nahi lagta, banner aata hai', () => {
  const storage = new Map();
  const clock = fakeClock();

  const first = session(storage, clock, fakeTimers(), 's-first');
  first.begin();
  first.noteDraft(game());
  assert.equal(first.markCleanExit({ hasUnsaved: true }), false);
  assert.equal(parseSessionFlag(storage.get(SESSION_FLAG_KEY)).state, 'open');

  const second = session(storage, clock, fakeTimers(), 's-second');
  assert.equal(second.begin().showBanner, true);
  second.stop();
});

test('banner par phir crash: draft rehta hai, agle open par banner phir aata hai', () => {
  const storage = new Map();
  const clock = fakeClock();

  const first = session(storage, clock, fakeTimers(), 's-first');
  first.begin();
  first.noteDraft(game());
  first.stop(); // crash

  const second = session(storage, clock, fakeTimers(), 's-second');
  assert.equal(second.begin().showBanner, true);
  second.stop(); // maker ke jawab se pehle phir crash

  const third = session(storage, clock, fakeTimers(), 's-third');
  const candidate = third.begin();
  assert.equal(candidate.showBanner, true);
  assert.equal(candidate.draft.game.name, 'मेरा अधूरा गेम');
  third.stop();
});

test('chhod do: draft hat jaata hai, agle crash par banner nahi', () => {
  const storage = new Map();
  const clock = fakeClock();

  const first = session(storage, clock, fakeTimers(), 's-first');
  first.begin();
  first.noteDraft(game());
  first.stop();

  const second = session(storage, clock, fakeTimers(), 's-second');
  assert.equal(second.begin().showBanner, true);
  second.discardDraft();
  assert.equal(storage.has(DRAFT_STORAGE_KEY), false);
  second.stop(); // crash, par draft gaya

  const third = session(storage, clock, fakeTimers(), 's-third');
  assert.equal(third.begin().showBanner, false);
  third.stop();
});

test('koi edit nahi + crash: draft hi nahi, banner nahi', () => {
  const storage = new Map();
  const clock = fakeClock();
  const first = session(storage, clock, fakeTimers(), 's-first');
  first.begin();
  first.stop();
  const second = session(storage, clock, fakeTimers(), 's-second');
  const candidate = second.begin();
  assert.equal(candidate.showBanner, false);
  assert.equal(candidate.reason, 'no-draft');
  second.stop();
});

test('kharab draft: banner nahi, kharab copy saaf ho jaati hai', () => {
  const storage = new Map([
    [SESSION_FLAG_KEY, JSON.stringify({ state: 'open', sessionId: 's-old', heartbeatAt: 1 })],
    [DRAFT_STORAGE_KEY, '{"game":{"name":123}}'],
  ]);
  const clock = fakeClock();
  const s = session(storage, clock, fakeTimers(), 's-new');
  assert.equal(s.begin().showBanner, false);
  assert.equal(storage.has(DRAFT_STORAGE_KEY), false);
  s.stop();
});

test('noteDraft: invalid game nahi likhta; sahi game projectId ke saath likhta hai', () => {
  const storage = new Map();
  const clock = fakeClock();
  const s = session(storage, clock, fakeTimers(), 's-1');
  s.begin();
  assert.equal(s.noteDraft({ name: 1 }), false);
  assert.equal(s.noteDraft(null), false);
  assert.equal(storage.has(DRAFT_STORAGE_KEY), false);
  assert.equal(s.noteDraft(game('दूसरा गेम')), true);
  assert.equal(s.readDraft().game.name, 'दूसरा गेम');
  assert.equal(s.readDraft().projectId, null);
  s.stop();
});

test('heartbeat doosre tab ke flag par nahi likhta; saaf exit bhi nahi', () => {
  const storage = new Map();
  const clock = fakeClock();
  const timers = fakeTimers();
  const first = session(storage, clock, timers, 's-first');
  first.begin();
  const second = session(storage, clock, fakeTimers(), 's-second');
  second.begin(); // doosra tab flag ka malik
  clock.advance(5000);
  timers.tick(); // pehle tab ka heartbeat
  assert.equal(parseSessionFlag(storage.get(SESSION_FLAG_KEY)).sessionId, 's-second');
  assert.equal(first.markCleanExit({ hasUnsaved: false }), false);
  assert.equal(parseSessionFlag(storage.get(SESSION_FLAG_KEY)).state, 'open');
  first.stop();
  second.stop();
});

test('storage band/quota: sab chup-chaap false/null, throw kabhi nahi', () => {
  const broken = {
    getItem() { throw new Error('denied'); },
    setItem() { throw new Error('quota'); },
    removeItem() { throw new Error('denied'); },
  };
  const clock = fakeClock();
  const s = session(broken, clock, fakeTimers(), 's-1');
  assert.equal(s.begin().showBanner, false);
  assert.equal(s.noteDraft(game()), false);
  assert.equal(s.readDraft(), null);
  assert.equal(s.markCleanExit({ hasUnsaved: false }), false);
  s.discardDraft();
  const none = createDraftRecovery({ storage: null, now: clock.now });
  assert.equal(none.begin().showBanner, false);
  none.stop();
});

test('banner labels: Hindi pehle, dono options har bhasha mein', () => {
  const hi = draftRecoveryLabels('hi');
  assert.match(hi.message('मेरा गेम'), /अचानक बंद/);
  assert.match(hi.message('मेरा गेम'), /मेरा गेम/);
  assert.match(hi.restore, /वापस लाओ/);
  assert.match(hi.discard, /छोड़ दो/);
  for (const lang of ['hi', 'en', 'hinglish']) {
    const labels = draftRecoveryLabels(lang);
    for (const key of ['restore', 'discard', 'restored', 'discarded', 'aria']) {
      assert.ok(labels[key]?.trim(), `${lang}.${key}`);
    }
    assert.ok(labels.message('X').includes('X'), `${lang}.message naam dikhaye`);
  }
  assert.doesNotMatch(draftRecoveryLabels('hinglish').message('X'), /[ऀ-ॿ]/);
  assert.equal(draftRecoveryLabels('xx'), hi, 'anjaan bhasha = Hindi');
});

// ------------------------------------------------------------------ wiring

test('wiring: index mein banner, app mein begin/noteDraft/pagehide/dono options', () => {
  const html = read('index.html');
  assert.match(html, /id="draft-banner"[^>]*hidden/);
  const app = read('src/app.js');
  assert.match(app, /createDraftRecovery/);
  assert.match(app, /recovery\.begin\(\)/);
  assert.match(app, /recovery\.noteDraft\(editor\.game/);
  assert.match(app, /addEventListener\('pagehide'/);
  assert.match(app, /markCleanExit\(\{ hasUnsaved/);
  assert.match(app, /recovery\.discardDraft\(\)/);
  // Wapas lao: draft editor mein + autosave (projectId ke saath, duplicate nahi).
  assert.match(app, /adoptGame\(draft\.game, draft\.projectId/); // Wave 25: id+history reset ke saath
  assert.match(app, /queueAutosave\(draft\.projectId/);
  const sw = read('sw.js');
  assert.ok(sw.includes("'./src/draft-recovery.js'"), 'sw precache mein draft-recovery');
});
