// Wave 6 Task 77: undo/redo button state + autosave indicator (F14:
// save-status must never name the storage backend, e.g. "(indexeddb)").
// Run: node --test test/wave6-undo-save.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createEditor, paintTile, undo, redo } from '../src/editor.js';
import {
  UNDO_LABELS,
  REDO_LABELS,
  SAVE_TEXTS,
  canUndo,
  canRedo,
  undoButtonState,
  redoButtonState,
  historyButtonStates,
  normalizeSaveState,
  formatSavedTime,
  autosaveIndicator,
  createAutosaveIndicator,
  applyHistoryButtons,
  applySaveIndicator,
} from '../src/save-indicator.js';

function makeGame(width = 10, height = 8) {
  const empty = () => new Array(width * height).fill(0);
  return {
    version: 1,
    name: 'परीक्षण',
    tileSize: 32,
    width,
    height,
    layers: { background: empty(), solid: empty(), foreground: empty() },
    entities: [],
  };
}

// Manual fake timers: schedule() records, tick(ms) fires what is due.
function fakeTimers() {
  let now = 0;
  let seq = 0;
  const jobs = new Map();
  return {
    setTimeoutFn(fn, ms) {
      seq += 1;
      jobs.set(seq, { fn, at: now + ms });
      return seq;
    },
    clearTimeoutFn(handle) {
      jobs.delete(handle);
    },
    tick(ms) {
      now += ms;
      for (const [id, job] of [...jobs]) {
        if (job.at <= now) {
          jobs.delete(id);
          job.fn();
        }
      }
    },
    get pendingCount() {
      return jobs.size;
    },
  };
}

const BACKEND_LEAK = /indexeddb|localstorage|\(memory\)/i;

// ---- Undo / redo button state ---------------------------------------------

test('fresh editor: undo and redo both disabled, Hindi labels kept', () => {
  const editor = createEditor(makeGame());
  assert.deepEqual(undoButtonState(editor), {
    disabled: true,
    label: '↩ वापस',
    labels: { hi: '↩ वापस', en: '↩ Undo', hinglish: '↩ Wapas' },
    ariaLabel: 'वापस — Undo',
    lang: 'hi',
    canUndo: false,
  });
  const redoState = redoButtonState(editor);
  assert.equal(redoState.disabled, true);
  assert.equal(redoState.label, '↪ फिर से');
  assert.equal(redoState.canRedo, false);
  assert.equal(canUndo(editor), false);
  assert.equal(canRedo(editor), false);
});

test('real editor flow: paint enables undo, undo enables redo, redo flips back', () => {
  const editor = createEditor(makeGame());
  assert.equal(paintTile(editor, 'solid', 1, 1, 1), true);

  let states = historyButtonStates(editor, 'hi');
  assert.equal(states.undo.disabled, false);
  assert.equal(states.redo.disabled, true);

  assert.equal(undo(editor), true);
  states = historyButtonStates(editor, 'hi');
  assert.equal(states.undo.disabled, true);
  assert.equal(states.redo.disabled, false);

  assert.equal(redo(editor), true);
  states = historyButtonStates(editor, 'hi');
  assert.equal(states.undo.disabled, false);
  assert.equal(states.redo.disabled, true);
});

test('labels per language; unknown lang falls back to Hindi', () => {
  const editor = createEditor(makeGame());
  paintTile(editor, 'solid', 0, 0, 1);
  assert.equal(undoButtonState(editor, 'en').label, '↩ Undo');
  assert.equal(undoButtonState(editor, 'hinglish').label, '↩ Wapas');
  assert.equal(redoButtonState(editor, 'en').label, '↪ Redo');
  assert.equal(redoButtonState(editor, 'hinglish').label, '↪ Phir se');
  assert.equal(undoButtonState(editor, 'fr').label, '↩ वापस');
  assert.equal(undoButtonState(editor, undefined).lang, 'hi');
  assert.equal(UNDO_LABELS.hi, '↩ वापस');
  assert.equal(REDO_LABELS.hi, '↪ फिर से');
});

test('history shapes: canUndo flag/function, counts, past/future, junk', () => {
  assert.equal(canUndo({ canUndo: true }), true);
  assert.equal(canUndo({ canUndo: false, undoStack: [{}] }), false);
  assert.equal(canRedo({ canRedo: () => true }), true);
  assert.equal(canUndo({ canUndo: () => { throw new Error('x'); } }), false);
  assert.equal(canUndo({ undoCount: 2 }), true);
  assert.equal(canRedo({ redoCount: 0 }), false);
  assert.equal(canUndo({ past: [{}] }), true);
  assert.equal(canRedo({ future: [] }), false);
  for (const junk of [null, undefined, {}, 'undo', 42, { undoStack: 'no' }]) {
    assert.equal(canUndo(junk), false, `junk history ${String(junk)}`);
    assert.equal(undoButtonState(junk).disabled, true);
  }
});

