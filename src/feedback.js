// Kheluma pilot feedback form logic — Wave 3 Task 50.
//

import { triTable } from './strings.js'; // Task 171: compact [hi, en, hinglish] rows

export const FEEDBACK_VERSION = 1;
export const FEEDBACK_STORAGE_KEY = 'kheluma-pilot-feedback';
export const RATING_MIN = 1;
export const RATING_MAX = 5;
export const MAX_EASY_CHARS = 500;
export const MAX_HARD_CHARS = 500;
export const MAX_PHONE_CHARS = 60;
export const DEFAULT_FEEDBACK_LANG = 'hi';
export const FEEDBACK_LANGS = ['hi', 'en', 'hinglish'];

export const FEEDBACK_LABELS = triTable({
  title: ['खेलुमा पायलट — तुम्हारी राय', 'Kheluma pilot — your feedback', 'Kheluma pilot — tumhari raay'],
  rating: ['रेटिंग', 'Rating', 'Rating'],
  easy: ['क्या आसान था', 'What was easy', 'Kya aasan tha'],
  hard: ['क्या मुश्किल था', 'What was hard', 'Kya mushkil tha'],
  phoneModel: ['फ़ोन मॉडल', 'Phone model', 'Phone model'],
  returnAgain: ['दोबारा आओगे', 'Would you come back', 'Dobara aaoge'],
  yes: ['हाँ', 'Yes', 'Haan'],
  no: ['ना', 'No', 'Na'],
  notGiven: ['(नहीं बताया)', '(not given)', '(nahi bataya)'],
  errRating: ['रेटिंग 1 से 5 के बीच का पूरा नंबर होनी चाहिए।', 'Rating must be a whole number from 1 to 5.', 'Rating 1 se 5 ke beech ka poora number hona chahiye.'],
  errEasyLong: [`“क्या आसान था” ${MAX_EASY_CHARS} अक्षरों से लंबा नहीं होना चाहिए।`, `"What was easy" must be at most ${MAX_EASY_CHARS} characters.`, `"Kya aasan tha" ${MAX_EASY_CHARS} aksharon se lamba nahi hona chahiye.`],
  errHardLong: [`“क्या मुश्किल था” ${MAX_HARD_CHARS} अक्षरों से लंबा नहीं होना चाहिए।`, `"What was hard" must be at most ${MAX_HARD_CHARS} characters.`, `"Kya mushkil tha" ${MAX_HARD_CHARS} aksharon se lamba nahi hona chahiye.`],
  errPhoneLong: [`फ़ोन मॉडल ${MAX_PHONE_CHARS} अक्षरों से लंबा नहीं होना चाहिए।`, `Phone model must be at most ${MAX_PHONE_CHARS} characters.`, `Phone model ${MAX_PHONE_CHARS} aksharon se lamba nahi hona chahiye.`],
  errReturnAgain: ['“दोबारा आओगे” का जवाब हाँ या ना में दो।', 'Answer "would you come back" with yes or no.', '"Dobara aaoge" ka jawab haan ya na me do.'],
  errNotText: ['ये जवाब शब्दों में होना चाहिए।', 'This answer must be text.', 'Ye jawab shabdon me hona chahiye.'],
});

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

/** HTML text/attribute ke liye escape — user-typed feedback
 * page mein wapas jaane se pehle isse guzre. null/undefined -> ''. */
export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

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
 * Raw feedback validate karo: rating zaroori whole number 1-5
 * (string reject), easy/hard/phoneModel optional text (trim ke
 * baad cap), returnAgain zaroori boolean ya haan/na/yes/no.
 * Returns {ok, errors:[{field,code,message}], value} — value saaf
 * feedback jab ok, warna null. Unknown fields ignore hote hain.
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
    if (raw.length > 8192) { // Task 195: regex/trim se pehle cap
      fail(field, 'too-long', longMessage);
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

/** Copy-to-clipboard plain-text summary (Hindi labels default).
 * Invalid input par KhelumaFeedbackError throw — galat form ka
 * summary sahi jaisa kabhi nahi banta. Phone line na ho to gayab. */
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

/** Valid feedback storage se save karo: {saved, reason?}.
 * Invalid par throw. nowIso test ke liye injectable. */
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

/** Saved feedback load karo, ya null (adapter nahi / kuch save
 * nahi / record kharab) — kharab record aadha trust kabhi nahi. */
export function loadFeedback(storage = null) {
  const ops = adapterOps(storage);
  if (!ops) return null;
  let raw;
  try {
    raw = ops.get(FEEDBACK_STORAGE_KEY);
  } catch {
    return null;
  }
  if (typeof raw !== 'string' || raw === '' || raw.length > 8192) return null; // Task 195 cap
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
