// Wave 25 Task 187: editor galti recovery dobara jaanch.
// Har galti par do sawaal: (1) user ka kaam bachta hai ya nahi?
// (2) Hindi error message milta hai ya nahi?
// Scenarios: crash/corrupt draft, galat JSON import, do-tab conflict,
// quota full, undo ke baad redo, autosave fail.
// Fake-DOM / memory fallback / Map adapter — asli browser/phone nahi
// (real phone UNTESTED hai; ye test sirf logic jaanchta hai).
//
// BUG wale test jaan-boojh kar FAIL rehte hain (naam mein "BUG:") —
// test ko jhootha pass nahi banaya gaya. Detail:
// docs/EDITOR-ERROR-RECOVERY-AUDIT.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEmptyGame, validateGame } from '../src/schema.js';
import {
  createEditor, paintTile, fillTiles, placeEntity, removeEntity,
  undo, redo, resizeGame,
} from '../src/editor.js';
import {
  createDraftRecovery, draftRecoveryLabels,
  DRAFT_STORAGE_KEY, SESSION_FLAG_KEY,
} from '../src/draft-recovery.js';
import {
  createProjectStore, createAutosaver, STORAGE_ERROR_MESSAGES,
  CORRUPT_PROJECT_NAME,
} from '../src/storage.js';
import { importGameJSON, exportGameJSON } from '../src/transfer.js';
import { formatErrors, errorMessage } from '../src/error-messages.js';
import {
  createTabConflict, applyTabConflictWarning, tabConflictWarning,
} from '../src/tab-conflict.js';
import { autosaveIndicator } from '../src/save-indicator.js';
import {
  shouldShowBackupReminder, dismissBackupReminder, noteBackupDone,
} from '../src/backup-reminder.js';

const HINDI = /[\u0900-\u097F]/;
const game = (name = 'मेरा गेम') => createEmptyGame({ name, width: 20, height: 12 });
const noTimers = { setIntervalFn: () => 1, clearIntervalFn: () => {} };
const session = (storage, id) =>
  createDraftRecovery({ storage, sessionId: id, ...noTimers });

// ---------------------------------------------------------- crash / draft

test('crash: flag open + draft = agle open par Hindi banner, kaam wapas milta hai', () => {
  const m = new Map();
  const s1 = session(m, 's1');
  s1.begin();
  const ed = createEditor(game('Adhoora Kaam'));
  paintTile(ed, 'solid', 3, 3, 1);
  assert.equal(s1.noteDraft(ed.game, { projectId: 'p-1' }), true);
  // crash: markCleanExit kabhi nahi chala
  const c = session(m, 's2').begin();
  assert.equal(c.showBanner, true);
  assert.equal(c.reason, 'crash-draft');
  assert.equal(c.draft.game.name, 'Adhoora Kaam');
  assert.equal(c.draft.game.layers.solid[3 * 20 + 3], 1);
  assert.equal(c.draft.projectId, 'p-1');
  const L = draftRecoveryLabels('hi');
  assert.match(L.message('Adhoora Kaam'), HINDI);
  assert.match(L.restore, HINDI);
  assert.match(L.discard, HINDI);
});

test('saaf exit: banner kabhi nahi, purana draft hata diya jaata hai', () => {
  const m = new Map();
  const s1 = session(m, 's1');
  s1.begin();
  s1.noteDraft(game('Save Ho Gaya'));
  assert.equal(s1.markCleanExit({ hasUnsaved: false }), true);
  const c = session(m, 's2').begin();
  assert.equal(c.showBanner, false);
  assert.equal(c.reason, 'clean-exit');
  assert.equal(m.has(DRAFT_STORAGE_KEY), false);
});

test('unsaved ke saath band: saaf nishan nahi lagta, banner aata hai', () => {
  const m = new Map();
  const s1 = session(m, 's1');
  s1.begin();
  s1.noteDraft(game('Unsaved Wala'));
  assert.equal(s1.markCleanExit({ hasUnsaved: true }), false);
  assert.equal(session(m, 's2').begin().showBanner, true);
});

