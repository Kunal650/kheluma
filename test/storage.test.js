// Task 19 tests: project storage (memory backend, shared-backing reload
// simulation, fake IndexedDB) + autosaver debounce/flush.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyGame } from '../src/schema.js';
import { gameHash } from '../src/editor.js';
import {
  createProjectStore,
  createAutosaver,
  MAX_PROJECTS,
} from '../src/storage.js';

const game = (name) => createEmptyGame({ name });

// Minimal fake IndexedDB implementing exactly the API surface storage.js
// uses: open + onupgradeneeded, transaction/objectStore, put/get/getAll/
// delete/clear requests. This proves storage logic against the IDB-shaped
// API; it does NOT prove real-browser IndexedDB behaviour.
function fakeIndexedDB() {
  const databases = new Map(); // dbName -> Map(id -> record)
  return {
    open(dbName) {
      const request = {};
      queueMicrotask(() => {
        const isNew = !databases.has(dbName);
        if (isNew) databases.set(dbName, new Map());
        const records = databases.get(dbName);
        const db = {
          objectStoreNames: { contains: () => !isNew },
          createObjectStore() {},
          transaction() {
            return {
              objectStore() {
                const req = (result) => {
                  const r = {};
                  queueMicrotask(() => {
                    r.result = result;
                    r.onsuccess?.();
                  });
                  return r;
                };
                return {
                  put: (record) => {
                    records.set(record.id, structuredClone(record));
                    return req(record.id);
                  },
                  get: (id) => {
                    const r = records.get(id);
                    return req(r ? structuredClone(r) : undefined);
                  },
                  getAll: () => req([...records.values()].map((r) => structuredClone(r))),
                  delete: (id) => {
                    records.delete(id);
                    return req(undefined);
                  },
                  clear: () => {
                    records.clear();
                    return req(undefined);
                  },
                };
              },
            };
          },
        };
        request.result = db;
        if (isNew) request.onupgradeneeded?.();
        request.onsuccess?.();
      });
      return request;
    },
  };
}

test('backend is memory in Node and reported honestly', () => {
  const store = createProjectStore();
  assert.equal(store.backend, 'memory');
  const forced = createProjectStore({ indexedDB: null });
  assert.equal(forced.backend, 'memory');
});

test('CRUD: save, list newest first, load, rename, delete', async () => {
  let t = 1000;
  const store = createProjectStore({ now: () => (t += 1000) });
  const a = await store.saveProject(game('पहला गेम'));
  const b = await store.saveProject(game('दूसरा गेम'));
  assert.ok(a.id && b.id && a.id !== b.id);
  assert.equal(a.name, 'पहला गेम');
  assert.ok(b.updatedAt > a.updatedAt);

  const list = await store.listProjects();
  assert.deepEqual(list.map((p) => p.id), [b.id, a.id]);
  assert.deepEqual(Object.keys(list[0]).sort(), ['id', 'name', 'updatedAt']);

  const loaded = await store.loadProject(a.id);
  assert.equal(loaded.name, 'पहला गेम');
  assert.equal(await store.loadProject('nope'), null);

  const renamed = await store.renameProject(a.id, 'नया नाम');
  assert.equal(renamed.name, 'नया नाम');
  assert.ok(renamed.updatedAt > b.updatedAt);
  assert.equal((await store.loadProject(a.id)).name, 'नया नाम');
  assert.equal((await store.listProjects())[0].id, a.id); // rename bumps to top
  assert.equal(await store.renameProject('nope', 'x'), null);

  assert.equal(await store.deleteProject(b.id), true);
  assert.equal(await store.deleteProject(b.id), false);
  assert.equal((await store.listProjects()).length, 1);
});

test('save with explicit id updates in place, no duplicate', async () => {
  const store = createProjectStore();
  await store.saveProject(game('v1'), { id: 'my-id' });
  const updated = await store.saveProject(game('v2'), { id: 'my-id' });
  assert.equal(updated.id, 'my-id');
  assert.equal((await store.listProjects()).length, 1);
  assert.equal((await store.loadProject('my-id')).name, 'v2');
});

