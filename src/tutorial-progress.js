// Kheluma tutorial completion tracking (Task 132) — local only.
//
// Which of the 3 guided tutorial levels (tutorial-levels.js) the player
// has finished, remembered on this device/browser only: no server, no
// account, no analytics, nothing is sent anywhere. The record is one
// small JSON value under TUTORIAL_PROGRESS_KEY in an injected storage
// adapter (localStorage in the browser, a Map/fake in tests — the same
// adapter contract as onboarding.js / feedback.js). This module never
// reaches for a global store itself.
//
// Honesty rules, same as the rest of the app:
// - With no adapter (or a throwing one — privacy mode, quota), progress
//   still works for the session from memory and `persisted` reports
//   false, so the UI never pretends the ✓ will survive a reload.
// - A corrupt/foreign record (bad JSON, wrong version, unknown level
//   ids) is read as "nothing completed yet" / filtered to known ids —
//   it never throws and never invents a completion.
// - markComplete() re-reads the stored record and merges, so two open
//   tabs completing different levels do not clobber each other.
// - reset() removes only this one key; games/projects are untouched.
//
// Vanilla JS, no DOM, testable in Node.

import { TUTORIAL_LEVEL_IDS } from './tutorial-levels.js';

export const TUTORIAL_PROGRESS_KEY = 'kheluma-tutorial-progress-v1';
export const TUTORIAL_PROGRESS_VERSION = 1;

/** UI labels (Hindi first; en/hinglish alongside, like onboarding). */
export const TUTORIAL_PROGRESS_LABELS = Object.freeze({
  hi: Object.freeze({
    done: '✓ पूरा हुआ',
    progress: (done, total) =>
      `📖 सीखो गाइड: ${done}/${total} पूरे हुए — ये निशान सिर्फ़ इसी फ़ोन/ब्राउज़र में रहता है, कहीं भेजा नहीं जाता।`,
    reset: '↺ सीखो गाइड के ✓ निशान मिटाओ',
    resetConfirm: 'सीखो गाइड के सारे ✓ निशान मिटा दें? तुम्हारे गेम नहीं मिटेंगे।',
  }),
  en: Object.freeze({
    done: '✓ Completed',
    progress: (done, total) =>
      `📖 Tutorial progress: ${done}/${total} completed — this mark stays only on this phone/browser and is never sent anywhere.`,
    reset: '↺ Clear tutorial ✓ marks',
    resetConfirm: 'Clear all tutorial ✓ marks? Your games will not be deleted.',
  }),
  hinglish: Object.freeze({
    done: '✓ Poora hua',
    progress: (done, total) =>
      `📖 Seekho guide: ${done}/${total} poore hue — ye nishaan sirf isi phone/browser me rehta hai, kahin bheja nahi jata.`,
    reset: '↺ Seekho guide ke ✓ nishaan mitao',
    resetConfirm: 'Seekho guide ke saare ✓ nishaan mita dein? Tumhare game nahi mitenge.',
  }),
});

/** Labels for `lang`, falling back to Hindi (Hindi-first). */
export function tutorialProgressLabels(lang) {
  return TUTORIAL_PROGRESS_LABELS[lang] ?? TUTORIAL_PROGRESS_LABELS.hi;
}

// --- storage adapter normalisation (same contract as onboarding.js) --------

function adaptStorage(storage) {
  if (!storage || typeof storage !== 'object') return null;
  const get =
    typeof storage.getItem === 'function'
      ? (k) => storage.getItem(k)
      : typeof storage.get === 'function'
        ? (k) => storage.get(k)
        : null;
  const set =
    typeof storage.setItem === 'function'
      ? (k, v) => storage.setItem(k, v)
      : typeof storage.set === 'function'
        ? (k, v) => storage.set(k, v)
        : null;
  const remove =
    typeof storage.removeItem === 'function'
      ? (k) => storage.removeItem(k)
      : typeof storage.delete === 'function'
        ? (k) => storage.delete(k)
        : typeof storage.remove === 'function'
          ? (k) => storage.remove(k)
          : null;
  if (!get && !set) return null;
  return { get, set, remove };
}

/**
 * Create a tutorial-progress tracker.
 *
 * Options: { storage, levelIds = TUTORIAL_LEVEL_IDS, key }
 *   storage  - localStorage-shaped { getItem, setItem, removeItem } or
 *              Map-shaped { get, set, delete }; omit for memory-only.
 *   levelIds - the tutorial level ids that count, in play order.
 *              Completions for any other id are ignored/dropped.
 */
