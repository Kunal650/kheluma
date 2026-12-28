// Wave 5 Task 69: error-recovery tests for project storage.
// Corrupt autosave records, IndexedDB open failure/blocked, quota
// exceeded (request error AND transaction abort), missing object
// store, dead connection — the app must not crash, the user gets a
// Hindi message, and the remaining projects stay usable.
// Fake IndexedDB follows the existing storage.test.js pattern,
// extended with failure knobs and transaction events.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyGame } from '../src/schema.js';
import {
  createProjectStore,
  createAutosaver,
  CORRUPT_PROJECT_NAME,
  STORAGE_ERROR_MESSAGES,
} from '../src/storage.js';

const game = (name) => createEmptyGame({ name });
const tick = () => new Promise((resolve) => setImmediate(resolve));

// Fake IndexedDB with failure knobs:
//   quota: put requests fail with QuotaExceededError (mutable flag)
//   abortWrites: put request succeeds, then transaction aborts (quota)
//   blocked: open fires onblocked and never succeeds
//   missingStore: transaction() throws NotFoundError
//   invalidStateOnce: first transaction() throws InvalidStateError
//   seed: Map of pre-existing (possibly corrupt) records
function fakeIndexedDB(opts = {}) {
  const records = opts.seed ?? new Map();
  const state = { quota: !!opts.quota, opens: 0, invalidStateLeft: opts.invalidStateOnce ? 1 : 0 };
  const named = (name, message) => {
    const e = new Error(message);
    e.name = name;
    return e;
  };
  return {
    records,
    state,
    open() {
      state.opens++;
      const request = {};
      queueMicrotask(() => {
        if (opts.blocked) {
          request.onblocked?.();
          return;
        }
        const db = {
          objectStoreNames: { contains: () => true },
          createObjectStore() {},
          close() {},
          transaction() {
            if (opts.missingStore) throw named('NotFoundError', 'object store not found');
            if (state.invalidStateLeft > 0) {
              state.invalidStateLeft--;
              throw named('InvalidStateError', 'database connection is closing');
            }
            const listeners = { complete: [], abort: [], error: [] };
            const tx = {
              error: null,
              addEventListener(type, fn) {
                listeners[type]?.push(fn);
              },
              objectStore() {
                const req = (fn, { write = false } = {}) => {
                  const r = {};
                  queueMicrotask(() => {
                    try {
                      r.result = fn();
                      r.onsuccess?.();
                      queueMicrotask(() => {
                        if (write && opts.abortWrites) {
                          tx.error = named('QuotaExceededError', 'quota');
                          for (const f of listeners.abort) f();
                        } else {
                          for (const f of listeners.complete) f();
                        }
                      });
                    } catch (e) {
                      r.error = e;
                      r.onerror?.();
                    }
                  });
                  return r;
                };
                return {
                  put: (record) =>
                    req(
                      () => {
                        if (state.quota) throw named('QuotaExceededError', 'quota');
                        records.set(record.id, structuredClone(record));
                        return record.id;
                      },
                      { write: true }
                    ),
                  get: (id) => req(() => (records.has(id) ? structuredClone(records.get(id)) : undefined)),
                  getAll: () => req(() => [...records.values()].map((r) => structuredClone(r))),
                  getAllKeys: () => req(() => [...records.keys()]),
                  delete: (id) => req(() => { records.delete(id); }, { write: true }),
                  clear: () => req(() => { records.clear(); }, { write: true }),
                };
              },
            };
            return tx;
          },
        };
        request.result = db;
        request.onsuccess?.();
      });
      return request;
    },
  };
}

