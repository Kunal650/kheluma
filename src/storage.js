// Kheluma project storage: IndexedDB autosave + project list,
// Node-testable, no deps. Backends: "indexeddb" (browser, reload
import { validateGame, gameNameProblem, MAX_NAME_CHARS } from './schema.js';
import { tri } from './strings.js'; // Task 171: compact [hi, en, hinglish] rows

/** Shared storage-adapter picker: localStorage-shaped ya
 * Map-shaped store se raw {get,set,remove} ops (koi null ho sakta
 * hai), non-object par null. Fallback semantics caller ki. */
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
/** Task 195: planted records ki bheed list ko hang na kare. */
export const MAX_LISTED_PROJECTS = 500;
export const DEFAULT_DB_NAME = 'kheluma';
export const DEFAULT_AUTOSAVE_DELAY_MS = 800;
/** Project ids are generated short; 256 is generous headroom. */
export const MAX_PROJECT_ID_CHARS = 256;
/** List name shown for a corrupt record the user can delete. */
export const CORRUPT_PROJECT_NAME = '⚠️ खराब गेम — खुल नहीं पाया';
const STORE_NAME = 'projects';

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

/** IndexedDB/platform failure ko named storage error banao
 * (Hindi message): quota ka alag code, baaki STORAGE_UNAVAILABLE,
 * asal error .cause par. */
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
  return typeof value === 'number' && Number.isFinite(value)
    && value >= 0 && value <= 8.64e15 ? value : 0;
}

/** Ek stored record classify karo: game schema-valid ho to valid
 * (metadata game se recover), warna corrupt {ok:false,id,
 * updatedAt} — storage key jeet-ti hai. Throw kabhi nahi. */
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
      gameNameProblem(record.name) === null ? record.name : record.game.name;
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