test('applyHistoryButtons writes disabled + label + aria onto fakes', () => {
  const editor = createEditor(makeGame());
  const attrs = {};
  const undoBtn = { setAttribute: (k, v) => { attrs[k] = v; } };
  const redoBtn = {};
  applyHistoryButtons({ undo: undoBtn, redo: redoBtn }, editor, 'hi');
  assert.equal(undoBtn.disabled, true);
  assert.equal(undoBtn.textContent, '↩ वापस');
  assert.equal(attrs['aria-label'], 'वापस — Undo');
  assert.equal(attrs['aria-disabled'], 'true');
  assert.equal(redoBtn.disabled, true);

  paintTile(editor, 'solid', 2, 2, 1);
  applyHistoryButtons({ undo: undoBtn, redo: redoBtn }, editor, 'en');
  assert.equal(undoBtn.disabled, false);
  assert.equal(undoBtn.textContent, '↩ Undo');
  assert.equal(attrs['aria-disabled'], 'false');
  // Missing buttons / missing bag never throw.
  assert.ok(applyHistoryButtons(null, editor));
  assert.ok(applyHistoryButtons({}, editor));
});

// ---- Autosave indicator texts (F14) ----------------------------------------

test('Hindi texts are exact and backend-free', () => {
  assert.equal(autosaveIndicator('saving', 'hi').text, 'सेव हो रहा है…');
  assert.equal(autosaveIndicator('saved', 'hi').text, 'सेव हो गया ✓');
  assert.equal(autosaveIndicator('error', 'hi').text, 'सेव नहीं हुआ — फिर कोशिश करो');
  const idle = autosaveIndicator('idle', 'hi');
  assert.equal(idle.text, '');
  assert.equal(idle.visible, false);
  for (const status of ['idle', 'saving', 'saved', 'error']) {
    for (const lang of ['hi', 'en', 'hinglish']) {
      assert.doesNotMatch(SAVE_TEXTS[status][lang], BACKEND_LEAK);
      assert.doesNotMatch(autosaveIndicator(status, lang).text, BACKEND_LEAK);
    }
  }
});

test('en/hinglish texts; default lang is Hindi', () => {
  assert.equal(autosaveIndicator('saved', 'en').text, 'Saved ✓');
  assert.equal(autosaveIndicator('saving', 'en').text, 'Saving…');
  assert.equal(autosaveIndicator('error', 'en').text, 'Save failed — try again');
  assert.equal(autosaveIndicator('saved', 'hinglish').text, 'Save ho gaya ✓');
  assert.equal(autosaveIndicator('error', 'hinglish').text, 'Save nahi hua — phir koshish karo');
  assert.equal(autosaveIndicator('saved').text, 'सेव हो गया ✓');
  assert.equal(autosaveIndicator('saved', 'xx').text, 'सेव हो गया ✓');
});

test('F14 regression: a backend field in the input never reaches the text', () => {
  for (const backend of ['indexeddb', 'memory']) {
    const ind = autosaveIndicator({ status: 'saved', backend }, 'hi');
    assert.equal(ind.text, 'सेव हो गया ✓');
    assert.doesNotMatch(ind.text, BACKEND_LEAK);
  }
  // Even opt-in error detail is stripped of a backend name.
  const err = { hi: 'सेव नहीं हुआ (indexeddb)', en: 'Save failed (indexeddb)' };
  const ind = autosaveIndicator({ status: 'error', error: err }, 'hi', {
    useErrorDetail: true,
  });
  assert.equal(ind.text, 'सेव नहीं हुआ');
  assert.doesNotMatch(ind.detail, BACKEND_LEAK);
});

test('error detail: generic text by default, localised detail on opt-in', () => {
  const quota = {
    hi: 'फ़ोन/ब्राउज़र में जगह भर गई है — कुछ पुराने प्रोजेक्ट हटाओ, फिर सेव होगा।',
    en: 'Storage is full — delete some old projects, then saving will work.',
    hinglish: 'Phone/browser mein jagah bhar gayi hai.',
  };
  const generic = autosaveIndicator({ status: 'error', error: quota }, 'hi');
  assert.equal(generic.text, 'सेव नहीं हुआ — फिर कोशिश करो');
  assert.equal(generic.detail, quota.hi);
  assert.equal(generic.isError, true);
  const detailed = autosaveIndicator({ status: 'error', error: quota }, 'hi', {
    useErrorDetail: true,
  });
  assert.equal(detailed.text, quota.hi);
});

