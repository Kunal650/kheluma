// Kheluma project storage — Wave 1 Task 19.
// IndexedDB autosave + project list, testable in Node.
//
// Backends:
//   - "indexeddb": real IndexedDB (browser). This is the only backend that
//     survives a page reload. It cannot be exercised in Node (no IndexedDB
//     there); tests cover it through a minimal fake implementing the exact
//     API surface used here, which proves the logic but NOT real-browser
//     behaviour — that still needs a manual browser check.
//   - "memory": in-memory Map fallback when IndexedDB is unavailable
//     (Node, tests, some private modes) or when opening IndexedDB fails.
//     Data lives only as long as the backing Map. Pass a shared `backing`
//     Map to two store instances to simulate reload in tests.
//
// Honesty: `store.backend` always reports the backend actually in use. If
// IndexedDB open fails, the store falls back to memory and `backend`
// changes to "memory" — callers can warn the user that work will not
// survive reload instead of silently pretending it will.
//
// Project cap: MAX_PROJECTS (50). Saving a NEW project beyond the cap is
// rejected with a PROJECT_LIMIT error — nothing is silently evicted, so a
// child's old game is never deleted behind their back. Updating an
// existing project always works. Delete a project to make room.
//
// Vanilla JS, no dependencies, browser + Node compatible.
import { validateGame } from './schema.js';

export const MAX_PROJECTS = 50;
export const DEFAULT_DB_NAME = 'kheluma';
export const DEFAULT_AUTOSAVE_DELAY_MS = 800;
const STORE_NAME = 'projects';
const MAX_NAME_CHARS = 80;

