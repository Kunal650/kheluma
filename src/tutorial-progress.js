// Kheluma tutorial completion tracking — sirf local.
// 3 guided levels mein se kaun se poore hue, isi device/browser
// mein yaad rehta hai: no server/account/analytics, kuch kahin
// bheja nahi jaata. Record TUTORIAL_PROGRESS_KEY ke neeche ek
// chhota JSON, injected storage adapter mein (browser localStorage,
// test Map/fake); ye module global store khud nahi pakadta.
// Sach ke niyam: adapter na ho/throw kare to progress session ke
// liye memory se chalta hai aur persisted false bolta hai (UI ✓ ke
// reload bachne ka jhooth nahi bolta). Kharab/foreign record
// "kuch poora nahi" padha jaata hai, throw/invent kabhi nahi.
// markComplete stored record dobara padhkar merge karta hai (do
// tab ek doosre ko na mitayein). reset sirf yahi key hatata hai.

// Ids yahin hain taaki ye module lazy tutorial-levels.js ko boot
// par static import se na kheenche (test deep-equal guard).
export const TUTORIAL_LEVEL_IDS = Object.freeze([
  'tutorial-1-pehla-kadam', 'tutorial-2-chaabi-darwaaza',
  'tutorial-3-pehredaar-button',
]);
import { triTable } from './strings.js'; // Task 171: compact [hi, en, hinglish] rows
import { storageOps } from './storage.js'; // Task 171: shared adapter picker

export const TUTORIAL_PROGRESS_KEY = 'kheluma-tutorial-progress-v1';
export const TUTORIAL_PROGRESS_VERSION = 1;

/** UI labels (Hindi first; en/hinglish alongside, like onboarding). */
export const TUTORIAL_PROGRESS_LABELS = triTable({
  done: ["✓ पूरा हुआ", "✓ Completed", "✓ Poora hua"],
  progress: [(done, total) =>
      `📖 सीखो गाइड: ${done}/${total} पूरे हुए — ये निशान सिर्फ़ इसी फ़ोन/ब्राउज़र में रहता है, कहीं भेजा नहीं जाता।`, (done, total) =>
      `📖 Tutorial progress: ${done}/${total} completed — this mark stays only on this phone/browser and is never sent anywhere.`, (done, total) =>
      `📖 Seekho guide: ${done}/${total} poore hue — ye nishaan sirf isi phone/browser me rehta hai, kahin bheja nahi jata.`],
  reset: ["↺ सीखो गाइड के ✓ निशान मिटाओ", "↺ Clear tutorial ✓ marks", "↺ Seekho guide ke ✓ nishaan mitao"],
  resetConfirm: ["सीखो गाइड के सारे ✓ निशान मिटा दें? तुम्हारे गेम नहीं मिटेंगे।", "Clear all tutorial ✓ marks? Your games will not be deleted.", "Seekho guide ke saare ✓ nishaan mita dein? Tumhare game nahi mitenge."],
});

/** Labels for `lang`, falling back to Hindi (Hindi-first). */
export function tutorialProgressLabels(lang) {
  return TUTORIAL_PROGRESS_LABELS[lang] ?? TUTORIAL_PROGRESS_LABELS.hi;
}

// --- storage adapter normalisation (same contract as onboarding.js) --------

function adaptStorage(storage) {
  const ops = storageOps(storage);
  return !ops || (!ops.get && !ops.set) ? null : ops;
}

/** Tutorial-progress tracker banao. Options {storage, levelIds,
 * key}: storage localStorage ya Map shaped, na do to memory-only;
 * levelIds play order mein, baaki id ignore/drop. */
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
    if (typeof raw !== 'string' || raw === '' || raw.length > 4096) return null; // Task 195 cap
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
    /** Ek level poora mark karke local save karo:
     * {ok,newlyCompleted,completed,persisted}. Unknown id par
     * ok:false (kuch likha nahi) — template/project jeet ✓ fake
     * nahi kar sakti. Dobara mark harmless no-op hai. */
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
    /** Saare ✓ bhool jao (sirf is module ki key; games/projects
     * achhoote). persisted:false matlab storage ne mana kiya —
     * marks is session saaf, reload par wapas aa sakte hain. */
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
