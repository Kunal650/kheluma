// Kheluma undo/redo button state + autosave indicator — Wave 6 Task 77.
// Pure module: no DOM access except the tiny apply* helpers, which only
// write to element-shaped objects handed in by the caller (so they are
// testable with fakes). Vanilla JS, no dependencies, browser + Node.
//
// Why: the editor (src/editor.js) exposes NO canUndo/canRedo — an editor
// is { game, undoStack, redoStack } and undo()/redo() return false when
// their stack is empty. So button state is derived from stack lengths
// (a canUndo/canRedo boolean-or-function is also honoured if a future
// editor adds one). The toolbar buttons in index.html (#undo/#redo) were
// always enabled, even with nothing to undo.
//
// F14 fix: the save-status text must NEVER name the storage backend.
// app.js used to render `${S.saved} (${store.backend})` — i.e. a child
// saw "सेव हो गया (indexeddb)". Every string below is backend-free, and
// autosaveIndicator() ignores any backend/indexeddb/memory field passed
// in, so the leak cannot come back through this module.

export const SAVE_INDICATOR_LANGS = Object.freeze(['hi', 'en', 'hinglish']);

/** Unknown/missing lang falls back to Hindi (Hindi-first UI). */
export function normalizeIndicatorLang(lang) {
  return lang === 'en' || lang === 'hinglish' ? lang : 'hi';
}

// Labels match src/strings.js (undo/redo) and index.html exactly, so
// swapping the wiring changes no visible wording — only disabled state.
export const UNDO_LABELS = Object.freeze({
  hi: '↩ वापस',
  en: '↩ Undo',
  hinglish: '↩ Wapas',
});
export const REDO_LABELS = Object.freeze({
  hi: '↪ फिर से',
  en: '↪ Redo',
  hinglish: '↪ Phir se',
});
const UNDO_ARIA = Object.freeze({
  hi: 'वापस — Undo',
  en: 'Undo',
  hinglish: 'Wapas — Undo',
});
const REDO_ARIA = Object.freeze({
  hi: 'फिर से — Redo',
  en: 'Redo',
  hinglish: 'Phir se — Redo',
});

/** Autosave texts per state/lang. Deliberately no backend name anywhere. */
export const SAVE_TEXTS = Object.freeze({
  idle: Object.freeze({ hi: '', en: '', hinglish: '' }),
  saving: Object.freeze({
    hi: 'सेव हो रहा है…',
    en: 'Saving…',
    hinglish: 'Save ho raha hai…',
  }),
  saved: Object.freeze({
    hi: 'सेव हो गया ✓',
    en: 'Saved ✓',
    hinglish: 'Save ho gaya ✓',
  }),
  error: Object.freeze({
    hi: 'सेव नहीं हुआ — फिर कोशिश करो',
    en: 'Save failed — try again',
    hinglish: 'Save nahi hua — phir koshish karo',
  }),
});

export const SAVE_STATES = Object.freeze(['idle', 'saving', 'saved', 'error']);

// ---- Undo / redo availability -------------------------------------------

function stackLength(value) {
  if (Array.isArray(value)) return value.length;
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, value);
  return null;
}

/**
 * Read one direction's availability from any history shape:
 *   editor object        { undoStack: [...], redoStack: [...] }  (today)
 *   explicit flag        { canUndo: true } / { canUndo: () => true }
 *   counts               { undoCount: 2 } / { redoCount: 0 }
 *   past/future stacks   { past: [...], future: [...] }
 * Anything unrecognised (null, {}, junk) means "nothing to undo/redo" —
 * the safe default is a disabled button, never a crash.
 */
function directionAvailable(history, kind) {
  if (!history || typeof history !== 'object') return false;
  const flag = kind === 'undo' ? history.canUndo : history.canRedo;
  if (typeof flag === 'function') {
    try {
      return !!flag.call(history);
    } catch {
      return false;
    }
  }
  if (typeof flag === 'boolean') return flag;
  const stack = kind === 'undo' ? history.undoStack : history.redoStack;
  const fromStack = stackLength(stack);
  if (fromStack !== null) return fromStack > 0;
  const count = kind === 'undo' ? history.undoCount : history.redoCount;
  const fromCount = stackLength(count);
  if (fromCount !== null) return fromCount > 0;
  const alt = kind === 'undo' ? history.past : history.future;
  const fromAlt = stackLength(alt);
  if (fromAlt !== null) return fromAlt > 0;
  return false;
}

/** True when there is an action to undo. Accepts the editor object. */
export function canUndo(history) {
  return directionAvailable(history, 'undo');
}

/** True when there is an undone action to redo. Accepts the editor object. */
export function canRedo(history) {
  return directionAvailable(history, 'redo');
}

