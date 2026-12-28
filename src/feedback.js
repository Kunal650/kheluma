// Kheluma pilot feedback form logic — Wave 3 Task 50.
//
// Local-only pilot feedback: rating 1-5, kya asaan tha, kya mushkil tha,
// phone model (optional), dobara aaoge haan/na.
//
// Design:
//   - Pure functions only. This module never talks to a server and holds
//     no state of its own; the summary is plain text the creator/tutor
//     can copy and paste wherever they choose.
//   - Storage is the caller's choice: pass any adapter object with
//     getItem/setItem/removeItem (or get/set/delete) to save/load/clear.
//     With no adapter, nothing is saved and that is reported honestly.
//   - Own label tables (hi / en / hinglish) live here, not in strings.js,
//     so this module can be dropped in without touching the UI strings.
//   - Validation rejects bad input instead of silently fixing it:
//     a rating outside 1-5 or an over-long answer is an error the form
//     can show, never a quietly truncated value.
//
// Vanilla JS, no dependencies, browser + Node compatible.

export const FEEDBACK_VERSION = 1;
export const FEEDBACK_STORAGE_KEY = 'kheluma-pilot-feedback';
export const RATING_MIN = 1;
export const RATING_MAX = 5;
export const MAX_EASY_CHARS = 500;
export const MAX_HARD_CHARS = 500;
export const MAX_PHONE_CHARS = 60;
export const DEFAULT_FEEDBACK_LANG = 'hi';
export const FEEDBACK_LANGS = ['hi', 'en', 'hinglish'];

// Label tables. All three MUST carry identical key sets (tested).
export const FEEDBACK_LABELS = {
  hi: {
    title: 'खेलुमा पायलट — तुम्हारी राय',
    rating: 'रेटिंग',
    easy: 'क्या आसान था',
    hard: 'क्या मुश्किल था',
    phoneModel: 'फ़ोन मॉडल',
    returnAgain: 'दोबारा आओगे',
    yes: 'हाँ',
    no: 'ना',
    notGiven: '(नहीं बताया)',
    errRating: 'रेटिंग 1 से 5 के बीच का पूरा नंबर होनी चाहिए।',
    errEasyLong: `“क्या आसान था” ${MAX_EASY_CHARS} अक्षरों से लंबा नहीं होना चाहिए।`,
    errHardLong: `“क्या मुश्किल था” ${MAX_HARD_CHARS} अक्षरों से लंबा नहीं होना चाहिए।`,
    errPhoneLong: `फ़ोन मॉडल ${MAX_PHONE_CHARS} अक्षरों से लंबा नहीं होना चाहिए।`,
    errReturnAgain: '“दोबारा आओगे” का जवाब हाँ या ना में दो।',
    errNotText: 'ये जवाब शब्दों में होना चाहिए।',
  },
  en: {
    title: 'Kheluma pilot — your feedback',
    rating: 'Rating',
    easy: 'What was easy',
    hard: 'What was hard',
    phoneModel: 'Phone model',
    returnAgain: 'Would you come back',
    yes: 'Yes',
    no: 'No',
    notGiven: '(not given)',
    errRating: 'Rating must be a whole number from 1 to 5.',
    errEasyLong: `"What was easy" must be at most ${MAX_EASY_CHARS} characters.`,
    errHardLong: `"What was hard" must be at most ${MAX_HARD_CHARS} characters.`,
    errPhoneLong: `Phone model must be at most ${MAX_PHONE_CHARS} characters.`,
    errReturnAgain: 'Answer "would you come back" with yes or no.',
    errNotText: 'This answer must be text.',
  },
  hinglish: {
    title: 'Kheluma pilot — tumhari raay',
    rating: 'Rating',
    easy: 'Kya aasan tha',
    hard: 'Kya mushkil tha',
    phoneModel: 'Phone model',
    returnAgain: 'Dobara aaoge',
    yes: 'Haan',
    no: 'Na',
    notGiven: '(nahi bataya)',
    errRating: 'Rating 1 se 5 ke beech ka poora number hona chahiye.',
    errEasyLong: `"Kya aasan tha" ${MAX_EASY_CHARS} aksharon se lamba nahi hona chahiye.`,
    errHardLong: `"Kya mushkil tha" ${MAX_HARD_CHARS} aksharon se lamba nahi hona chahiye.`,
    errPhoneLong: `Phone model ${MAX_PHONE_CHARS} aksharon se lamba nahi hona chahiye.`,
    errReturnAgain: '"Dobara aaoge" ka jawab haan ya na me do.',
    errNotText: 'Ye jawab shabdon me hona chahiye.',
  },
};