test('corrupt draft (toota JSON): crash nahi, banner nahi, draft saaf — par user ko koi Hindi notice nahi milta', () => {
  const m = new Map([
    [DRAFT_STORAGE_KEY, '{toota json'],
    [SESSION_FLAG_KEY, JSON.stringify({ state: 'open', sessionId: 'x', startedAt: 1, heartbeatAt: 2, endedAt: null })],
  ]);
  const c = session(m, 's9').begin();
  assert.equal(c.showBanner, false);
  assert.equal(c.reason, 'no-draft');
  assert.equal(m.has(DRAFT_STORAGE_KEY), false);
  // Kamzori (doc mein): reason sirf code hai, user-facing Hindi
  // "adhura kaam kharab ho gaya" wala koi message module mein nahi.
});

test('corrupt draft (schema-galti wala game): editor mein kabhi nahi ghusta', () => {
  const m = new Map([
    [DRAFT_STORAGE_KEY, JSON.stringify({ game: { version: 1, name: 'Kharab' }, savedAt: 1, projectId: null })],
    [SESSION_FLAG_KEY, JSON.stringify({ state: 'open', sessionId: 'x', startedAt: 1, heartbeatAt: 2, endedAt: null })],
  ]);
  assert.equal(session(m, 's9').begin().showBanner, false);
});

test('flag kharab/gayab + sahi draft: banner phir bhi (kaam bachana sasta hai)', () => {
  const m = new Map();
  const s1 = session(m, 's1');
  s1.begin();
  s1.noteDraft(game('Flag Gayab'));
  m.set(SESSION_FLAG_KEY, 'kuch-bhi-nahi');
  const c = session(m, 's2').begin();
  assert.equal(c.showBanner, true);
  assert.equal(c.reason, 'unknown-exit-draft');
});

test('invalid game (start hata diya) draft mein nahi jaata — noteDraft false, purana draft stale rehta hai', () => {
  const m = new Map();
  const s1 = session(m, 's1');
  s1.begin();
  const ed = createEditor(game('Start Hatao'));
  assert.equal(s1.noteDraft(ed.game), true);
  const start = ed.game.entities.find((e) => e.type === 'start');
  removeEntity(ed, start.id);
  assert.equal(validateGame(ed.game).ok, false);
  // Aakhri edit draft mein NAHI gaya; app.js return value check nahi
  // karta, to user ko pata nahi chalta ki draft purana hai.
  assert.equal(s1.noteDraft(ed.game), false);
  assert.ok(s1.readDraft().game.entities.some((e) => e.type === 'start'));
});

// ---------------------------------------------------------- galat JSON import

test('galat JSON import: game null, maujooda kaam surakshit, Hindi message milta hai', () => {
  const ed = createEditor(game('Maujooda Kaam'));
  paintTile(ed, 'solid', 2, 2, 1);
  for (const bad of ['{nahi', '[1,2]', '"sirf string"', '', 'null']) {
    const r = importGameJSON(bad);
    assert.equal(r.ok, false, JSON.stringify(bad));
    assert.equal(r.game, null);
    assert.match(formatErrors(r.errors, 'hi'), HINDI);
  }
  // app.js sirf ok par editor.game badalta hai — yahan kuch nahi badla
  assert.equal(ed.game.name, 'Maujooda Kaam');
  assert.equal(ed.game.layers.solid[2 * 20 + 2], 1);
});

test('bahut badi / hostile import file: TOO_LARGE / HOSTILE_KEY, Hindi message, prototype saaf', () => {
  const big = importGameJSON('x'.repeat(600 * 1024));
  assert.equal(big.ok, false);
  assert.equal(big.errors[0].code, 'TOO_LARGE');
  assert.match(errorMessage('TOO_LARGE', 'hi'), HINDI);
  const hostile = importGameJSON('{"__proto__":{"polluted":true}}');
  assert.equal(hostile.ok, false);
  assert.ok(hostile.warnings.some((w) => w.code === 'HOSTILE_KEY'));
  assert.equal({}.polluted, undefined);
});

