// Kheluma pilot scorecard tally logic — Wave 11 Task 119.
//
// Local-only counting tool for the founding-pilot gate defined in
// docs/PILOT-SCORECARD.md. The five gate criteria are fixed there and
// are NOT redefined here:
//   10 creators tried · >=7 published unaided in <30 min ·
//   >=3 shared/remixed · >=2 returned for a 2nd session ·
//   >=1 paid commitment through the approved payment path only.
// The real-phone pass is a separate owed check, tracked alongside the
// gate; "overall ready" needs both, but the gate itself stays the five.
//
// Honesty rules baked in:
//   - The empty tally is all zeros. No sample/fake data anywhere.
//   - Counts are shown as entered (never capped down to the target);
//     only the progress-bar percent is capped at 100.
//   - Bad input (negative, fractional, NaN, text) sanitises to a safe
//     whole count instead of inflating the tally.
//
// Pure functions only; storage is the caller's adapter (localStorage in
// the page, a Map/fake in tests). Vanilla JS, no dependencies.
// scorecard-tally.html inlines a copy of this file (file:// safe, zero
// external refs); test/scorecard-tally.test.js pins the copy to this
// source so the two cannot drift.

export const TALLY_VERSION = 1;
export const TALLY_STORAGE_KEY = 'kheluma-scorecard-tally-v1';

// The five gate criteria, in scorecard order. Targets are the locked
// pilot gate; changing them here would move the goalposts.
// Frozen: goalposts runtime par badal kar gate PASS nahi ban sakta.
export const GATE_CRITERIA = Object.freeze([
  Object.freeze({ key: 'tried', target: 10, labelHi: 'गेम बनाने वाले जिन्होंने खेलुमा आज़माया' }),
  Object.freeze({ key: 'published', target: 7, labelHi: 'बिना मदद 30 मिनट से कम में गेम शेयर किया' }),
  Object.freeze({ key: 'shared', target: 3, labelHi: 'गेम का लिंक शेयर किया या रीमिक्स किया' }),
  Object.freeze({ key: 'returned', target: 2, labelHi: 'दोबारा आए' }),
  Object.freeze({ key: 'paid', target: 1, labelHi: 'पैसे देने का वादा (सिर्फ़ मंज़ूर भुगतान रास्ते से)' }),
]);

// Count cap: sabse bada target 10 hai; 1e308 jaisi value roko.
export const MAX_TALLY_COUNT = 1_000_000;
// Stored record ki hadd: asli record ~150 chars ka hai.
const MAX_TALLY_RECORD_CHARS = 4096;

/** The honest starting point: every count 0, real-phone not passed. */
export function emptyTally() {
  return {
    tried: 0,
    published: 0,
    shared: 0,
    returned: 0,
    paid: 0,
    realPhonePass: false,
  };
}

// One count: only a finite number counts, floored, never below 0.
// Anything else (text, NaN, null, objects) is 0 — never a guess upward.
function cleanCount(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.min(MAX_TALLY_COUNT, Math.max(0, Math.floor(value)));
}

/**
 * Sanitise raw input (form values already Number()-converted, or a
 * stored record) into a tally. Unknown fields are dropped; missing or
 * invalid counts become 0; realPhonePass is true only for exactly true.
 */
export function normalizeTally(input) {
  const tally = emptyTally();
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    return tally;
  }
  for (const { key } of GATE_CRITERIA) {
    try {
      tally[key] = cleanCount(input[key]);
    } catch {
      tally[key] = 0; // hostile getter: wo count 0, baaki bachein
    }
  }
  try {
    tally.realPhonePass = input.realPhonePass === true;
  } catch {
    tally.realPhonePass = false;
  }
  return tally;
}