/** True when `lang` is one of the supported label languages. */
export function isFeedbackLang(lang) {
  return FEEDBACK_LANGS.includes(lang);
}

/** Return `lang` if supported, otherwise the Hindi-first default. */
export function normalizeFeedbackLang(lang) {
  return isFeedbackLang(lang) ? lang : DEFAULT_FEEDBACK_LANG;
}

/** Labels for `lang` (falls back to Hindi for unknown languages). */
export function feedbackLabels(lang) {
  return FEEDBACK_LABELS[normalizeFeedbackLang(lang)];
}

/**
 * Escape a value for safe insertion into HTML text/attribute content.
 * Feedback is user-typed, so anything rendered back into a page must go
 * through this first. Non-strings are stringified; null/undefined -> ''.
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Strip control characters (keeping \n and \t) so pasted text cannot
// smuggle terminal escapes or invisible junk into the summary.
function cleanText(value) {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
}

const YES_WORDS = new Set(['haan', 'ha', 'yes', 'y', 'true', 'हाँ', 'हां']);
const NO_WORDS = new Set(['na', 'nahi', 'nahin', 'no', 'n', 'false', 'ना', 'नहीं']);

function normalizeReturnAgain(value) {
  if (value === true || value === false) return value;
  if (typeof value === 'string') {
    const word = value.trim().toLowerCase();
    if (YES_WORDS.has(word)) return true;
    if (NO_WORDS.has(word)) return false;
  }
  return undefined;
}

/**
 * Validate raw feedback input.
 *
 * Input fields:
 *   rating      required, whole number 1-5 (strings are rejected)
 *   easy        optional text, at most MAX_EASY_CHARS after trimming
 *   hard        optional text, at most MAX_HARD_CHARS after trimming
 *   phoneModel  optional text, at most MAX_PHONE_CHARS after trimming
 *   returnAgain required, boolean or haan/na/yes/no (case-insensitive)
 *
 * Returns { ok, errors, value } where errors is a list of
 * { field, code, message } (message in `lang`) and value is the cleaned
 * feedback { rating, easy, hard, phoneModel, returnAgain } when ok,
 * otherwise null. Unknown extra fields are ignored, never carried over.
 */
export function validateFeedback(input, lang = DEFAULT_FEEDBACK_LANG) {
  const labels = feedbackLabels(lang);
  const errors = [];
  const fail = (field, code, message) => errors.push({ field, code, message });

  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    fail('rating', 'rating-invalid', labels.errRating);
    fail('returnAgain', 'return-again-invalid', labels.errReturnAgain);
    return { ok: false, errors, value: null };
  }

  const { rating } = input;
  if (
    typeof rating !== 'number' ||
    !Number.isInteger(rating) ||
    rating < RATING_MIN ||
    rating > RATING_MAX
  ) {
    fail('rating', 'rating-invalid', labels.errRating);
  }

  const textField = (field, maxChars, longMessage) => {
    const raw = input[field];
    if (raw === undefined || raw === null) return '';
    if (typeof raw !== 'string') {
      fail(field, 'not-text', labels.errNotText);
      return '';
    }
    const cleaned = cleanText(raw);
    if (cleaned.length > maxChars) {
      fail(field, 'too-long', longMessage);
      return '';
    }
    return cleaned;
  };

  const easy = textField('easy', MAX_EASY_CHARS, labels.errEasyLong);
  const hard = textField('hard', MAX_HARD_CHARS, labels.errHardLong);
  const phoneModel = textField('phoneModel', MAX_PHONE_CHARS, labels.errPhoneLong);

  const returnAgain = normalizeReturnAgain(input.returnAgain);
  if (returnAgain === undefined) {
    fail('returnAgain', 'return-again-invalid', labels.errReturnAgain);
  }

  if (errors.length > 0) return { ok: false, errors, value: null };
  return {
    ok: true,
    errors,
    value: { rating, easy, hard, phoneModel, returnAgain },
  };
}