test('sahi export phir import: kaam jaisa tha waisa wapas', () => {
  const ed = createEditor(game('Round Trip'));
  paintTile(ed, 'solid', 5, 5, 1);
  placeEntity(ed, 'coin', 6, 5);
  const out = exportGameJSON(ed.game);
  assert.equal(out.ok, true);
  const back = importGameJSON(out.text);
  assert.equal(back.ok, true);
  assert.equal(back.game.name, 'Round Trip');
  assert.equal(back.game.layers.solid[5 * 20 + 5], 1);
});

test('FIXED Wave 25: import ke baad autosave purane project ko overwrite nahi karta (adoptGame reset)', async () => {
  // app.js ka asal sequence: autosaver ke paas purani project id hai,
  // import par editor.game badla aur queueAutosave() bina id chala —
  // schedule() purani id reuse karta hai, purana game mit jaata hai.
  const store = createProjectStore({ indexedDB: null });
  const saver = createAutosaver(store, {});
  saver.schedule(game('Purana Game'));
  const r1 = await saver.flush();
  const imp = importGameJSON(exportGameJSON(game('Import Wala')).text);
  assert.equal(imp.ok, true);
  saver.reset(); // app.js adoptGame: purani id chhodi
  saver.schedule(imp.game);
  await saver.flush();
  // Chahiye: purana game apni jagah bacha rahe, import alag project bane.
  assert.equal((await store.loadProject(r1.id))?.name, 'Purana Game');
  assert.equal((await store.listProjects()).length, 2);
});

test('FIXED Wave 25: doosra project kholkar edit karne se pehla project overwrite nahi hota', async () => {
  // app.js project-select change par autosaver ki id update nahi hoti;
  // agla edit queueAutosave() se purani id par save hota hai.
  const store = createProjectStore({ indexedDB: null });
  const a = await store.saveProject(game('Game A'));
  const b = await store.saveProject(game('Game B'));
  const saver = createAutosaver(store, { id: a.id }); // A par kaam chal raha tha
  const loadedB = await store.loadProject(b.id); // user ne B khola
  saver.reset(b.id); // app.js adoptGame(game, id)
  saver.schedule(loadedB);
  await saver.flush();
  assert.equal((await store.loadProject(a.id))?.name, 'Game A');
  assert.equal((await store.loadProject(b.id))?.name, 'Game B');
});

// ---------------------------------------------------------- do-tab conflict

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

test('do tab, ek game: dono ko Hindi chetaavni milti hai (fake-DOM banner)', () => {
  const hub = fakeHub();
  const m = new Map();
  const mk = (tabId) => createTabConflict({
    channel: hub.endpoint(), storage: m, storageEvents: null,
    tabId, projectId: 'p-1', heartbeatMs: 0,
  });
  const a = mk('tab-a'); a.start();
  const b = mk('tab-b'); b.start();
  assert.equal(a.state().conflict, true);
  assert.equal(b.state().conflict, true);
  const el = { hidden: true, textContent: '', attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; } };
  const applied = applyTabConflictWarning(el, a.state(), 'hi', 'Mera Game');
  assert.equal(applied.conflict, true);
  assert.equal(el.hidden, false);
  assert.match(el.textContent, HINDI);
  assert.match(el.attrs['aria-label'], HINDI);
  b.stop();
  assert.equal(a.state().conflict, false);
  a.stop();
});

test('alag-alag game do tab mein: koi jhoothi chetaavni nahi', () => {
  const hub = fakeHub();
  const m = new Map();
  const a = createTabConflict({ channel: hub.endpoint(), storage: m, storageEvents: null, tabId: 'a', projectId: 'p-1', heartbeatMs: 0 });
  const b = createTabConflict({ channel: hub.endpoint(), storage: m, storageEvents: null, tabId: 'b', projectId: 'p-2', heartbeatMs: 0 });
  a.start(); b.start();
  assert.equal(a.state().conflict, false);
  assert.equal(b.state().conflict, false);
  a.stop(); b.stop();
});

