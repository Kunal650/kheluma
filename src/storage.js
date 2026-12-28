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
// Error recovery (Wave 5 Task 69): one corrupt record must never take
// the whole project list (or the app) down with it.
//   - listProjects() returns valid projects normally and corrupt ones
//     as { id, name: CORRUPT_PROJECT_NAME, updatedAt, corrupt: true }
//     placeholders (Hindi, visible in the project dropdown) so the
//     user can see and delete them; other projects stay usable.
//   - loadProject() returns null for a corrupt record (same as
//     missing) instead of handing the app a broken game or throwing.
//   - A record whose metadata (name/updatedAt) is corrupt but whose
//     game is valid is recovered from the game itself.
//   - deleteProject() works on corrupt records; renameProject()
//     throws a named CORRUPT_PROJECT error; saving over a corrupt
//     record's id repairs it.
//   - IndexedDB open blocked/failing falls back to memory (backend
//     reports it); a missing object store does the same. Quota and
//     other write failures throw named errors with Hindi messages
//     (error.hi) and the autosaver keeps the edit pending — a failed
//     save is never silently pretended to have worked.
//   - Readwrite transactions are awaited to completion when the
//     platform supports it, so a quota abort after request success
//     is reported instead of losing data silently.
//
// Vanilla JS, no dependencies, browser + Node compatible.
import { validateGame } from './schema.js';
import { tri } from './strings.js'; // Task 171: compact [hi, en, hinglish] rows

/**
 * Task 171: shared storage-adapter picker (was copied in onboarding,
 * tutorial-progress, draft-recovery, tab-conflict). Accepts a
 * localStorage-shaped { getItem, setItem, removeItem } or Map-shaped
 * { get, set, delete } store; returns raw { get, set, remove } ops
 * (any may be null), or null for a non-object. Callers keep their own
 * fallback/wrapping semantics.
 */
export function storageOps(storage) {
  if (!storage || typeof storage !== 'object') return null;
  const pick = (...names) => {
    for (const n of names) {
      if (typeof storage[n] === 'function') return (...a) => storage[n](...a);
    }
    return null;
  };
  return {
    get: pick('getItem', 'get'),
    set: pick('setItem', 'set'),
    remove: pick('removeItem', 'delete', 'remove'),
  };
}

export const MAX_PROJECTS = 50;
export const DEFAULT_DB_NAME = 'kheluma';
export const DEFAULT_AUTOSAVE_DELAY_MS = 800;
/** Project ids are generated short; 256 is generous headroom. */
export const MAX_PROJECT_ID_CHARS = 256;
/** List name shown for a corrupt record the user can delete. */
export const CORRUPT_PROJECT_NAME = '⚠️ खराब गेम — खुल नहीं पाया';
const STORE_NAME = 'projects';
const MAX_NAME_CHARS = 80;

/** User-facing storage messages per error code (Hindi first). */
export const STORAGE_ERROR_MESSAGES = Object.freeze({
  QUOTA_EXCEEDED: tri('फ़ोन/ब्राउज़र में जगह भर गई है — कुछ पुराने गेम हटाओ, फिर सेव होगा।', 'Storage is full — delete some old games, then saving will work.', 'Phone/browser me jagah bhar gayi hai — kuch purane game hatao, phir save hoga.'),
  STORAGE_UNAVAILABLE: tri('सेव वाली जगह अभी खुल नहीं पाई — गेम खेलते रहो, थोड़ी देर में फिर कोशिश करो।', 'Storage could not be opened right now — keep playing and try again in a bit.', 'Save wali jagah abhi khul nahi paayi — khelte raho, thodi der me phir koshish karo.'),
  CORRUPT_PROJECT: tri('ये गेम खराब हो गया है और खुल नहीं पाया। बाकी गेम ठीक हैं — चाहो तो इसे हटा दो।', 'This game is damaged and could not be opened. Your other games are fine — you can delete this one.', 'Ye game kharab ho gaya hai aur khul nahi paaya. Baaki game theek hain — chaaho to ise hata do.'),
  PROJECT_LIMIT: tri('गेम की सीमा पूरी हो गई है — नया बनाने से पहले कोई पुराना गेम हटाओ।', 'Game limit reached — delete an old game before making a new one.', 'Game ki seema poori ho gayi hai — naya banane se pehle koi purana game hatao.'),
  INVALID_GAME: tri('गेम में कुछ गड़बड़ है, इसलिए सेव नहीं हुआ।', 'The game has a problem, so it was not saved.', 'Game me kuch gadbad hai, isliye save nahi hua.'),
  BAD_ID: tri('गेम की नाम-पहचान ठीक नहीं है, इसलिए सेव नहीं हुआ।', 'The game name ID is not valid, so it was not saved.', 'Game ki naam-pehchan theek nahi hai, isliye save nahi hua.'),
  BAD_NAME: tri('नाम खाली या बहुत लंबा है — छोटा-सा नाम लिखो।', 'The name is empty or too long — write a shorter name.', 'Naam khaali ya bahut lamba hai — chhota-sa naam likho.'),
});