// ------------------------------------------------ corrupt records
test('one corrupt record does not break list/load of the others (memory)', async () => {
  const backing = new Map();
  const store = createProjectStore({ backing });
  const good = await store.saveProject(game('अच्छा गेम'));
  backing.set('corrupt-null', null);
  backing.set('corrupt-str', 'not-a-record');
  backing.set('corrupt-nogame', { id: 'corrupt-nogame', name: 'x', updatedAt: 5 });
  backing.set('corrupt-badgame', { id: 'corrupt-badgame', name: 'y', updatedAt: 6, game: { version: 99 } });
  backing.set('corrupt-json', { id: 'corrupt-json', name: 'z', updatedAt: 7, game: '{"version":1, broken' });

  const list = await store.listProjects();
  const goodEntry = list.find((p) => p.id === good.id);
  assert.equal(goodEntry.name, 'अच्छा गेम');
  assert.equal(goodEntry.corrupt, undefined);
  const corrupt = list.filter((p) => p.corrupt);
  assert.equal(corrupt.length, 5);
  for (const c of corrupt) assert.equal(c.name, CORRUPT_PROJECT_NAME);

  assert.equal((await store.loadProject(good.id)).name, 'अच्छा गेम');
  for (const c of corrupt) assert.equal(await store.loadProject(c.id), null);
});

test('corrupt records are deletable; saving over the id repairs it', async () => {
  const backing = new Map();
  const store = createProjectStore({ backing });
  backing.set('bad-1', null);
  backing.set('bad-2', { id: 'bad-2', game: 42 });
  assert.equal(await store.deleteProject('bad-1'), true);
  assert.equal(backing.has('bad-1'), false);
  await store.saveProject(game('ठीक हो गया'), { id: 'bad-2' });
  assert.equal((await store.loadProject('bad-2')).name, 'ठीक हो गया');
  const list = await store.listProjects();
  assert.equal(list.length, 1);
  assert.equal(list[0].corrupt, undefined);
});

test('metadata-corrupt but game-valid record is recovered, rename repairs', async () => {
  const backing = new Map();
  backing.set('meta-bad', { id: 'meta-bad', name: 12345, updatedAt: 'soon', game: game('असली नाम') });
  const store = createProjectStore({ backing });
  const list = await store.listProjects();
  assert.deepEqual(list, [{ id: 'meta-bad', name: 'असली नाम', updatedAt: 0 }]);
  assert.equal((await store.loadProject('meta-bad')).name, 'असली नाम');
  const renamed = await store.renameProject('meta-bad', 'नया नाम');
  assert.equal(renamed.name, 'नया नाम');
  assert.equal(backing.get('meta-bad').name, 'नया नाम');
});

test('rename of corrupt record throws named CORRUPT_PROJECT with Hindi', async () => {
  const backing = new Map([['bad', 'garbage']]);
  const store = createProjectStore({ backing });
  await assert.rejects(store.renameProject('bad', 'नया'), (e) => {
    assert.equal(e.code, 'CORRUPT_PROJECT');
    assert.match(e.hi, /खराब/);
    assert.ok(e.en.length > 0 && e.hinglish.length > 0);
    return true;
  });
  assert.equal(await store.renameProject('missing', 'नया'), null);
});

test('load/delete with hostile ids never throw', async () => {
  const store = createProjectStore({ indexedDB: fakeIndexedDB() });
  await store.saveProject(game('गेम'));
  for (const id of [undefined, null, 42, {}, [], '', 'x'.repeat(5000), '__proto__']) {
    assert.equal(await store.loadProject(id), null);
    assert.equal(await store.deleteProject(id), false);
  }
  assert.equal({}.polluted, undefined);
  assert.equal((await store.listProjects()).length, 1);
});

test('corrupt records in IndexedDB list as placeholders, good ones work', async () => {
  const seed = new Map([
    ['good-1', { id: 'good-1', name: 'अच्छा', updatedAt: 100, game: game('अच्छा') }],
    ['bad-1', { id: 'bad-1', name: 'x', updatedAt: 200, game: { version: 99 } }],
    ['bad-2', { name: 'no id field', updatedAt: 300, game: null }],
  ]);
  const store = createProjectStore({ indexedDB: fakeIndexedDB({ seed }) });
  const list = await store.listProjects();
  assert.equal(list.length, 3);
  assert.equal(list.find((p) => p.id === 'good-1').corrupt, undefined);
  // bad-2 has no id field but its storage key keeps it addressable.
  assert.equal(list.find((p) => p.id === 'bad-2').corrupt, true);
  assert.equal((await store.loadProject('good-1')).name, 'अच्छा');
  assert.equal(await store.loadProject('bad-1'), null);
  assert.equal(await store.deleteProject('bad-2'), true);
  assert.equal((await store.listProjects()).length, 2);
});