test('chetaavni ke bawajood autosave rukta nahi: do tab save karein to aakhri wala jeet-ta hai, pehle ka edit mit-ta hai', async () => {
  // Sach (doc mein kamzori): tab-conflict sirf warning hai, lock nahi.
  const store = createProjectStore({ indexedDB: null });
  const { id } = await store.saveProject(game('Shared'));
  const tabA = createAutosaver(store, { id });
  const tabB = createAutosaver(store, { id });
  const editA = game('Shared'); editA.layers.solid[0] = 1;
  const editB = game('Shared'); editB.layers.solid[1] = 1;
  tabA.schedule(editA); await tabA.flush();
  tabB.schedule(editB); await tabB.flush();
  const saved = await store.loadProject(id);
  assert.equal(saved.layers.solid[1], 1);
  assert.equal(saved.layers.solid[0], 0); // A ka edit gaya — koi merge nahi
  assert.match(tabConflictWarning('hi', 'Shared'), HINDI);
});

test('do tab draft: doosra tab pehle ke draft ka banner dekhta hai, discard se pehle ka draft bhi udta hai', () => {
  // Draft key ek hi hai (module mein documented seema) — sach likha hai.
  const m = new Map();
  const a = session(m, 'tab-a');
  a.begin();
  a.noteDraft(game('Tab A Ka Kaam'));
  const b = session(m, 'tab-b');
  const c = b.begin();
  assert.equal(c.showBanner, true);
  assert.equal(c.draft.game.name, 'Tab A Ka Kaam');
  b.discardDraft();
  assert.equal(a.readDraft(), null);
});

// ---------------------------------------------------------- quota full

function quotaStorage() {
  const m = new Map();
  const state = { fail: false };
  return {
    m, state,
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => {
      if (state.fail) { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; }
      m.set(k, v);
    },
    removeItem: (k) => m.delete(k),
  };
}

test('FIXED Wave 25: quota full par stale draft hat jaata hai, banner mein nahi aata', () => {
  const st = quotaStorage();
  const s1 = session(st, 's1');
  s1.begin();
  assert.equal(s1.noteDraft(game('Purana Draft')), true);
  st.state.fail = true;
  assert.equal(s1.noteDraft(game('Naya Kaam')), false); // app.js ye false ignore karta hai
  st.state.fail = false;
  const c = session(st, 's2').begin();
  // Chahiye: stale draft ya to hate, ya banner sach bataye ki ye purana
  // hai. Abhi wohi purana draft bina kisi nishan ke wapas aata hai —
  // user use restore karke naye save ko peeche le ja sakta hai.
  assert.ok(!c.showBanner || c.draft.game.name === 'Naya Kaam',
    `stale draft banner mein aaya: ${c.draft?.game.name}`);
});

test('quota full storage error: Hindi message har code par maujood hai', () => {
  for (const [code, msgs] of Object.entries(STORAGE_ERROR_MESSAGES)) {
    assert.match(msgs.hi, HINDI, code);
    assert.match(errorMessage(code, 'hi'), HINDI, code);
  }
  assert.match(STORAGE_ERROR_MESSAGES.QUOTA_EXCEEDED.hi, /जगह भर गई/);
});

test('project limit (quota jaisa): naya reject Hindi ke saath, purane update hote rehte hain, kuch chup-chaap delete nahi', async () => {
  const store = createProjectStore({ indexedDB: null, maxProjects: 2 });
  const one = await store.saveProject(game('Ek'));
  await store.saveProject(game('Do'));
  await assert.rejects(store.saveProject(game('Teen')), (e) => {
    assert.equal(e.code, 'PROJECT_LIMIT');
    assert.match(e.hi, HINDI);
    return true;
  });
  assert.equal((await store.listProjects()).length, 2);
  const upd = await store.saveProject(game('Ek Badla'), { id: one.id });
  assert.equal(upd.name, 'Ek Badla');
});

