// Wave 26 Task 192: autosave dobara jaanch (Wave 25 ke 4 fix ke baad).
// Miley asal bug (sab pehle probe se confirm, ab FIXED):
//  A. Save chalte hue naya edit + flush = edit latka rehta tha
//     ("सेव हो गया" ke baad bhi aakhri edit save nahi).
//  B. adoptGame/reset save chalte hue ho to purani save ki id naye
//     game par lag jaati thi — Wave 25 overwrite race se wapas.
//  B2. Fail hui purani save reset ke baad pending bankar nayi id
//     par save ho jaati thi.
//  C. cancel() ke baad fail hui save pending bankar wapas aati thi.
//  D. Draft banner ka faisla baaki ho aur maker edit kar de to
//     crash draft overwrite ho jaata tha; "chhod do" naye kaam ka
//     draft bhi uda deta tha.
//  E. Bahut lambi projectId wala draft restore par BAD_ID se
//     pending-forever ho jaata tha.
//  F. reset() purana lastError saaf nahi karta tha — pagehide bina
//     wajah unsaved samajhta, banner bewajah aata tha.
//  G. schedule({id}) save chalte hue ho to completion id purani
//     kar deta tha, naya game purane project ko overwrite karta tha.
// Fake slow store / Map adapter — real phone/IndexedDB UNTESTED.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createProjectStore, createAutosaver } from '../src/storage.js';
import {
  createDraftRecovery, parseDraft, DRAFT_STORAGE_KEY, SESSION_FLAG_KEY,
} from '../src/draft-recovery.js';
import { createEmptyGame } from '../src/schema.js';