/**
 * Evaluate a tally against the gate.
 * Returns {
 *   criteria: [{ key, labelHi, actual, target, met, remaining, percent }],
 *   metCount,            // how many of the five criteria are met
 *   gatePass,            // all five criteria met (the scorecard gate)
 *   realPhonePass,       // the separate real-phone check
 *   overallPass,         // gatePass && realPhonePass
 *   tally,               // the sanitised tally that was evaluated
 * }
 * percent is capped at 100 for bars; actual is never capped.
 */
export function evaluateGate(input) {
  const tally = normalizeTally(input);
  const criteria = GATE_CRITERIA.map(({ key, target, labelHi }) => {
    const actual = tally[key];
    return {
      key,
      labelHi,
      actual,
      target,
      met: actual >= target,
      remaining: Math.max(0, target - actual),
      percent: Math.min(100, Math.round((actual / target) * 100)),
    };
  });
  const metCount = criteria.filter((c) => c.met).length;
  const gatePass = metCount === criteria.length;
  return {
    criteria,
    metCount,
    gatePass,
    realPhonePass: tally.realPhonePass,
    overallPass: gatePass && tally.realPhonePass,
    tally,
  };
}

// --- Optional storage adapter -------------------------------------------------
// Same adapter shape as src/feedback.js: getItem/setItem/removeItem
// (localStorage) or get/set/delete (a Map). No adapter -> nothing is
// persisted and the caller is told so.

function adapterOps(storage) {
  if (!storage || typeof storage !== 'object') return null;
  try {
    return adapterOpsInner(storage);
  } catch {
    return null; // getter/proxy wala storage object
  }
}

function adapterOpsInner(storage) {
  if (
    typeof storage.getItem === 'function' &&
    typeof storage.setItem === 'function' &&
    typeof storage.removeItem === 'function'
  ) {
    return {
      get: (k) => storage.getItem(k),
      set: (k, v) => storage.setItem(k, v),
      remove: (k) => storage.removeItem(k),
    };
  }
  if (
    typeof storage.get === 'function' &&
    typeof storage.set === 'function' &&
    typeof storage.delete === 'function'
  ) {
    return {
      get: (k) => storage.get(k),
      set: (k, v) => storage.set(k, v),
      remove: (k) => storage.delete(k),
    };
  }
  return null;
}

/** Save the sanitised tally through `storage`. Returns { saved, reason? }. */
export function saveTally(input, storage = null) {
  const ops = adapterOps(storage);
  if (!ops) return { saved: false, reason: 'no-storage' };
  const record = { version: TALLY_VERSION, tally: normalizeTally(input) };
  try {
    ops.set(TALLY_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Quota / privacy mode: page ka render na tute, sach batao.
    return { saved: false, reason: 'storage-error' };
  }
  return { saved: true, key: TALLY_STORAGE_KEY };
}

/**
 * Load a saved tally through `storage`. Returns the sanitised tally, or
 * the all-zero empty tally when there is no adapter, nothing saved, or
 * the record is corrupt — a corrupt record never half-trusts counts.
 */
export function loadTally(storage = null) {
  const ops = adapterOps(storage);
  if (!ops) return emptyTally();
  let raw;
  try {
    raw = ops.get(TALLY_STORAGE_KEY);
  } catch {
    return emptyTally();
  }
  if (typeof raw !== 'string' || raw === '' || raw.length > MAX_TALLY_RECORD_CHARS) {
    return emptyTally(); // vishaal/corrupt record parse hi nahi hota
  }
  let record;
  try {
    record = JSON.parse(raw);
  } catch {
    return emptyTally();
  }
  if (!record || typeof record !== 'object' || record.version !== TALLY_VERSION) {
    return emptyTally();
  }
  return normalizeTally(record.tally);
}

/** Remove the saved tally through `storage`. Returns { cleared }. */
export function clearTally(storage = null) {
  const ops = adapterOps(storage);
  if (!ops) return { cleared: false, reason: 'no-storage' };
  try {
    ops.remove(TALLY_STORAGE_KEY);
  } catch {
    return { cleared: false, reason: 'storage-error' };
  }
  return { cleared: true, key: TALLY_STORAGE_KEY };
}