// ------------------------------------------------ IndexedDB failures
test('IndexedDB open blocked: falls back to memory instead of hanging', async () => {
  const store = createProjectStore({ indexedDB: fakeIndexedDB({ blocked: true }) });
  const saved = await store.saveProject(game('ब्लॉक गेम'));
  assert.equal(store.backend, 'memory');
  assert.equal((await store.loadProject(saved.id)).name, 'ब्लॉक गेम');
  assert.equal((await store.listProjects()).length, 1);
});

test('missing object store: honest memory fallback, app keeps working', async () => {
  const store = createProjectStore({ indexedDB: fakeIndexedDB({ missingStore: true }) });
  const saved = await store.saveProject(game('गेम'));
  assert.equal(store.backend, 'memory');
  assert.equal((await store.loadProject(saved.id)).name, 'गेम');
});

test('dead connection (InvalidStateError) reopens and retries once', async () => {
  const idb = fakeIndexedDB({ invalidStateOnce: true });
  const store = createProjectStore({ indexedDB: idb });
  const saved = await store.saveProject(game('फिर खुला'));
  assert.equal(store.backend, 'indexeddb');
  assert.ok(idb.state.opens >= 2, `opens=${idb.state.opens}`);
  assert.equal((await store.loadProject(saved.id)).name, 'फिर खुला');
});

test('quota exceeded on put: named error, Hindi, no silent memory divert', async () => {
  const idb = fakeIndexedDB({ quota: true });
  const store = createProjectStore({ indexedDB: idb });
  await assert.rejects(store.saveProject(game('बड़ा गेम')), (e) => {
    assert.equal(e.name, 'KhelumaStorageError');
    assert.equal(e.code, 'QUOTA_EXCEEDED');
    assert.match(e.hi, /जगह भर गई/);
    assert.equal(e.cause.name, 'QuotaExceededError');
    return true;
  });
  assert.equal(store.backend, 'indexeddb'); // not pretending memory saved it
  // Space freed: saving works again on the same store.
  idb.state.quota = false;
  const saved = await store.saveProject(game('बड़ा गेम'));
  assert.equal((await store.loadProject(saved.id)).name, 'बड़ा गेम');
});

test('quota abort after request success is reported, not lost silently', async () => {
  const store = createProjectStore({ indexedDB: fakeIndexedDB({ abortWrites: true }) });
  await assert.rejects(store.saveProject(game('गेम')), (e) => e.code === 'QUOTA_EXCEEDED');
});

test('autosaver quota failure: edit stays pending, Hindi lastError, retry works', async () => {
  const idb = fakeIndexedDB({ quota: true });
  const store = createProjectStore({ indexedDB: idb });
  const errors = [];
  const saver = createAutosaver(store, { delayMs: 5, onError: (e) => errors.push(e) });
  saver.schedule(game('ऑटोसेव गेम'));
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(saver.pending, true);
  assert.equal(errors.length, 1);
  assert.equal(errors[0].code, 'QUOTA_EXCEEDED');
  assert.match(saver.lastError.hi, /जगह भर गई/);

  idb.state.quota = false;
  const result = await saver.flush();
  assert.equal(saver.pending, false);
  assert.equal(saver.lastError, null);
  assert.equal((await store.loadProject(result.id)).name, 'ऑटोसेव गेम');
  await tick();
});

test('every storage error code carries hi/en/hinglish messages', async () => {
  for (const [code, messages] of Object.entries(STORAGE_ERROR_MESSAGES)) {
    assert.match(messages.hi, /[\u0900-\u097F]/, `${code} hi`);
    assert.ok(messages.en.length > 0, `${code} en`);
    assert.ok(messages.hinglish.length > 0, `${code} hinglish`);
  }
  const store = createProjectStore({ maxProjects: 1 });
  await store.saveProject(game('एक'));
  await assert.rejects(store.saveProject(game('दो')), (e) => {
    assert.equal(e.code, 'PROJECT_LIMIT');
    assert.match(e.hi, /सीमा/);
    return true;
  });
  await assert.rejects(store.saveProject({ version: 99 }), (e) => {
    assert.equal(e.code, 'INVALID_GAME');
    assert.match(e.hi, /सेव नहीं हुआ/);
    return true;
  });
});