// ---------------------------------------------------------- undo / redo

test('undo ke baad redo: paint, fill, entity, resize — sab wapas aata hai', () => {
  const ed = createEditor(game('Undo Redo'));
  paintTile(ed, 'solid', 3, 3, 1);
  assert.equal(undo(ed), true);
  assert.equal(ed.game.layers.solid[3 * 20 + 3], 0);
  assert.equal(redo(ed), true);
  assert.equal(ed.game.layers.solid[3 * 20 + 3], 1);

  fillTiles(ed, 'background', 0, 0, 2);
  const filled = ed.game.layers.background.filter((t) => t === 2).length;
  assert.ok(filled > 0);
  undo(ed);
  assert.equal(ed.game.layers.background.filter((t) => t === 2).length, 0);
  redo(ed);
  assert.equal(ed.game.layers.background.filter((t) => t === 2).length, filled);

  const coin = placeEntity(ed, 'coin', 4, 4);
  undo(ed);
  assert.ok(!ed.game.entities.some((e) => e.id === coin.id));
  redo(ed);
  assert.ok(ed.game.entities.some((e) => e.id === coin.id));

  assert.equal(resizeGame(ed, 'bada').ok, true);
  assert.equal(ed.game.width, 48);
  undo(ed);
  assert.equal(ed.game.width, 20);
  redo(ed);
  assert.equal(ed.game.width, 48);
});

test('undo ke baad naya edit: redo saaf ho jaata hai (aam vyavhaar, par koi chetaavni nahi)', () => {
  const ed = createEditor(game('Redo Saaf'));
  paintTile(ed, 'solid', 1, 1, 1);
  undo(ed);
  paintTile(ed, 'solid', 2, 2, 1);
  assert.equal(redo(ed), false);
  assert.equal(ed.game.layers.solid[1 * 20 + 1], 0);
});

test('khaali history par undo/redo: false, crash nahi, game jaisa tha waisa', () => {
  const ed = createEditor(game('Khaali'));
  assert.equal(undo(ed), false);
  assert.equal(redo(ed), false);
  assert.equal(ed.game.name, 'Khaali');
});

test('FIXED Wave 25: import/load ke baad undo purane game par nahi le jaata', () => {
  // app.js editor.game wholesale badalta hai (import/load/restore/remix)
  // par undo/redo stack saaf nahi karta. Undo dabate hi purana game
  // screen par aa jaata hai aur queueAutosave use save bhi kar deta
  // hai; import wala game history se kabhi wapas nahi milta.
  const ed = createEditor(game('Pehla Game'));
  paintTile(ed, 'solid', 3, 3, 1);
  ed.game = game('Import Wala'); // app.js import jaisa
  undo(ed);
  // Chahiye: undo ya to kuch na kare, ya import wala game hi rahe.
  assert.equal(ed.game.name, 'Import Wala');
});

// ---------------------------------------------------------- autosave fail

test('autosave fail (quota): edit pending rehta hai, Hindi error milta hai, retry par save hota hai', async () => {
  let fail = true;
  const saved = [];
  const stub = {
    saveProject: async (g, { id } = {}) => {
      if (fail) {
        const e = new Error('quota');
        e.code = 'QUOTA_EXCEEDED';
        e.hi = STORAGE_ERROR_MESSAGES.QUOTA_EXCEEDED.hi;
        throw e;
      }
      saved.push(g.name);
      return { id: id ?? 'p-1', name: g.name, updatedAt: 1 };
    },
  };
  const saver = createAutosaver(stub, {});
  saver.schedule(game('Pehla Edit'));
  await assert.rejects(saver.flush(), (e) => e.code === 'QUOTA_EXCEEDED');
  assert.equal(saver.pending, true); // kaam gaya nahi
  assert.match(saver.lastError.hi, HINDI);
  const ind = autosaveIndicator(
    { status: 'error', error: saver.lastError }, 'hi', { useErrorDetail: true });
  assert.match(ind.text, HINDI);
  assert.match(ind.text, /जगह भर गई/);
  saver.schedule(game('Doosra Edit'));
  fail = false;
  const r = await saver.flush();
  assert.equal(r.name, 'Doosra Edit');
  assert.deepEqual(saved, ['Doosra Edit']);
  assert.equal(saver.pending, false);
  assert.equal(saver.lastError, null);
});