function deepCopy(value) {
  if (value === undefined) return undefined;
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value);
    } catch {
      // Uncloneable values (functions etc. in a corrupt/hand-made
      // record): fall through to the JSON copy, which drops them.
    }
  }
  return JSON.parse(JSON.stringify(value));
}

/** deepCopy that yields undefined instead of throwing on corrupt data. */
function safeCopy(value) {
  try {
    return deepCopy(value);
  } catch {
    return undefined;
  }
}

function namedError(code, message, extra = {}) {
  const e = new Error(message);
  e.name = 'KhelumaStorageError';
  e.code = code;
  const messages = STORAGE_ERROR_MESSAGES[code];
  if (messages) {
    e.hi = messages.hi;
    e.en = messages.en;
    e.hinglish = messages.hinglish;
  }
  Object.assign(e, extra);
  return e;
}

/**
 * Wrap a raw IndexedDB/platform failure as a named storage error with
 * a Hindi message. Quota gets its own code (user action: delete old
 * projects); everything else is STORAGE_UNAVAILABLE. The original
 * error is preserved on .cause.
 */
function wrapStorageError(e) {
  if (e && e.name === 'KhelumaStorageError') return e;
  const code =
    e && e.name === 'QuotaExceededError' ? 'QUOTA_EXCEEDED' : 'STORAGE_UNAVAILABLE';
  return namedError(code, `storage operation failed: ${e?.message || e}`, {
    cause: e,
  });
}

function usableProjectId(id) {
  return typeof id === 'string' && id.length > 0 && id.length <= MAX_PROJECT_ID_CHARS
    ? id
    : null;
}

function saneUpdatedAt(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value
    : 0;
}

/**
 * Classify one stored record. Valid: plain object whose `game` passes
 * schema validation; metadata is recovered from the game when the
 * record's own name/updatedAt are corrupt. Anything else is corrupt:
 * { ok:false, id, updatedAt } with whatever id could be salvaged (the
 * storage key wins — it is what delete/load address). Never throws.
 */