/* Create a project store. (Wave 25 comment shrink; poori jaankari docs/ mein) */
export function createProjectStore({
  indexedDB: idbOption,
  dbName = DEFAULT_DB_NAME,
  now = () => Date.now(),
  backing,
  idGen,
  maxProjects: maxProjectsOption = MAX_PROJECTS,
} = {}) {
  const maxProjects = Number.isFinite(maxProjectsOption)
    && maxProjectsOption >= 1 ? Math.floor(maxProjectsOption) : MAX_PROJECTS;
  const idb = idbOption === undefined ? globalThis.indexedDB : idbOption;
  const memory = backing instanceof Map ? backing : new Map();
  let backend = idb ? 'indexeddb' : 'memory';
  let dbPromise = null;

  const nowMs = () => {
    const t = now();
    const ms = t instanceof Date ? t.getTime() : Number(t);
    return Number.isFinite(ms) && ms >= 0 && ms <= 8.64e15 ? ms : Date.now();
  };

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
        request.onblocked = () =>
          reject(new Error('IndexedDB open blocked by another tab'));
      }).catch((e) => {
        backend = 'memory';
        dbPromise = null;
        throw e;
      });
    }
    return dbPromise;
  }

  /* Run one IndexedDB request. `makeRequest(db)` returns (Wave 25 comment shrink; poori jaankari docs/ mein) */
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

  /** [{ key, record }] capped at `limit` — key is the storage address. */
  const allEntries = (limit = MAX_LISTED_PROJECTS) =>
    withBackend(
      async () => {
        const records = await idbRequest((db) =>
          req(db, 'readonly', (s) => s.getAll(null, limit))
        );
        const list = (Array.isArray(records) ? records : []).slice(0, limit);
        let keys = null;
        try {
          keys = await idbRequest((db) =>
            req(db, 'readonly', (s) =>
              typeof s.getAllKeys === 'function' ? s.getAllKeys(null, limit) : s.getAll(null, limit)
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
        [...memory.entries()].slice(0, limit).map(([key, record]) => ({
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

  const store = {
    /** Backend actually in use: "indexeddb" | "memory". */
    get backend() {
      return backend;
    },

    /** Game save karo: bina id naya project, id ke saath update
     * (corrupt id par save = repair). {id,name,updatedAt} milta hai.
     * Throws KhelumaStorageError (.hi/.en/.hinglish): INVALID_GAME
     * (.errors samet), BAD_ID, PROJECT_LIMIT, QUOTA_EXCEEDED,
     * STORAGE_UNAVAILABLE. */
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
        const all = await allEntries(Math.max(1, maxProjects));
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

    /** [{id,name,updatedAt}] newest first. Corrupt records
     * {id,name:CORRUPT_PROJECT_NAME,updatedAt,corrupt:true} bankar
     * dikhte hain (delete ho sakein), valid ko kabhi nahi rokte.
     * Bina usable id wale skip. */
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

    /** Stored game ki deep copy, ya null (project nahi ya record
     * corrupt — app current game par rehta hai, crash nahi).
     * Metadata-corrupt + valid game normal load hota hai. */
    async loadProject(id) {
      if (!usableProjectId(id)) return null;
      const { exists, record } = await getEntry(id);
      if (!exists) return null;
      const c = classifyRecord(record, id);
      return c.ok ? deepCopy(c.game) : null;
    },

    /** Rename (game ka naam + updatedAt bhi, list mein upar).
     * {id,name,updatedAt} ya null (project nahi). Throws BAD_NAME
     * (khaali/lamba/chhupe-nishan wala naam — aisa naam save hokar
     * poora project corrupt dikhta tha), CORRUPT_PROJECT. */
    async renameProject(id, name) {
      if (gameNameProblem(name) !== null) {
        throw namedError(
          'BAD_NAME',
          `renameProject: name must be a non-empty string of at most ${MAX_NAME_CHARS} chars without hidden characters`
        );
      }
      if (!usableProjectId(id)) return null;
      const { exists, record } = await getEntry(id);
      if (!exists) return null;
      const c = classifyRecord(record, id);
      if (!c.ok) {
        throw namedError('CORRUPT_PROJECT', 'renameProject: project record is corrupt');
      }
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

/* Debounced autosaver around a project store. (Wave 25 comment shrink; poori jaankari docs/ mein) */
export function createAutosaver(
  store,
  {
    delayMs: delayOption = DEFAULT_AUTOSAVE_DELAY_MS,
    id: initialId = null,
    onError = () => {},
    setTimeoutFn = (fn, ms) => setTimeout(fn, ms),
    clearTimeoutFn = (handle) => clearTimeout(handle),
  } = {}
) {
  const delayMs = Number.isFinite(delayOption) && delayOption > 0
    ? delayOption : DEFAULT_AUTOSAVE_DELAY_MS; // Wave46 kharab delay
  let projectId = usableProjectId(initialId);
  let pendingGame = null;
  let timer = null;
  let inFlight = null;
  let flightToken = null; // { cancelled } of the running save
  let lastError = null;
  let epoch = 0;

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
      if (id !== undefined) {
        const nextId = usableProjectId(id);
        if (nextId !== projectId) { projectId = nextId; epoch += 1; }
      }
      pendingGame = game;
      clearTimer();
      timer = setTimeoutFn(() => {
        timer = null;
        saver.flush().catch(onError);
      }, delayMs);
    },

    /** Pending game abhi save karo: saveProject result, ya null
     * (kuch pending nahi). Concurrent flush ek save share karte
     * hain; fail par game pending rehta hai, error rethrow. */
    async flush() {
      clearTimer();
      if (inFlight) {
        if (pendingGame === null) return inFlight;
        const chain = () => saver.flush();
        return inFlight.then(chain, chain);
      }
      if (pendingGame === null) return null;
      const game = pendingGame;
      const saveId = projectId;
      const saveEpoch = epoch;
      const token = { cancelled: false };
      pendingGame = null;
      flightToken = token;
      inFlight = (async () => {
        try {
          const result = await store.saveProject(
            game,
            saveId ? { id: saveId } : {}
          );
          if (epoch === saveEpoch) {
            projectId = result.id;
            lastError = null;
          }
          return result;
        } catch (e) {
          if (epoch === saveEpoch) {
            lastError = e;
            if (pendingGame === null && !token.cancelled) pendingGame = game;
          }
          throw e;
        } finally {
          if (flightToken === token) { inFlight = null; flightToken = null; }
        }
      })();
      return inFlight;
    },

    /** Naya game adopt: purani id chhodo (warna autosave purana
     * project overwrite kare), epoch badhao (chalti purani save
     * nayi identity na bigaade), purana lastError saaf. */
    reset(newId = null) {
      clearTimer(); pendingGame = null;
      projectId = usableProjectId(newId); lastError = null; epoch += 1;
    },
    /** Drop the pending edit without saving. Chalti save fail ho to
     * woh edit pending bankar wapas nahi aata (cancel matlab cancel). */
    cancel() {
      clearTimer();
      pendingGame = null;
      if (flightToken) flightToken.cancelled = true;
    },
  };

  return saver;
}