test('state aliases and junk normalise safely', () => {
  assert.equal(normalizeSaveState('pending'), 'saving');
  assert.equal(normalizeSaveState('dirty'), 'saving');
  assert.equal(normalizeSaveState('success'), 'saved');
  assert.equal(normalizeSaveState('failed'), 'error');
  assert.equal(normalizeSaveState({ status: 'saved' }), 'saved');
  assert.equal(normalizeSaveState({ state: 'error' }), 'error');
  assert.equal(normalizeSaveState('nonsense'), 'idle');
  assert.equal(normalizeSaveState(null), 'idle');
  assert.equal(normalizeSaveState(undefined), 'idle');
  assert.equal(autosaveIndicator(null, 'hi').visible, false);
});

test('indicator shape: role/aria-live for #save-status, label mirrors text', () => {
  const ind = autosaveIndicator('saving', 'hi');
  assert.equal(ind.status, 'saving');
  assert.equal(ind.label, ind.text);
  assert.equal(ind.visible, true);
  assert.equal(ind.isError, false);
  assert.equal(ind.role, 'status');
  assert.equal(ind.ariaLive, 'polite');
});

// ---- formatSavedTime --------------------------------------------------------

test('formatSavedTime: local clock, relative with now, invalid is empty', () => {
  const at = new Date(2026, 0, 1, 15, 42, 0); // local time, TZ-independent
  assert.equal(formatSavedTime(at, 'hi'), '3:42 PM');
  assert.equal(formatSavedTime(at.getTime(), 'en'), '3:42 PM');
  assert.equal(formatSavedTime(new Date(2026, 0, 1, 0, 5), 'hi'), '12:05 AM');
  assert.equal(formatSavedTime(new Date(2026, 0, 1, 12, 0), 'hi'), '12:00 PM');

  const now = at.getTime();
  assert.equal(formatSavedTime(now - 5_000, 'hi', now), 'अभी-अभी');
  assert.equal(formatSavedTime(now - 5_000, 'en', now), 'just now');
  assert.equal(formatSavedTime(now - 5 * 60_000, 'hi', now), '5 मिनट पहले');
  assert.equal(formatSavedTime(now - 5 * 60_000, 'hinglish', now), '5 minute pehle');
  // Older than an hour falls back to the clock.
  assert.equal(formatSavedTime(now - 2 * 3600_000, 'hi', now), '1:42 PM');

  for (const bad of [undefined, null, NaN, 'not a date', {}]) {
    assert.equal(formatSavedTime(bad, 'hi'), '');
  }
});

test('saved indicator: exact text by default, time appended only on opt-in', () => {
  const at = new Date(2026, 0, 1, 15, 42, 0).getTime();
  const plain = autosaveIndicator({ status: 'saved', savedAt: at }, 'hi');
  assert.equal(plain.text, 'सेव हो गया ✓');
  assert.equal(plain.savedTime, '3:42 PM');
  const timed = autosaveIndicator({ status: 'saved', savedAt: at }, 'hi', {
    includeTime: true,
  });
  assert.equal(timed.text, 'सेव हो गया ✓ · 3:42 PM');
  // updatedAt (storage saveProject result field) is accepted too.
  assert.equal(
    autosaveIndicator({ status: 'saved', updatedAt: at }, 'hi').savedTime,
    '3:42 PM'
  );
});

// ---- Debounced controller ---------------------------------------------------

test('controller: saving is debounced, rapid edits coalesce to one emission', () => {
  const timers = fakeTimers();
  const seen = [];
  const ind = createAutosaveIndicator((i) => seen.push(i.text), 300, timers);
  assert.deepEqual(seen, []); // nothing at construction
  assert.equal(ind.state, 'idle');

  ind.saving();
  timers.tick(200);
  ind.saving(); // resets the quiet window
  timers.tick(200);
  assert.deepEqual(seen, []); // still inside the second window
  assert.equal(ind.pending, true);
  timers.tick(100);
  assert.deepEqual(seen, ['सेव हो रहा है…']);
  assert.equal(ind.state, 'saving');
  assert.equal(ind.pending, false);

  ind.saving(); // already showing: no duplicate emission
  timers.tick(1000);
  assert.deepEqual(seen, ['सेव हो रहा है…']);
});