/** True when `input` is valid feedback. */
export function isValidFeedback(input) {
  return validateFeedback(input).ok;
}

function invalidError(errors) {
  const err = new Error(
    `Invalid feedback: ${errors.map((e) => `${e.field} (${e.code})`).join(', ')}`,
  );
  err.name = 'KhelumaFeedbackError';
  err.code = 'FEEDBACK_INVALID';
  err.errors = errors;
  return err;
}

/**
 * Build the copy-to-clipboard plain-text summary (Hindi labels by
 * default). Throws a KhelumaFeedbackError (with .errors) on invalid
 * input — an invalid form must never produce a summary that looks fine.
 * The optional phone model line is omitted entirely when not given.
 */
export function buildFeedbackSummary(input, lang = DEFAULT_FEEDBACK_LANG) {
  const labels = feedbackLabels(lang);
  const { ok, errors, value } = validateFeedback(input, lang);
  if (!ok) throw invalidError(errors);

  const stars = '★'.repeat(value.rating) + '☆'.repeat(RATING_MAX - value.rating);
  const lines = [
    labels.title,
    `${labels.rating}: ${value.rating}/${RATING_MAX} ${stars}`,
    `${labels.easy}: ${value.easy || labels.notGiven}`,
    `${labels.hard}: ${value.hard || labels.notGiven}`,
  ];
  if (value.phoneModel) lines.push(`${labels.phoneModel}: ${value.phoneModel}`);
  lines.push(
    `${labels.returnAgain}: ${value.returnAgain ? labels.yes : labels.no}`,
  );
  return lines.join('\n');
}

// --- Optional storage adapter -------------------------------------------------
// An adapter is any object with getItem/setItem/removeItem, or with
// get/set/delete (a Map works). No adapter -> nothing is persisted and
// the caller is told so; this module never reaches for a global store.

function adapterOps(storage) {
  if (!storage || typeof storage !== 'object') return null;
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

/**
 * Save valid feedback through `storage`. Returns { saved, reason? }.
 * Throws on invalid feedback (same error as buildFeedbackSummary).
 * `nowIso` is injectable for tests; defaults to the current time.
 */
export function saveFeedback(input, storage = null, nowIso = null) {
  const { ok, errors, value } = validateFeedback(input);
  if (!ok) throw invalidError(errors);
  const ops = adapterOps(storage);
  if (!ops) return { saved: false, reason: 'no-storage' };
  const record = {
    version: FEEDBACK_VERSION,
    savedAt: nowIso ?? new Date().toISOString(),
    feedback: value,
  };
  ops.set(FEEDBACK_STORAGE_KEY, JSON.stringify(record));
  return { saved: true, key: FEEDBACK_STORAGE_KEY };
}

/**
 * Load previously saved feedback through `storage`.
 * Returns the cleaned feedback object, or null when there is no adapter,
 * nothing saved, or the saved record is unreadable/invalid — a corrupt
 * record is reported as "nothing saved", never half-trusted.
 */
export function loadFeedback(storage = null) {
  const ops = adapterOps(storage);
  if (!ops) return null;
  let raw;
  try {
    raw = ops.get(FEEDBACK_STORAGE_KEY);
  } catch {
    return null;
  }
  if (typeof raw !== 'string' || raw === '') return null;
  let record;
  try {
    record = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!record || typeof record !== 'object' || record.version !== FEEDBACK_VERSION) {
    return null;
  }
  const { ok, value } = validateFeedback(record.feedback);
  return ok ? value : null;
}

/** Remove saved feedback through `storage`. Returns { cleared }. */
export function clearFeedback(storage = null) {
  const ops = adapterOps(storage);
  if (!ops) return { cleared: false, reason: 'no-storage' };
  ops.remove(FEEDBACK_STORAGE_KEY);
  return { cleared: true, key: FEEDBACK_STORAGE_KEY };
}