function deepCopy(value) {
  if (value === undefined) return undefined;
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

function namedError(code, message, extra = {}) {
  const e = new Error(message);
  e.name = 'KhelumaStorageError';
  e.code = code;
  Object.assign(e, extra);
  return e;
}

let idCounter = 0;
function defaultIdGen(nowMs) {
  idCounter += 1;
  const rand = Math.random().toString(36).slice(2, 10);
  return `p-${nowMs.toString(36)}-${idCounter.toString(36)}-${rand}`;
}

/**
 * Create a project store.
 *
 * Options:
 *   indexedDB  - IndexedDB factory to use. Default: globalThis.indexedDB.
 *                Pass null to force the memory backend.
 *   dbName     - IndexedDB database name (default "kheluma").
 *   now        - () => ms since epoch (injectable for tests).
 *   backing    - shared Map for the memory backend (simulates reload when
 *                the same Map is handed to a second store instance).
 *   idGen      - () => string id for new projects (injectable for tests).
 *   maxProjects- cap on stored projects (default MAX_PROJECTS).
 *
 * All methods are async. Records are deep-copied on the way in and out, so
 * callers can never mutate stored data by aliasing (and vice versa).
 */
export function createProjectStore({
  indexedDB: idbOption,
  dbName = DEFAULT_DB_NAME,
  now = () => Date.now(),
  backing,
  idGen,
  maxProjects = MAX_PROJECTS,
} = {}) {
  const idb = idbOption === undefined ? globalThis.indexedDB : idbOption;
  const memory = backing instanceof Map ? backing : new Map();
  let backend = idb ? 'indexeddb' : 'memory';
  let dbPromise = null;

  const nowMs = () => {
    const t = now();
    const ms = t instanceof Date ? t.getTime() : Number(t);
    return Number.isFinite(ms) ? ms : Date.now();
  };

  // ---- IndexedDB plumbing (minimal API surface, fakeable in tests) ----
  function openDb() {
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        let request;
        try {
          request = idb.open(dbName, 1);
        } catch (e) {
          reject(e);
          return;
        }
        request.onupgradeneeded = () => {
          const db = request.result;
          const names = db.objectStoreNames;
          const has =
            names && typeof names.contains === 'function'
              ? names.contains(STORE_NAME)
              : false;
          if (!has) db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error('IndexedDB open failed'));
      }).catch((e) => {
        // Private mode / blocked / quota: fall back honestly to memory.
        backend = 'memory';
        dbPromise = null;
        throw e;
      });
    }
    return dbPromise;
  }

  function idbRequest(makeRequest) {
    return openDb().then(
      (db) =>
        new Promise((resolve, reject) => {
          let request;
          try {
            request = makeRequest(db);
          } catch (e) {
            reject(e);
            return;
          }
          request.onsuccess = () => resolve(request.result);
          request.onerror = () =>
            reject(request.error || new Error('IndexedDB request failed'));
        })
    );
  }

  const objectStore = (db, mode) => db.transaction(STORE_NAME, mode).objectStore(STORE_NAME);

  // ---- Record layer: one interface over both backends ----
  // If IndexedDB open fails, openDb flips `backend` to "memory" and rejects;
  // each op then retries once against memory so the app keeps working.
  async function withBackend(idbOp, memoryOp) {
    if (backend === 'indexeddb') {
      try {
        return await idbOp();
      } catch (e) {
        if (backend !== 'memory') throw e; // real op failure, not open fallback
      }
    }
    return memoryOp();
  }

  const getRecord = (id) =>
    withBackend(
      () => idbRequest((db) => objectStore(db, 'readonly').get(id)),
      () => {
        const r = memory.get(id);
        return r ? deepCopy(r) : undefined;
      }
    );

  const putRecord = (record) =>
    withBackend(
      () => idbRequest((db) => objectStore(db, 'readwrite').put(deepCopy(record))),
      () => {
        memory.set(record.id, deepCopy(record));
      }
    );

  const allRecords = () =>
    withBackend(
      () => idbRequest((db) => objectStore(db, 'readonly').getAll()),
      () => [...memory.values()].map(deepCopy)
    );

  const deleteRecord = (id) =>
    withBackend(
      () => idbRequest((db) => objectStore(db, 'readwrite').delete(id)),
      () => {
        memory.delete(id);
      }
    );

  const clearRecords = () =>
    withBackend(
      () => idbRequest((db) => objectStore(db, 'readwrite').clear()),
      () => {
        memory.clear();
      }
    );

  // ---- Public API ----
  const store = {
    /** Backend actually in use: "indexeddb" | "memory". */
    get backend() {
      return backend;
    },

    /**
     * Save a game. Without `id`, creates a new project; with `id`, updates
     * that project (creating it under that id if it does not exist yet).
     * Returns { id, name, updatedAt }.
     * Throws KhelumaStorageError code INVALID_GAME (with .errors from
     * validateGame), BAD_ID, or PROJECT_LIMIT.
     */
    async saveProject(game, { id } = {}) {
      const { ok, errors } = validateGame(game);
      if (!ok) {
        throw namedError('INVALID_GAME', 'saveProject: game failed validation', { errors });
      }
      if (id !== undefined && (typeof id !== 'string' || id.length === 0)) {
        throw namedError('BAD_ID', 'saveProject: id must be a non-empty string');
      }
      const projectId = id ?? (idGen ? idGen() : defaultIdGen(nowMs()));
      if (typeof projectId !== 'string' || projectId.length === 0) {
        throw namedError('BAD_ID', 'saveProject: idGen must return a non-empty string');
      }
      const existing = await getRecord(projectId);
      if (!existing) {
        const all = await allRecords();
        if (all.length >= maxProjects) {
          throw namedError(
            'PROJECT_LIMIT',
            `saveProject: project limit reached (${maxProjects}); delete a project first`
          );
        }
      }
      const record = {
        id: projectId,
        name: game.name,
        updatedAt: nowMs(),
        game: deepCopy(game),
      };
      await putRecord(record);
      return { id: record.id, name: record.name, updatedAt: record.updatedAt };
    },

    /** [{ id, name, updatedAt }] newest first (ties broken by id). */
    async listProjects() {
      const all = await allRecords();
      return all
        .map(({ id, name, updatedAt }) => ({ id, name, updatedAt }))
        .sort((a, b) => b.updatedAt - a.updatedAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    },

    /** Deep copy of the stored game, or null if there is no such project. */
    async loadProject(id) {
      const record = await getRecord(id);
      return record ? deepCopy(record.game) : null;
    },

    /**
     * Rename a project (also updates the stored game's name and updatedAt,
     * so it moves to the top of the list). Returns { id, name, updatedAt },
     * or null if there is no such project. Throws BAD_NAME for an empty or
     * over-long name.
     */
    async renameProject(id, name) {
      if (typeof name !== 'string' || name.trim().length === 0 || name.length > MAX_NAME_CHARS) {
        throw namedError(
          'BAD_NAME',
          `renameProject: name must be a non-empty string of at most ${MAX_NAME_CHARS} chars`
        );
      }
      const record = await getRecord(id);
      if (!record) return null;
      record.name = name;
      record.game = { ...record.game, name };
      record.updatedAt = nowMs();
      await putRecord(record);
      return { id: record.id, name: record.name, updatedAt: record.updatedAt };
    },

    /** Delete a project. Returns true if one was deleted. */
    async deleteProject(id) {
      const existing = await getRecord(id);
      if (!existing) return false;
      await deleteRecord(id);
      return true;
    },

    /** Delete every project. */
    async clearAll() {
      await clearRecords();
    },
  };

  return store;
}