test('controller: fast save never flashes saving; saved/error emit at once', () => {
  const timers = fakeTimers();
  const seen = [];
  const ind = createAutosaveIndicator((i, status) => seen.push(status), 300, timers);

  ind.saving();
  timers.tick(50);
  ind.saved(); // cancels the pending 'saving…'
  timers.tick(1000);
  assert.deepEqual(seen, ['saved']);
  assert.equal(ind.current.text, 'सेव हो गया ✓');

  ind.saving();
  timers.tick(300);
  ind.error(new Error('boom'));
  assert.deepEqual(seen, ['saved', 'saving', 'error']);
  assert.equal(ind.current.text, 'सेव नहीं हुआ — फिर कोशिश करो');
  assert.doesNotMatch(ind.current.text, BACKEND_LEAK);
});

test('controller: flush emits pending saving now, cancel drops it silently', () => {
  const timers = fakeTimers();
  const seen = [];
  const ind = createAutosaveIndicator((i) => seen.push(i.status), 300, timers);
  ind.flush(); // nothing pending: no-op
  assert.deepEqual(seen, []);

  ind.saving();
  ind.flush();
  assert.deepEqual(seen, ['saving']);
  timers.tick(1000);
  assert.deepEqual(seen, ['saving']); // timer was cleared, no second emit

  ind.saved();
  ind.saving();
  ind.cancel();
  timers.tick(1000);
  assert.deepEqual(seen, ['saving', 'saved']);
  assert.equal(timers.pendingCount, 0);
});

test('controller: delay 0 is synchronous; options-object form works', () => {
  const seen = [];
  const ind = createAutosaveIndicator((i) => seen.push(i.status), 0);
  ind.saving();
  assert.deepEqual(seen, ['saving']);

  const timers = fakeTimers();
  const seen2 = [];
  const ind2 = createAutosaveIndicator((i) => seen2.push(i.text), {
    delayMs: 100,
    lang: 'en',
    ...timers,
  });
  ind2.set('pending'); // alias routes through the debounce
  timers.tick(100);
  assert.deepEqual(seen2, ['Saving…']);
  ind2.set({ status: 'saved' });
  assert.deepEqual(seen2, ['Saving…', 'Saved ✓']);
  ind2.set('failed');
  assert.equal(seen2.at(-1), 'Save failed — try again');
  ind2.set('idle');
  assert.equal(seen2.at(-1), '');
  ind2.idle(); // already idle: no duplicate
  assert.equal(seen2.filter((t) => t === '').length, 1);
});

test('controller: setLang re-emits visible state, idle stays silent', () => {
  const seen = [];
  const ind = createAutosaveIndicator((i) => seen.push(i.text), 0, { lang: 'hi' });
  ind.setLang('en'); // idle: nothing visible to re-emit
  assert.deepEqual(seen, []);
  ind.saved();
  assert.deepEqual(seen, ['Saved ✓']);
  ind.setLang('hinglish');
  assert.deepEqual(seen, ['Saved ✓', 'Save ho gaya ✓']);
  ind.setLang('hinglish'); // same lang: no-op
  assert.equal(seen.length, 2);
});

test('controller: onChange is required', () => {
  assert.throws(() => createAutosaveIndicator(null), TypeError);
  assert.throws(() => createAutosaveIndicator('x'), TypeError);
});

// ---- applySaveIndicator ------------------------------------------------------

test('applySaveIndicator swaps #save-status text, hidden, data-status', () => {
  const el = { dataset: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
  applySaveIndicator(el, 'saving', 'hi');
  assert.equal(el.textContent, 'सेव हो रहा है…');
  assert.equal(el.hidden, false);
  assert.equal(el.dataset.status, 'saving');
  assert.equal(el.attrs.role, 'status');
  assert.equal(el.attrs['aria-live'], 'polite');

  // The F14 swap: saved shows the check, never the backend.
  applySaveIndicator(el, { status: 'saved', backend: 'indexeddb' }, 'hi');
  assert.equal(el.textContent, 'सेव हो गया ✓');
  assert.doesNotMatch(el.textContent, BACKEND_LEAK);

  applySaveIndicator(el, 'idle', 'hi');
  assert.equal(el.textContent, '');
  assert.equal(el.hidden, true);

  // Ready-made indicator objects pass through; missing element is safe.
  const ind = autosaveIndicator('error', 'hi');
  assert.equal(applySaveIndicator(el, ind), ind);
  assert.equal(el.textContent, 'सेव नहीं हुआ — फिर कोशिश करो');
  assert.equal(applySaveIndicator(null, 'saved', 'hi'), null);
});