const g = (n) => createEmptyGame({ name: n, width: 20, height: 12 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const noTimers = { setIntervalFn: () => 1, clearIntervalFn: () => {} };
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

/** Dheema store: save flight mein rahe taaki race jaanch sakein. */
function slowStore(delay = 25) {
  const inner = createProjectStore();
  let failNext = false;
  return {
    inner,
    failNext() { failNext = true; },
    async saveProject(game, opts) {
      await sleep(delay);
      if (failNext) {
        failNext = false;
        const e = new Error('quota'); e.code = 'QUOTA_EXCEEDED'; throw e;
      }
      return inner.saveProject(game, opts);
    },
  };
}
const names = async (store) =>
  (await store.inner.listProjects()).map((p) => p.name).sort();

// ------------------------------------------------------------- A: chain
test('FIXED A: save chalte hue naya edit latakta nahi, flight ke baad khud save hota hai', async () => {
  const store = slowStore();
  const saver = createAutosaver(store, { delayMs: 800 });
  saver.schedule(g('edit-1'));
  const p1 = saver.flush(); // app queueAutosave pattern
  await sleep(5);
  saver.schedule(g('edit-2'));
  const p2 = saver.flush();
  await Promise.all([p1, p2]);
  assert.equal(saver.pending, false);
  assert.deepEqual(await names(store), ['edit-2']);
  assert.equal((await store.inner.loadProject(saver.id)).name, 'edit-2');
});

test('FIXED A2: quota fail ke baad chain wala naya edit phir koshish karta hai', async () => {
  const store = slowStore();
  const saver = createAutosaver(store, {});
  saver.schedule(g('edit-1'));
  store.failNext();
  const p1 = saver.flush().catch((e) => e.code);
  await sleep(5);
  saver.schedule(g('edit-2'));
  const r2 = await saver.flush(); // chain: fail ke baad naya edit save
  assert.equal(await p1, 'QUOTA_EXCEEDED');
  assert.equal(r2.name, 'edit-2');
  assert.equal(saver.pending, false);
  assert.equal(saver.lastError, null);
});

test('debounce timer save chalte hue fire ho to bhi naya edit save hota hai', async () => {
  const store = slowStore(30);
  const saver = createAutosaver(store, { delayMs: 10 });
  saver.schedule(g('edit-1'));
  const p1 = saver.flush();
  saver.schedule(g('edit-2')); // timer 10ms, flight 30ms
  await p1;
  await sleep(80);
  assert.equal(saver.pending, false);
  assert.deepEqual(await names(store), ['edit-2']);
});

// ------------------------------------------------- B/G: identity epoch
test('FIXED B: reset save chalte hue ho to purani save nayi id nahi bigaadti', async () => {
  const store = slowStore();
  const saver = createAutosaver(store, {});
  saver.schedule(g('Purana'));
  const p = saver.flush();
  await sleep(5);
  saver.reset('p-naya-project'); // adoptGame
  await p;
  assert.equal(saver.id, 'p-naya-project');
  saver.schedule(g('Naya Game Edit'));
  await saver.flush();
  assert.deepEqual(await names(store), ['Naya Game Edit', 'Purana']);
});

test('FIXED B2: fail hui purani save reset ke baad pending bankar wapas nahi aati', async () => {
  const store = slowStore();
  const saver = createAutosaver(store, {});
  saver.schedule(g('Purana Fail'));
  store.failNext();
  const p = saver.flush().catch((e) => e.code);
  await sleep(5);
  saver.reset('p-dusra');
  assert.equal(await p, 'QUOTA_EXCEEDED');
  assert.equal(saver.pending, false);
  assert.equal(saver.lastError, null, 'purana error naye game par nahi');
  assert.equal(await saver.flush(), null);
  assert.deepEqual(await names(store), []);
});

test('FIXED G: schedule({id}) save chalte hue — naya game apne project mein jaata hai', async () => {
  const store = slowStore();
  const saver = createAutosaver(store, {});
  saver.schedule(g('Project A'));
  const p = saver.flush();
  await sleep(5);
  saver.schedule(g('Project B Edit'), { id: 'p-B' });
  await p;
  assert.equal(saver.id, 'p-B');
  await saver.flush();
  assert.deepEqual(await names(store), ['Project A', 'Project B Edit']);
  assert.equal((await store.inner.loadProject('p-B')).name, 'Project B Edit');
});

test('FIXED C: cancel ke baad fail hui save pending bankar wapas nahi aati', async () => {
  const store = slowStore();
  const saver = createAutosaver(store, {});
  saver.schedule(g('Cancel Wala'));
  store.failNext();
  const p = saver.flush().catch((e) => e.code);
  await sleep(5);
  saver.cancel();
  assert.equal(await p, 'QUOTA_EXCEEDED');
  assert.equal(saver.pending, false);
});

test('FIXED F: reset purana lastError saaf karta hai (pagehide jhootha unsaved na samjhe)', async () => {
  const store = slowStore(1);
  const saver = createAutosaver(store, {});
  saver.schedule(g('Fail'));
  store.failNext();
  await saver.flush().catch(() => {});
  assert.equal(saver.lastError.code, 'QUOTA_EXCEEDED');
  saver.reset(null);
  assert.equal(saver.lastError, null);
  assert.equal(saver.pending, false);
});

test('kharab id schedule/reset par BAD_ID pending-forever nahi, naya project banta hai', async () => {
  const store = slowStore(1);
  const saver = createAutosaver(store, {});
  saver.schedule(g('Lambi Id Wala'), { id: 'p-' + 'x'.repeat(5000) });
  assert.equal(saver.id, null);
  const r = await saver.flush();
  assert.ok(r.id.length <= 256);
  saver.reset('');
  assert.equal(saver.id, null);
});

// ------------------------------------------------------- D/E: draft
function crashedDraft() {
  const m = new Map();
  const s1 = createDraftRecovery({ storage: m, sessionId: 's1', ...noTimers });
  s1.begin();
  s1.noteDraft(g('Crash Wala Kaam'), { projectId: 'p-1' });
  s1.stop(); // crash
  const s2 = createDraftRecovery({ storage: m, sessionId: 's2', ...noTimers });
  return { m, s2, candidate: s2.begin() };
}

test('FIXED D: banner faisla baaki ho to naya edit crash draft overwrite nahi karta', () => {
  const { s2, candidate } = crashedDraft();
  assert.equal(candidate.showBanner, true);
  assert.equal(s2.noteDraft(g('Demo Edit')), false);
  assert.equal(s2.readDraft().game.name, 'Crash Wala Kaam');
  // "Chhod do" ke baad naya kaam draft mein likh sakta hai.
  s2.discardDraft();
  assert.equal(s2.noteDraft(g('Demo Edit')), true);
  assert.equal(s2.readDraft().game.name, 'Demo Edit');
  s2.stop();
});

test('FIXED D2: acceptDraft (wapas lao) ke baad noteDraft phir likhta hai', () => {
  const { s2 } = crashedDraft();
  assert.equal(s2.noteDraft(g('Beech Wala')), false);
  s2.acceptDraft();
  assert.equal(s2.candidate.showBanner, false);
  assert.equal(s2.noteDraft(g('Crash Wala Kaam'), { projectId: 'p-1' }), true);
  assert.equal(s2.readDraft().projectId, 'p-1');
  s2.stop();
});

test('FIXED E: bahut lambi projectId wala draft id chhodkar bachta hai', async () => {
  const raw = JSON.stringify({
    game: g('Bacha Hua'), savedAt: 1, projectId: 'p-' + 'x'.repeat(5000),
  });
  const draft = parseDraft(raw);
  assert.equal(draft.game.name, 'Bacha Hua');
  assert.equal(draft.projectId, null);
  // Restore path: bina id autosave naya project banata hai, fail nahi.
  const store = createProjectStore();
  const saver = createAutosaver(store, {});
  saver.reset(draft.projectId);
  saver.schedule(draft.game);
  const r = await saver.flush();
  assert.equal(r.name, 'Bacha Hua');
});

test('bfcache resume: unsaved pagehide ke baad begin wahi candidate, apna draft crash nahi banta', () => {
  const m = new Map();
  const s = createDraftRecovery({ storage: m, sessionId: 's1', ...noTimers });
  assert.equal(s.begin().showBanner, false);
  s.noteDraft(g('Chalu Kaam'));
  assert.equal(s.markCleanExit({ hasUnsaved: true }), false);
  const again = s.begin(); // pageshow persisted
  assert.equal(again.showBanner, false);
  assert.equal(s.readDraft().game.name, 'Chalu Kaam');
  assert.equal(s.noteDraft(g('Chalu Kaam 2')), true, 'resume ke baad draft likhta hai');
  s.stop();
});

test('saaf exit ke baad begin sach mein naya session jaanchta hai', () => {
  const m = new Map();
  const s = createDraftRecovery({ storage: m, sessionId: 's1', ...noTimers });
  s.begin();
  s.noteDraft(g('Save Ho Gaya'));
  assert.equal(s.markCleanExit({ hasUnsaved: false }), true);
  const again = s.begin();
  assert.equal(again.showBanner, false);
  assert.equal(again.reason, 'clean-exit');
  assert.equal(m.has(DRAFT_STORAGE_KEY), false, 'stale draft saaf');
  assert.equal(JSON.parse(m.get(SESSION_FLAG_KEY)).state, 'open');
  s.stop();
});

// ------------------------------------------------------------ wiring
test('wiring: app adopt se pehle pending flush, acceptDraft, visibilitychange, seq guard', () => {
  const app = read('src/app.js');
  assert.match(app, /if \(autosaver\.pending\) autosaver\.flush\(\)/);
  assert.match(app, /recovery\.acceptDraft\(\)/);
  assert.match(app, /visibilitychange/);
  assert.match(app, /editor\.game === gameAtQueue/);
  assert.match(app, /draftCandidate = recovery\.begin\(\); renderDraftBanner\(\)/);
  // Naya game: purana wahi id par save, duplicate copy nahi.
  assert.match(app, /saveProject\(editor\.game, autosaver\.id \? \{ id: autosaver\.id \} : \{\}\)/);
});