test('invalid game rejected with named error and schema errors', async () => {
  const store = createProjectStore();
  await assert.rejects(store.saveProject({ version: 99 }), (e) => {
    assert.equal(e.code, 'INVALID_GAME');
    assert.ok(Array.isArray(e.errors) && e.errors.length > 0);
    return true;
  });
  await assert.rejects(store.saveProject(game('ok'), { id: '' }), (e) => e.code === 'BAD_ID');
  assert.equal((await store.listProjects()).length, 0);
});

test('rename rejects empty / over-long names', async () => {
  const store = createProjectStore();
  const { id } = await store.saveProject(game('गेम'));
  await assert.rejects(store.renameProject(id, '  '), (e) => e.code === 'BAD_NAME');
  await assert.rejects(store.renameProject(id, 'x'.repeat(81)), (e) => e.code === 'BAD_NAME');
});

test('deep-copy isolation: mutating saved/loaded game does not alias storage', async () => {
  const store = createProjectStore();
  const g = game('असली');
  const { id } = await store.saveProject(g);
  g.name = 'बदला हुआ';
  g.layers.solid[0] = 9;
  g.entities.push({ id: 'coin-x', type: 'coin', x: 2, y: 2 });

  const loaded1 = await store.loadProject(id);
  assert.equal(loaded1.name, 'असली');
  assert.notEqual(loaded1.layers.solid[0], 9);
  assert.equal(loaded1.entities.length, 2);

  loaded1.name = 'फिर बदला';
  loaded1.layers.solid[0] = 7;
  const loaded2 = await store.loadProject(id);
  assert.equal(loaded2.name, 'असली');
  assert.notEqual(loaded2.layers.solid[0], 7);
});

test('reload-intact simulated: second store over shared backing sees projects', async () => {
  const backing = new Map();
  const before = createProjectStore({ backing });
  const g = game('रिलोड गेम');
  g.entities.push({ id: 'coin-1', type: 'coin', x: 3, y: 3, props: { value: 5 } });
  const { id } = await before.saveProject(g);

  // "Reload": brand-new store instance, same backing Map. Real reload
  // persistence is the IndexedDB backend's job (untestable in Node).
  const after = createProjectStore({ backing });
  const loaded = await after.loadProject(id);
  assert.equal(gameHash(loaded), gameHash(g));
  assert.equal((await after.listProjects()).length, 1);
});

test('project cap: new project beyond cap rejected, update still works, nothing evicted', async () => {
  const store = createProjectStore({ maxProjects: 2 });
  const a = await store.saveProject(game('a'));
  await store.saveProject(game('b'));
  await assert.rejects(store.saveProject(game('c')), (e) => e.code === 'PROJECT_LIMIT');
  assert.equal((await store.listProjects()).length, 2);
  // Updating an existing project at the cap is fine.
  await store.saveProject(game('a2'), { id: a.id });
  // Deleting frees a slot.
  await store.deleteProject(a.id);
  await store.saveProject(game('c'));
  assert.equal((await store.listProjects()).length, 2);
  assert.equal(MAX_PROJECTS, 50);
});

test('injectable idGen is used', async () => {
  let n = 0;
  const store = createProjectStore({ idGen: () => `custom-${++n}` });
  assert.equal((await store.saveProject(game('x'))).id, 'custom-1');
  assert.equal((await store.saveProject(game('y'))).id, 'custom-2');
});

test('clearAll empties the store', async () => {
  const store = createProjectStore();
  await store.saveProject(game('a'));
  await store.saveProject(game('b'));
  await store.clearAll();
  assert.deepEqual(await store.listProjects(), []);
});

test('IndexedDB-shaped backend: full CRUD via fake, backend reported', async () => {
  const idb = fakeIndexedDB();
  const store = createProjectStore({ indexedDB: idb, dbName: 'kheluma-test' });
  assert.equal(store.backend, 'indexeddb');
  const a = await store.saveProject(game('आईडीबी गेम'));
  await store.saveProject(game('दूसरा'));
  assert.equal((await store.listProjects()).length, 2);
  assert.equal((await store.loadProject(a.id)).name, 'आईडीबी गेम');
  await store.renameProject(a.id, 'बदला नाम');
  assert.equal((await store.loadProject(a.id)).name, 'बदला नाम');
  assert.equal(await store.deleteProject(a.id), true);
  assert.equal(await store.loadProject(a.id), null);

  // Same fake database, new store instance = reload against IndexedDB.
  const reopened = createProjectStore({ indexedDB: idb, dbName: 'kheluma-test' });
  assert.equal((await reopened.listProjects()).length, 1);
  await reopened.clearAll();
  assert.equal((await reopened.listProjects()).length, 0);
});