function buttonState(history, kind, lang) {
  const l = normalizeIndicatorLang(lang);
  const available = directionAvailable(history, kind);
  const labels = kind === 'undo' ? UNDO_LABELS : REDO_LABELS;
  const aria = kind === 'undo' ? UNDO_ARIA : REDO_ARIA;
  return {
    disabled: !available,
    label: labels[l],
    labels: { ...labels },
    ariaLabel: aria[l],
    lang: l,
    ...(kind === 'undo' ? { canUndo: available } : { canRedo: available }),
  };
}

/**
 * Undo button state: { disabled, label, labels:{hi,en,hinglish},
 * ariaLabel, lang, canUndo }. Label stays '↩ वापस' (hi) even when
 * disabled — a greyed-out button must still say what it is.
 */
export function undoButtonState(history, lang = 'hi') {
  return buttonState(history, 'undo', lang);
}

/** Redo button state, same shape as undoButtonState (canRedo instead). */
export function redoButtonState(history, lang = 'hi') {
  return buttonState(history, 'redo', lang);
}

/** Both buttons in one call: { undo: {...}, redo: {...} }. */
export function historyButtonStates(history, lang = 'hi') {
  return {
    undo: undoButtonState(history, lang),
    redo: redoButtonState(history, lang),
  };
}

// ---- Autosave indicator ---------------------------------------------------

const STATE_ALIASES = Object.freeze({
  idle: 'idle',
  ready: 'idle',
  none: 'idle',
  saving: 'saving',
  pending: 'saving',
  dirty: 'saving',
  queued: 'saving',
  saved: 'saved',
  success: 'saved',
  ok: 'saved',
  done: 'saved',
  error: 'error',
  failed: 'error',
  failure: 'error',
  savefailed: 'error',
});

/** Normalise any state spelling to idle|saving|saved|error (junk → idle). */
export function normalizeSaveState(state) {
  const raw =
    state && typeof state === 'object'
      ? (state.status ?? state.state ?? state.phase)
      : state;
  if (typeof raw !== 'string') return 'idle';
  return STATE_ALIASES[raw.trim().toLowerCase()] ?? 'idle';
}

function toTimeMs(value) {
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') return Date.parse(value);
  return NaN;
}

/**
 * Human saved-time: '3:42 PM' (local clock, same in every lang so digits
 * stay familiar). With `now` (ms/Date) supplied, recent saves read
 * relative: 'अभी-अभी' / '5 मिनट पहले' (en: 'just now' / '5 min ago',
 * hinglish: 'abhi-abhi' / '5 minute pehle'). Invalid input → ''.
 */
export function formatSavedTime(savedAt, lang = 'hi', now) {
  const ms = toTimeMs(savedAt);
  if (!Number.isFinite(ms)) return '';
  const l = normalizeIndicatorLang(lang);
  const nowMs = toTimeMs(now);
  if (Number.isFinite(nowMs)) {
    const diffSec = Math.floor((nowMs - ms) / 1000);
    if (diffSec >= 0 && diffSec < 60) {
      return l === 'hi' ? 'अभी-अभी' : l === 'en' ? 'just now' : 'abhi-abhi';
    }
    if (diffSec >= 60 && diffSec < 3600) {
      const min = Math.floor(diffSec / 60);
      return l === 'hi'
        ? `${min} मिनट पहले`
        : l === 'en'
          ? `${min} min ago`
          : `${min} minute pehle`;
    }
  }
  const d = new Date(ms);
  const hour24 = d.getHours();
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const minute = String(d.getMinutes()).padStart(2, '0');
  return `${hour12}:${minute} ${hour24 < 12 ? 'AM' : 'PM'}`;
}