export function createTutorialProgress({
  storage,
  levelIds = TUTORIAL_LEVEL_IDS,
  key = TUTORIAL_PROGRESS_KEY,
} = {}) {
  const ids = [...new Set(
    (Array.isArray(levelIds) ? levelIds : []).filter(
      (id) => typeof id === 'string' && id.length > 0),
  )];
  if (ids.length === 0) {
    throw new TypeError('createTutorialProgress: levelIds must be a non-empty array of ids');
  }
  const known = new Set(ids);
  const store = adaptStorage(storage);
  // True while writes actually land in storage; flips false when a
  // write fails (privacy mode/quota) so callers can be honest that
  // the ✓ is session-only. Memory state keeps working either way.
  let persisted = Boolean(store?.set);
  let completed = new Set();

  /** Sanitised completed-id set from the stored record, or null. */
  function readStored() {
    if (!store?.get) return null;
    let raw;
    try {
      raw = store.get(key);
    } catch {
      return null;
    }
    if (typeof raw !== 'string' || raw === '') return null;
    let record;
    try {
      record = JSON.parse(raw);
    } catch {
      return null; // corrupt record = nothing completed, never a crash
    }
    if (!record || typeof record !== 'object' ||
        record.version !== TUTORIAL_PROGRESS_VERSION ||
        !Array.isArray(record.completed)) {
      return null;
    }
    return new Set(record.completed.filter((id) => known.has(id)));
  }

  function writeStored() {
    if (!store?.set) {
      persisted = false;
      return false;
    }
    try {
      store.set(key, JSON.stringify({
        version: TUTORIAL_PROGRESS_VERSION,
        completed: ids.filter((id) => completed.has(id)),
      }));
      persisted = true;
      return true;
    } catch {
      persisted = false;
      return false;
    }
  }

  completed = readStored() ?? new Set();

  const tracker = {
    /** Whether completions are actually being saved to storage. */
    get persisted() {
      return persisted;
    },
    /** Total tutorial levels tracked. */
    get total() {
      return ids.length;
    },
    /** Completed level ids, in play order (a copy). */
    completedIds() {
      return ids.filter((id) => completed.has(id));
    },
    isComplete(id) {
      return completed.has(id);
    },
    /** { done, total, allDone, completed } for the progress line. */
    summary() {
      const done = tracker.completedIds();
      return {
        done: done.length,
        total: ids.length,
        allDone: done.length === ids.length,
        completed: done,
      };
    },
    /**
     * Mark one tutorial level finished and save it locally.
     * Returns { ok, newlyCompleted, completed, persisted } — ok:false
     * (reason 'unknown-level', nothing written) for an id that is not
     * a tutorial level, so a template/project win can never fake a ✓.
     * Re-marking a finished level is a harmless no-op write-free call.
     */
    markComplete(id) {
      if (!known.has(id)) {
        return {
          ok: false,
          reason: 'unknown-level',
          newlyCompleted: false,
          completed: tracker.completedIds(),
          persisted,
        };
      }
      // newlyCompleted = new to this tracker (so the UI re-renders the
      // ✓ even if another tab recorded the same finish first).
      const newlyCompleted = !completed.has(id);
      // Merge whatever another tab saved since we loaded, so its ✓
      // is not clobbered by this tab's older in-memory set.
      const stored = readStored();
      if (stored) for (const other of stored) completed.add(other);
      completed.add(id);
      if (newlyCompleted || !persisted || stored?.size !== completed.size) {
        writeStored();
      }
      return {
        ok: true,
        newlyCompleted,
        completed: tracker.completedIds(),
        persisted,
      };
    },
    /**
     * Forget every ✓ (removes only this module's storage key; games
     * and projects are untouched). Returns { ok, completed: [],
     * persisted } — persisted:false means storage refused, so the
     * marks are cleared for this session but may reappear on reload.
     */
    reset() {
      completed = new Set();
      let cleared = false;
      if (store?.remove) {
        try {
          store.remove(key);
          cleared = true;
        } catch { /* fall through to writing an empty record */ }
      }
      if (!cleared) cleared = writeStored();
      persisted = cleared && Boolean(store?.set || store?.remove);
      return { ok: true, completed: [], persisted };
    },
  };
  return tracker;
}