test('IndexedDB open failure falls back to memory and says so', async () => {
  const broken = {
    open() {
      const request = {};
      queueMicrotask(() => {
        request.error = new Error('blocked');
        request.onerror?.();
      });
      return request;
    },
  };
  const store = createProjectStore({ indexedDB: broken });
  const saved = await store.saveProject(game('फॉलबैक गेम'));
  assert.equal(store.backend, 'memory');
  assert.equal((await store.loadProject(saved.id)).name, 'फॉलबैक गेम');
});

// ---- Autosaver ----

function fakeTimers() {
  let nextHandle = 1;
  const timers = new Map();
  return {
    setTimeoutFn(fn, ms) {
      const handle = nextHandle++;
      timers.set(handle, { fn, ms });
      return handle;
    },
    clearTimeoutFn(handle) {
      timers.delete(handle);
    },
    fireAll() {
      const pending = [...timers.values()];
      timers.clear();
      for (const { fn } of pending) fn();
    },
    get count() {
      return timers.size;
    },
  };
}

const tick = () => new Promise((resolve) => setImmediate(resolve));

test('autosave debounce: rapid edits collapse into one save of the latest', async () => {
  const store = createProjectStore();
  const timers = fakeTimers();
  const saver = createAutosaver(store, { delayMs: 500, ...timers });
  saver.schedule(game('edit-1'));
  saver.schedule(game('edit-2'));
  saver.schedule(game('edit-3'));
  assert.equal(saver.pending, true);
  assert.equal(timers.count, 1); // earlier timers cancelled
  assert.equal((await store.listProjects()).length, 0); // nothing saved yet

  timers.fireAll();
  await tick();
  assert.equal(saver.pending, false);
  const list = await store.listProjects();
  assert.equal(list.length, 1);
  assert.equal(list[0].name, 'edit-3');
  assert.equal(saver.id, list[0].id);
});

test('autosave reuses project id across saves (updates, not duplicates)', async () => {
  const store = createProjectStore();
  const timers = fakeTimers();
  const saver = createAutosaver(store, { delayMs: 100, ...timers });
  saver.schedule(game('v1'));
  await saver.flush();
  saver.schedule(game('v2'));
  const result = await saver.flush();
  assert.equal(result.id, saver.id);
  assert.equal((await store.listProjects()).length, 1);
  assert.equal((await store.loadProject(saver.id)).name, 'v2');
});

test('autosave flush with nothing pending returns null; cancel drops edit', async () => {
  const store = createProjectStore();
  const timers = fakeTimers();
  const saver = createAutosaver(store, { ...timers });
  assert.equal(await saver.flush(), null);
  saver.schedule(game('discarded'));
  saver.cancel();
  assert.equal(saver.pending, false);
  timers.fireAll();
  await tick();
  assert.equal((await store.listProjects()).length, 0);
});

test('autosave failure keeps edit pending for retry and reports via onError', async () => {
  const store = createProjectStore();
  const timers = fakeTimers();
  const errors = [];
  const saver = createAutosaver(store, {
    delayMs: 100,
    onError: (e) => errors.push(e),
    ...timers,
  });
  saver.schedule({ version: 99 }); // invalid game
  timers.fireAll();
  await tick();
  assert.equal(errors.length, 1);
  assert.equal(errors[0].code, 'INVALID_GAME');
  assert.equal(saver.pending, true); // kept for retry
  await assert.rejects(saver.flush(), (e) => e.code === 'INVALID_GAME');

  saver.schedule(game('fixed'));
  await saver.flush();
  assert.equal(saver.pending, false);
  assert.equal((await store.listProjects())[0].name, 'fixed');
});