// Strip a backend name if a caller-supplied detail string contains one,
// so even opt-in error detail can never reintroduce the F14 leak.
function stripBackendName(text) {
  return String(text)
    .replace(/\s*\((?:indexeddb|memory|localstorage)\)/gi, '')
    .replace(/\b(?:indexeddb|localstorage)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Indicator for one autosave state.
 *
 *   autosaveIndicator('saving', 'hi')
 *   autosaveIndicator({ status: 'saved', savedAt: Date.now() }, lang)
 *   autosaveIndicator({ status: 'error', error }, lang)  // error.hi etc.
 *
 * Options: { savedAt, error, includeTime = false, useErrorDetail = false,
 *            now } — state-object fields work too; options win.
 *
 * Returns { status, text, label, visible, isError, lang, savedTime,
 *           detail, role: 'status', ariaLive: 'polite' }.
 * `text` is exactly the SAVE_TEXTS string (saved: 'सेव हो गया ✓') unless
 * includeTime appends ' · 3:42 PM', or useErrorDetail swaps in the
 * storage error's localised message (backend-stripped) so quota advice
 * is not lost. A `backend` field in the input is always ignored.
 * idle → text '' and visible false (nothing to announce before an edit).
 */
export function autosaveIndicator(state, lang = 'hi', options = {}) {
  const l = normalizeIndicatorLang(lang);
  const status = normalizeSaveState(state);
  const bag = state && typeof state === 'object' ? state : {};
  const opts = options && typeof options === 'object' ? options : {};
  const savedAt = opts.savedAt ?? bag.savedAt ?? bag.updatedAt ?? bag.time;
  const error = opts.error ?? bag.error;
  const savedTime =
    status === 'saved' ? formatSavedTime(savedAt, l, opts.now ?? bag.now) : '';

  let detail = '';
  if (status === 'error' && error && typeof error === 'object') {
    const localised = error[l] ?? error.hi;
    if (typeof localised === 'string' && localised.trim() !== '') {
      detail = stripBackendName(localised);
    }
  }

  let text = SAVE_TEXTS[status][l];
  if (status === 'saved' && opts.includeTime && savedTime) {
    text = `${text} · ${savedTime}`;
  }
  if (status === 'error' && opts.useErrorDetail && detail) {
    text = detail;
  }

  return {
    status,
    text,
    label: text,
    visible: status !== 'idle',
    isError: status === 'error',
    lang: l,
    savedTime,
    detail,
    role: 'status',
    ariaLive: 'polite',
  };
}

// ---- Debounced indicator controller ---------------------------------------

/**
 * Anti-flicker debounce around autosaveIndicator.
 *
 *   const indicator = createAutosaveIndicator(
 *     (ind) => { saveStatus.textContent = ind.text; }, 300, { lang });
 *   indicator.saving();   // on edit: shown only if still saving after
 *                         // `delay` ms; rapid calls coalesce (timer resets)
 *   indicator.saved();    // cancels a pending 'saving…', emits at once
 *   indicator.error(err); // cancels pending, emits at once
 *   indicator.idle();     // back to blank
 *
 * So a save that finishes inside the delay never flashes 'सेव हो रहा है…'.
 * Timers are injectable ({ setTimeoutFn, clearTimeoutFn }, same names as
 * storage.js createAutosaver) for fake-timer tests; delay <= 0 emits
 * 'saving' synchronously. onChange(indicator, status) fires only on an
 * actual emission — never at construction, never twice for one pending
 * 'saving'. Also: .set(state, opts), .flush() (emit pending saving now),
 * .cancel()/.dispose() (drop pending, emit nothing), .setLang(lang)
 * (re-emit current state in the new language), .state/.current getters.
 */
export function createAutosaveIndicator(onChange, delay = 300, options = {}) {
  if (typeof onChange !== 'function') {
    throw new TypeError('createAutosaveIndicator: onChange must be a function');
  }
  // Allow createAutosaveIndicator(onChange, { delayMs, lang, ... }).
  let opts = options && typeof options === 'object' ? options : {};
  let delayMs = delay;
  if (delay && typeof delay === 'object') {
    opts = delay;
    delayMs = opts.delayMs ?? opts.delay ?? 300;
  }
  delayMs =
    typeof delayMs === 'number' && Number.isFinite(delayMs) && delayMs > 0
      ? delayMs
      : 0;
  const setTimeoutFn =
    typeof opts.setTimeoutFn === 'function'
      ? opts.setTimeoutFn
      : (fn, ms) => setTimeout(fn, ms);
  const clearTimeoutFn =
    typeof opts.clearTimeoutFn === 'function'
      ? opts.clearTimeoutFn
      : (handle) => clearTimeout(handle);

  let lang = normalizeIndicatorLang(opts.lang);
  let timer = null;
  let pendingSaving = false;
  let current = autosaveIndicator('idle', lang);
  let lastSavedAt;
  let lastError;

  function clearTimer() {
    if (timer !== null) {
      clearTimeoutFn(timer);
      timer = null;
    }
    pendingSaving = false;
  }

  function emit(indicator) {
    current = indicator;
    onChange(indicator, indicator.status);
    return indicator;
  }

  function emitSaving() {
    timer = null;
    pendingSaving = false;
    if (current.status === 'saving') return current; // already showing
    return emit(autosaveIndicator('saving', lang));
  }

  const controller = {
    /** Last emitted indicator (a debounced 'saving' is not in here yet). */
    get current() {
      return current;
    },
    get state() {
      return current.status;
    },
    /** True while a 'saving…' emission is waiting out the delay. */
    get pending() {
      return pendingSaving;
    },
    get lang() {
      return lang;
    },

    /** Mark saving; the text appears only after `delay` ms of quiet. */
    saving() {
      if (current.status === 'saving' && !pendingSaving) return current;
      clearTimer();
      if (delayMs === 0) return emitSaving();
      pendingSaving = true;
      timer = setTimeoutFn(emitSaving, delayMs);
      return current;
    },

    /** Mark saved (optional savedAt ms/Date for includeTime displays). */
    saved(savedAt, extra = {}) {
      clearTimer();
      lastSavedAt = savedAt;
      lastError = undefined;
      return emit(
        autosaveIndicator({ status: 'saved', savedAt }, lang, {
          includeTime: !!opts.includeTime,
          now: opts.now,
          ...extra,
        })
      );
    },

    /** Mark failed; pass the storage error to keep its Hindi detail. */
    error(error, extra = {}) {
      clearTimer();
      lastError = error;
      return emit(
        autosaveIndicator({ status: 'error', error }, lang, {
          useErrorDetail: !!opts.useErrorDetail,
          ...extra,
        })
      );
    },

    /** Back to blank (e.g. a fresh project was opened). */
    idle() {
      clearTimer();
      if (current.status === 'idle') return current;
      return emit(autosaveIndicator('idle', lang));
    },

    /** Generic entry: 'saving' debounces, every other state is instant. */
    set(state, extra = {}) {
      const status = normalizeSaveState(state);
      if (status === 'saving') return controller.saving();
      if (status === 'saved') {
        const bag = state && typeof state === 'object' ? state : {};
        return controller.saved(extra.savedAt ?? bag.savedAt ?? bag.updatedAt, extra);
      }
      if (status === 'error') {
        const bag = state && typeof state === 'object' ? state : {};
        return controller.error(extra.error ?? bag.error, extra);
      }
      return controller.idle();
    },

    /** Emit a pending 'saving…' right now; no-op when nothing pending. */
    flush() {
      if (!pendingSaving) return current;
      if (timer !== null) clearTimeoutFn(timer);
      return emitSaving();
    },

    /** Drop a pending 'saving…' without emitting (teardown). */
    cancel() {
      clearTimer();
      return current;
    },
    dispose() {
      return controller.cancel();
    },

    /** Switch language; re-emits the visible state in the new language. */
    setLang(nextLang) {
      const l = normalizeIndicatorLang(nextLang);
      if (l === lang) return current;
      lang = l;
      if (current.status === 'idle') {
        current = autosaveIndicator('idle', lang);
        return current;
      }
      return emit(
        autosaveIndicator(
          { status: current.status, savedAt: lastSavedAt, error: lastError },
          lang,
          {
            includeTime: !!opts.includeTime,
            useErrorDetail: !!opts.useErrorDetail,
            now: opts.now,
          }
        )
      );
    },
  };

  return controller;
}

// ---- Tiny DOM appliers (element-shaped objects; fakes work) ---------------

function applyButton(button, state) {
  if (!button || typeof button !== 'object') return false;
  button.disabled = state.disabled;
  button.textContent = state.label;
  if (typeof button.setAttribute === 'function') {
    button.setAttribute('aria-label', state.ariaLabel);
    button.setAttribute('aria-disabled', String(state.disabled));
  }
  return true;
}

/**
 * Write undo/redo disabled+label onto the toolbar buttons.
 *   applyHistoryButtons({ undo: undoBtn, redo: redoBtn }, editor, lang)
 * Missing buttons are skipped. Returns the states that were applied.
 */
export function applyHistoryButtons(buttons, history, lang = 'hi') {
  const states = historyButtonStates(history, lang);
  if (buttons && typeof buttons === 'object') {
    applyButton(buttons.undo, states.undo);
    applyButton(buttons.redo, states.redo);
  }
  return states;
}

/**
 * Write an indicator onto the #save-status element: textContent swap,
 * data-status for styling, hidden while idle. Accepts a state string,
 * a state object, or a ready indicator from autosaveIndicator().
 * Returns the indicator, or null when there is no element.
 */
export function applySaveIndicator(element, state, lang = 'hi', options = {}) {
  if (!element || typeof element !== 'object') return null;
  const indicator =
    state &&
    typeof state === 'object' &&
    typeof state.text === 'string' &&
    SAVE_STATES.includes(state.status)
      ? state
      : autosaveIndicator(state, lang, options);
  element.textContent = indicator.text;
  element.hidden = !indicator.visible;
  if (element.dataset && typeof element.dataset === 'object') {
    element.dataset.status = indicator.status;
  }
  if (typeof element.setAttribute === 'function') {
    element.setAttribute('role', indicator.role || 'status');
    element.setAttribute('aria-live', indicator.ariaLive || 'polite');
  }
  return indicator;
}