/**
 * Debounced autosaver around a project store.
 *
 *   const saver = createAutosaver(store, { delayMs: 800 });
 *   saver.schedule(game);        // call on every edit; saves after quiet
 *   await saver.flush();         // save now (e.g. before leaving the page)
 *   saver.pending;               // true while an unsaved edit is waiting
 *   saver.id;                    // project id once known (null before 1st save)
 *
 * The first save creates the project; later saves reuse its id, so autosave
 * updates one project instead of creating a new one per edit. Pass
 * { id } up front (or schedule(game, { id })) to autosave an existing one.
 *
 * If a save fails, the game stays pending so a later flush() can retry;
 * timer-triggered failures go to onError (default: swallowed after being
 * kept pending — pass onError to surface them in the UI).
 *
 * Timers are injectable (setTimeoutFn / clearTimeoutFn) for tests.
 */
export function createAutosaver(
  store,
  {
    delayMs = DEFAULT_AUTOSAVE_DELAY_MS,
    id: initialId = null,
    onError = () => {},
    setTimeoutFn = (fn, ms) => setTimeout(fn, ms),
    clearTimeoutFn = (handle) => clearTimeout(handle),
  } = {}
) {
  let projectId = initialId;
  let pendingGame = null;
  let timer = null;
  let inFlight = null;

  function clearTimer() {
    if (timer !== null) {
      clearTimeoutFn(timer);
      timer = null;
    }
  }

  const saver = {
    get pending() {
      return pendingGame !== null;
    },
    get id() {
      return projectId;
    },

    /** Queue `game` for saving after `delayMs` of quiet. Latest edit wins. */
    schedule(game, { id } = {}) {
      if (id !== undefined) projectId = id;
      pendingGame = game;
      clearTimer();
      timer = setTimeoutFn(() => {
        timer = null;
        saver.flush().catch(onError);
      }, delayMs);
    },

    /**
     * Save the pending game now. Returns the saveProject result, or null
     * when nothing is pending. Concurrent flushes share one save. On
     * failure the game remains pending and the error is rethrown.
     */
    async flush() {
      clearTimer();
      if (inFlight) return inFlight;
      if (pendingGame === null) return null;
      const game = pendingGame;
      pendingGame = null;
      inFlight = (async () => {
        try {
          const result = await store.saveProject(
            game,
            projectId ? { id: projectId } : {}
          );
          projectId = result.id;
          return result;
        } catch (e) {
          // Keep the edit pending for retry, unless a newer edit replaced it.
          if (pendingGame === null) pendingGame = game;
          throw e;
        } finally {
          inFlight = null;
        }
      })();
      return inFlight;
    },

    /** Drop the pending edit without saving. */
    cancel() {
      clearTimer();
      pendingGame = null;
    },
  };

  return saver;
}