function classifyRecord(record, key) {
  const fallbackId = usableProjectId(key) ?? usableProjectId(record?.id);
  try {
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
      return { ok: false, id: fallbackId, updatedAt: 0 };
    }
    const updatedAt = saneUpdatedAt(record.updatedAt);
    if (!validateGame(record.game).ok) {
      return { ok: false, id: fallbackId, updatedAt };
    }
    const name =
      typeof record.name === 'string' &&
      record.name.length > 0 &&
      record.name.length <= MAX_NAME_CHARS
        ? record.name
        : record.game.name;
    return {
      ok: true,
      id: fallbackId ?? usableProjectId(record.id),
      name,
      updatedAt,
      game: record.game,
    };
  } catch {
    return { ok: false, id: fallbackId, updatedAt: 0 };
  }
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
          try {
            const db = request.result;
            const names = db.objectStoreNames;
            const has =
              names && typeof names.contains === 'function'
                ? names.contains(STORE_NAME)
                : false;
            if (!has) db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          } catch (e) {
            reject(e);
          }
        };
        request.onsuccess = () => {
          const db = request.result;
          // Another tab upgrading/deleting the DB: close our handle
          // and forget it, so the next op reopens instead of failing
          // forever on a dead connection.
          try {
            db.onversionchange = () => {
              try {
                db.close?.();
              } catch { /* already closed */ }
              dbPromise = null;
            };
          } catch { /* fake/odd db object: reopen-on-error still applies */ }
          resolve(db);
        };
        request.onerror = () => reject(request.error || new Error('IndexedDB open failed'));
        // Blocked (another tab holds the DB): without this the promise
        // never settles and every save/list hangs forever. Reject so
        // the caller falls back to memory and the app keeps working.
        request.onblocked = () =>
          reject(new Error('IndexedDB open blocked by another tab'));
      }).catch((e) => {
        // Private mode / blocked / quota: fall back honestly to memory.
        backend = 'memory';
        dbPromise = null;
        throw e;
      });
    }
    return dbPromise;
  }

  /**
   * Run one IndexedDB request. `makeRequest(db)` returns
   * { tx, request } or a bare request (minimal fakes). When the
   * transaction supports events, resolve only on transaction
   * complete — a quota abort can fire after request success, and
   * reporting that save as done would lose data silently.
   * Open failures propagate raw (withBackend falls back to memory);
   * op failures are wrapped as named errors with Hindi messages.
   * A dead connection (InvalidStateError) is reopened and retried
   * once; a missing object store (NotFoundError) marks the error
   * storageFallback so withBackend switches honestly to memory.
   */
  async function idbRequest(makeRequest, isRetry = false) {
    const db = await openDb();
    try {
      return await new Promise((resolve, reject) => {
        let tx = null;
        let request;
        try {
          const made = makeRequest(db);
          if (made && typeof made === 'object' && 'request' in made) {
            tx = made.tx ?? null;
            request = made.request;
          } else {
            request = made;
          }
        } catch (e) {
          reject(e);
          return;
        }
        let requestResult;
        let requestDone = false;
        const txEvents = tx && typeof tx.addEventListener === 'function';
        request.onsuccess = () => {
          requestResult = request.result;
          requestDone = true;
          if (!txEvents) resolve(requestResult);
        };
        request.onerror = () =>
          reject(request.error || new Error('IndexedDB request failed'));
        if (txEvents) {
          tx.addEventListener('complete', () => resolve(requestResult));
          tx.addEventListener('abort', () =>
            reject(tx.error || new Error('IndexedDB transaction aborted'))
          );
          tx.addEventListener('error', () =>
            reject(tx.error || new Error('IndexedDB transaction failed'))
          );
          // Request already finished before listeners attached (some
          // fakes fire synchronously): completion may never come.
          if (requestDone && tx.readyState === 'done') resolve(requestResult);
        }
      });
    } catch (e) {
      if (!isRetry && e && e.name === 'InvalidStateError') {
        dbPromise = null; // dead connection: reopen once
        return idbRequest(makeRequest, true);
      }
      const wrapped = wrapStorageError(e);
      if (e && e.name === 'NotFoundError') wrapped.storageFallback = true;
      throw wrapped;
    }
  }

  const objectStore = (db, mode) => {
    const tx = db.transaction(STORE_NAME, mode);
    return { tx, store: tx.objectStore(STORE_NAME) };
  };
  const req = (db, mode, run) => {
    const { tx, store } = objectStore(db, mode);
    return { tx, request: run(store) };
  };

  // ---- Record layer: one interface over both backends ----
  // If IndexedDB open fails (or the object store is missing), backend
  // flips to "memory" and the op retries there so the app keeps
  // working. Real op failures (quota etc.) throw named errors instead
  // of silently diverting saves into session-only memory.
  async function withBackend(idbOp, memoryOp) {
    if (backend === 'indexeddb') {
      try {
        return await idbOp();
      } catch (e) {
        if (e && e.storageFallback) backend = 'memory';
        if (backend !== 'memory') throw e; // real op failure, not fallback
      }
    }
    return memoryOp();
  }

  /** { exists, record } — exists even when the record is corrupt/null. */
  const getEntry = (id) =>
    withBackend(
      async () => {
        const record = await idbRequest((db) => req(db, 'readonly', (s) => s.get(id)));
        return { exists: record !== undefined, record };
      },
      () => ({
        exists: memory.has(id),
        record: memory.has(id) ? safeCopy(memory.get(id)) : undefined,
      })
    );

  const putRecord = (record) =>
    withBackend(
      () => idbRequest((db) => req(db, 'readwrite', (s) => s.put(deepCopy(record)))),
      () => {
        memory.set(record.id, deepCopy(record));
      }
    );

  /** [{ key, record }] — key is the storage address (for delete/load). */
  const allEntries = () =>
    withBackend(
      async () => {
        const records = await idbRequest((db) =>
          req(db, 'readonly', (s) => s.getAll())
        );
        const list = Array.isArray(records) ? records : [];
        // getAllKeys pairs each record with its real key, so even a
        // record whose own id field is corrupt stays deletable.
        // Minimal fakes may not implement it; then record.id is the key.
        let keys = null;
        try {
          keys = await idbRequest((db) =>
            req(db, 'readonly', (s) =>
              typeof s.getAllKeys === 'function' ? s.getAllKeys() : s.getAll()
            )
          );
        } catch {
          keys = null; // records alone still list fine
        }
        const keyList = Array.isArray(keys) ? keys : [];
        return list.map((record, i) => ({
          key: keyList[i] !== undefined ? keyList[i] : record?.id,
          record,
        }));
      },
      () =>
        [...memory.entries()].map(([key, record]) => ({
          key,
          record: safeCopy(record),
        }))
    );

  const deleteRecord = (id) =>
    withBackend(
      () => idbRequest((db) => req(db, 'readwrite', (s) => s.delete(id))),
      () => {
        memory.delete(id);
      }
    );

  const clearRecords = () =>
    withBackend(
      () => idbRequest((db) => req(db, 'readwrite', (s) => s.clear())),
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
     * that project (creating it under that id if it does not exist yet;
     * saving over a corrupt record's id repairs it).
     * Returns { id, name, updatedAt }.
     * Throws KhelumaStorageError (with .hi/.en/.hinglish messages) code
     * INVALID_GAME (with .errors from validateGame), BAD_ID,
     * PROJECT_LIMIT, QUOTA_EXCEEDED, or STORAGE_UNAVAILABLE.
     */
    async saveProject(game, { id } = {}) {
      const { ok, errors } = validateGame(game);
      if (!ok) {
        throw namedError('INVALID_GAME', 'saveProject: game failed validation', { errors });
      }
      if (id !== undefined && !usableProjectId(id)) {
        throw namedError(
          'BAD_ID',
          `saveProject: id must be a non-empty string of at most ${MAX_PROJECT_ID_CHARS} chars`
        );
      }
      const projectId = id ?? (idGen ? idGen() : defaultIdGen(nowMs()));
      if (!usableProjectId(projectId)) {
        throw namedError('BAD_ID', 'saveProject: idGen must return a non-empty string');
      }
      const existing = await getEntry(projectId);
      if (!existing.exists) {
        const all = await allEntries();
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

    /**
     * [{ id, name, updatedAt }] newest first (ties broken by id).
     * Corrupt records appear as { id, name: CORRUPT_PROJECT_NAME,
     * updatedAt, corrupt: true } so the user can see/delete them;
     * they never hide or break the valid projects. Records with no
     * usable id at all are skipped (nothing can address them).
     */
    async listProjects() {
      const entries = await allEntries();
      const list = [];
      for (const { key, record } of entries) {
        const c = classifyRecord(record, key);
        if (!c.id) continue;
        list.push(
          c.ok
            ? { id: c.id, name: c.name, updatedAt: c.updatedAt }
            : { id: c.id, name: CORRUPT_PROJECT_NAME, updatedAt: c.updatedAt, corrupt: true }
        );
      }
      return list.sort(
        (a, b) => b.updatedAt - a.updatedAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
      );
    },

    /**
     * Deep copy of the stored game, or null if there is no such
     * project OR the record is corrupt (the app stays on the current
     * game instead of crashing on a broken one). Metadata-corrupt
     * records with a valid game load normally.
     */
    async loadProject(id) {
      if (!usableProjectId(id)) return null;
      const { exists, record } = await getEntry(id);
      if (!exists) return null;
      const c = classifyRecord(record, id);
      return c.ok ? deepCopy(c.game) : null;
    },

    /**
     * Rename a project (also updates the stored game's name and updatedAt,
     * so it moves to the top of the list). Returns { id, name, updatedAt },
     * or null if there is no such project. Throws BAD_NAME for an empty or
     * over-long name, CORRUPT_PROJECT (Hindi message on .hi) when the
     * record is damaged beyond a rename.
     */
    async renameProject(id, name) {
      if (typeof name !== 'string' || name.trim().length === 0 || name.length > MAX_NAME_CHARS) {
        throw namedError(
          'BAD_NAME',
          `renameProject: name must be a non-empty string of at most ${MAX_NAME_CHARS} chars`
        );
      }
      if (!usableProjectId(id)) return null;
      const { exists, record } = await getEntry(id);
      if (!exists) return null;
      const c = classifyRecord(record, id);
      if (!c.ok) {
        throw namedError('CORRUPT_PROJECT', 'renameProject: project record is corrupt');
      }
      // Fresh record: also repairs any corrupt metadata on the way.
      const repaired = {
        id,
        name,
        updatedAt: nowMs(),
        game: { ...deepCopy(c.game), name },
      };
      await putRecord(repaired);
      return { id: repaired.id, name: repaired.name, updatedAt: repaired.updatedAt };
    },

    /**
     * Delete a project. Returns true if one was deleted — including
     * corrupt records, so the user can clean them up.
     */
    async deleteProject(id) {
      if (!usableProjectId(id)) return false;
      const { exists } = await getEntry(id);
      if (!exists) return false;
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
  let lastError = null;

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
    /**
     * Last save failure (named storage error with .hi message), or
     * null after a successful save. The edit stays pending meanwhile.
     */
    get lastError() {
      return lastError;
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
          lastError = null;
          return result;
        } catch (e) {
          lastError = e;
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