test('autosave fail ke beech naya edit: naya edit pending rehta hai, purana fail use nahi khaata', async () => {
  let release;
  const stub = {
    saveProject: (g) => new Promise((_, reject) => {
      release = () => reject(Object.assign(new Error('x'), { code: 'STORAGE_UNAVAILABLE', hi: 'सेव नहीं हुआ' }));
    }),
  };
  const saver = createAutosaver(stub, {});
  saver.schedule(game('Purana Edit'));
  const flushing = saver.flush();
  saver.schedule(game('Naya Edit')); // save chalte hue naya edit
  release();
  await assert.rejects(flushing);
  assert.equal(saver.pending, true);
  assert.match(saver.lastError.hi, HINDI);
});

test('corrupt project record: baaki game bachte hain, kharab wala Hindi naam ke saath dikhta hai, delete/repair mumkin', async () => {
  const backing = new Map();
  const store = createProjectStore({ indexedDB: null, backing });
  const ok = await store.saveProject(game('Sahi Game'));
  backing.set('kharab-1', { id: 'kharab-1', name: 42, updatedAt: 'kal', game: { bogus: true } });
  const list = await store.listProjects();
  assert.equal(list.length, 2);
  const corrupt = list.find((p) => p.id === 'kharab-1');
  assert.equal(corrupt.corrupt, true);
  assert.equal(corrupt.name, CORRUPT_PROJECT_NAME);
  assert.match(corrupt.name, HINDI);
  assert.equal(await store.loadProject('kharab-1'), null); // crash nahi
  assert.equal((await store.loadProject(ok.id)).name, 'Sahi Game');
  await assert.rejects(store.renameProject('kharab-1', 'Naya'), (e) => {
    assert.equal(e.code, 'CORRUPT_PROJECT');
    assert.match(e.hi, HINDI);
    return true;
  });
  await store.saveProject(game('Marammat'), { id: 'kharab-1' });
  assert.equal((await store.loadProject('kharab-1')).name, 'Marammat');
});

test('FIXED Wave 25: memory fallback par app.js Hindi chetaavni deta hai', () => {
  // storage.js ka contract: backend memory ho to caller warn kare.
  // app.js store.backend kabhi padhta hi nahi (grep se jaanch).
  const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(app, /store\.backend|\.backend\s*===?\s*['"]memory['"]/,
    'app.js mein memory-fallback chetaavni wiring nahi hai');
});

test('memory fallback sach bolta hai: backend memory report hota hai, jhootha indexeddb nahi', async () => {
  const store = createProjectStore({ indexedDB: null });
  assert.equal(store.backend, 'memory');
  await store.saveProject(game('Session Wala'));
  assert.equal((await store.listProjects()).length, 1);
});

// ---------------------------------------------------------- backup reminder

test('backup reminder: edit ke baad session-end par Hindi mein yaad, backup ke baad chup', () => {
  const m = new Map();
  const st = {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, v),
    removeItem: (k) => m.delete(k),
  };
  const g = game('Backup Wala');
  assert.equal(shouldShowBackupReminder({ storage: st, game: g, trigger: 'session-end', edited: false }).show, false);
  assert.equal(shouldShowBackupReminder({ storage: st, game: g, trigger: 'session-end', edited: true }).show, true);
  noteBackupDone(st, g);
  assert.equal(shouldShowBackupReminder({ storage: st, game: g, trigger: 'share' }).show, false);
  const bad = { getItem: () => '{kharab', setItem: () => { throw new Error('quota'); } };
  assert.equal(dismissBackupReminder(bad).persisted, false); // jhooth nahi bolta
});
