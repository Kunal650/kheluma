// Wave 3 Task 50: local pilot feedback form logic (src/feedback.js).
// Run: node --test test/feedback.test.js
//
// Covers: validation (bad rating / oversize / wrong types rejected, not
// silently fixed), summary format in hi/en/hinglish, HTML escaping,
// optional storage adapter (both shapes), and the local-only guarantee:
// the source must contain no network API at all.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  FEEDBACK_LABELS,
  FEEDBACK_LANGS,
  FEEDBACK_STORAGE_KEY,
  MAX_EASY_CHARS,
  MAX_HARD_CHARS,
  MAX_PHONE_CHARS,
  buildFeedbackSummary,
  clearFeedback,
  escapeHtml,
  feedbackLabels,
  isFeedbackLang,
  isValidFeedback,
  loadFeedback,
  normalizeFeedbackLang,
  saveFeedback,
  validateFeedback,
} from '../src/feedback.js';

const good = {
  rating: 4,
  easy: 'Template se shuru karna asaan tha',
  hard: 'Share button dhundhne mein time laga',
  phoneModel: 'Poco X6 5G',
  returnAgain: true,
};

// --- Labels -------------------------------------------------------------------

test('label tables: hi/en/hinglish carry identical key sets', () => {
  assert.deepEqual(FEEDBACK_LANGS, ['hi', 'en', 'hinglish']);
  const hiKeys = Object.keys(FEEDBACK_LABELS.hi).sort();
  for (const lang of FEEDBACK_LANGS) {
    assert.deepEqual(Object.keys(FEEDBACK_LABELS[lang]).sort(), hiKeys, lang);
    for (const [key, value] of Object.entries(FEEDBACK_LABELS[lang])) {
      assert.equal(typeof value, 'string', `${lang}.${key}`);
      assert.ok(value.trim().length > 0, `${lang}.${key} empty`);
    }
  }
});

test('language helpers: Hindi-first default, unknown falls back to hi', () => {
  assert.equal(isFeedbackLang('hi'), true);
  assert.equal(isFeedbackLang('hinglish'), true);
  assert.equal(isFeedbackLang('fr'), false);
  assert.equal(isFeedbackLang(undefined), false);
  assert.equal(normalizeFeedbackLang('en'), 'en');
  assert.equal(normalizeFeedbackLang('xx'), 'hi');
  assert.equal(normalizeFeedbackLang(undefined), 'hi');
  assert.equal(feedbackLabels('xx'), FEEDBACK_LABELS.hi);
});

// --- Validation: happy path -----------------------------------------------------

test('valid feedback passes and is cleaned (trimmed, extras dropped)', () => {
  const { ok, errors, value } = validateFeedback({
    ...good,
    easy: '  Template asaan tha  ',
    name: 'should not survive',
    phone: '9999999999',
  });
  assert.equal(ok, true);
  assert.deepEqual(errors, []);
  assert.deepEqual(value, { ...good, easy: 'Template asaan tha' });
  assert.equal(isValidFeedback(good), true);
});

test('optional fields may be omitted or empty', () => {
  const { ok, value } = validateFeedback({ rating: 5, returnAgain: false });
  assert.equal(ok, true);
  assert.deepEqual(value, {
    rating: 5,
    easy: '',
    hard: '',
    phoneModel: '',
    returnAgain: false,
  });
  assert.equal(
    validateFeedback({ rating: 1, easy: null, hard: undefined, returnAgain: 'na' }).ok,
    true,
  );
});

test('returnAgain accepts boolean and haan/na/yes/no spellings', () => {
  for (const yes of [true, 'haan', 'Haan', ' HAAN ', 'yes', 'Yes', 'हाँ']) {
    const { ok, value } = validateFeedback({ rating: 3, returnAgain: yes });
    assert.equal(ok, true, JSON.stringify(yes));
    assert.equal(value.returnAgain, true);
  }
  for (const no of [false, 'na', 'NA', 'nahi', 'no', 'ना', 'नहीं']) {
    const { ok, value } = validateFeedback({ rating: 3, returnAgain: no });
    assert.equal(ok, true, JSON.stringify(no));
    assert.equal(value.returnAgain, false);
  }
});

test('control characters are stripped from text answers', () => {
  const { ok, value } = validateFeedback({
    rating: 2,
    easy: 'theek\u0007 tha\u001B[31m',
    returnAgain: true,
  });
  assert.equal(ok, true);
  assert.equal(value.easy, 'theek tha[31m');
});

// --- Validation: rejections -----------------------------------------------------

test('bad ratings are rejected, never coerced', () => {
  const bad = [0, 6, -1, 3.5, '5', '4', NaN, Infinity, null, undefined, true, {}, []];
  for (const rating of bad) {
    const { ok, errors, value } = validateFeedback({ rating, returnAgain: true });
    assert.equal(ok, false, `rating=${String(rating)}`);
    assert.equal(value, null);
    assert.ok(errors.some((e) => e.field === 'rating' && e.code === 'rating-invalid'));
  }
  // Boundaries themselves are fine.
  assert.equal(validateFeedback({ rating: 1, returnAgain: true }).ok, true);
  assert.equal(validateFeedback({ rating: 5, returnAgain: true }).ok, true);
});

test('oversize text is rejected, not truncated', () => {
  const cases = [
    ['easy', MAX_EASY_CHARS],
    ['hard', MAX_HARD_CHARS],
    ['phoneModel', MAX_PHONE_CHARS],
  ];
  for (const [field, max] of cases) {
    const atMax = validateFeedback({
      rating: 4,
      returnAgain: true,
      [field]: 'a'.repeat(max),
    });
    assert.equal(atMax.ok, true, `${field} at max`);
    const over = validateFeedback({
      rating: 4,
      returnAgain: true,
      [field]: 'a'.repeat(max + 1),
    });
    assert.equal(over.ok, false, `${field} over max`);
    assert.ok(over.errors.some((e) => e.field === field && e.code === 'too-long'));
    assert.equal(over.value, null);
  }
});

test('non-text answers and bad returnAgain are rejected', () => {
  for (const field of ['easy', 'hard', 'phoneModel']) {
    const { ok, errors } = validateFeedback({
      rating: 4,
      returnAgain: true,
      [field]: 42,
    });
    assert.equal(ok, false, field);
    assert.ok(errors.some((e) => e.field === field && e.code === 'not-text'));
  }
  for (const returnAgain of [undefined, null, '', 'maybe', 'shayad', 1, 0, {}]) {
    const { ok, errors } = validateFeedback({ rating: 4, returnAgain });
    assert.equal(ok, false, `returnAgain=${String(returnAgain)}`);
    assert.ok(errors.some((e) => e.field === 'returnAgain'));
  }
});

test('non-object input is rejected with errors, not a crash', () => {
  for (const input of [null, undefined, 'feedback', 5, [good]]) {
    const { ok, errors, value } = validateFeedback(input);
    assert.equal(ok, false);
    assert.equal(value, null);
    assert.ok(errors.length >= 1);
  }
});

test('error messages come in the requested language', () => {
  const hi = validateFeedback({ rating: 9, returnAgain: '?' }, 'hi');
  assert.ok(hi.errors.every((e) => /[\u0900-\u097F]/.test(e.message)));
  const en = validateFeedback({ rating: 9, returnAgain: '?' }, 'en');
  assert.ok(en.errors.some((e) => e.message.includes('whole number')));
  const hinglish = validateFeedback({ rating: 9, returnAgain: '?' }, 'hinglish');
  assert.ok(hinglish.errors.some((e) => e.message.includes('poora number')));
});

// --- Summary --------------------------------------------------------------------

test('summary: Hindi labels by default, exact plain-text format', () => {
  const summary = buildFeedbackSummary(good);
  assert.equal(
    summary,
    [
      'खेलुमा पायलट — तुम्हारी राय',
      'रेटिंग: 4/5 ★★★★☆',
      'क्या आसान था: Template se shuru karna asaan tha',
      'क्या मुश्किल था: Share button dhundhne mein time laga',
      'फ़ोन मॉडल: Poco X6 5G',
      'दोबारा आओगे: हाँ',
    ].join('\n'),
  );
});

test('summary: hinglish and en labels, na/no wording', () => {
  const hinglish = buildFeedbackSummary({ ...good, returnAgain: 'na' }, 'hinglish');
  assert.ok(hinglish.startsWith('Kheluma pilot — tumhari raay'));
  assert.ok(hinglish.includes('Kya aasan tha:'));
  assert.ok(hinglish.includes('Kya mushkil tha:'));
  assert.ok(hinglish.includes('Dobara aaoge: Na'));

  const en = buildFeedbackSummary({ ...good, rating: 1, returnAgain: false }, 'en');
  assert.ok(en.includes('Rating: 1/5 ★☆☆☆☆'));
  assert.ok(en.includes('Would you come back: No'));
});

test('summary: empty answers say "not given", phone line omitted when absent', () => {
  const summary = buildFeedbackSummary({ rating: 5, returnAgain: true });
  assert.ok(summary.includes('क्या आसान था: (नहीं बताया)'));
  assert.ok(summary.includes('क्या मुश्किल था: (नहीं बताया)'));
  assert.ok(!summary.includes('फ़ोन मॉडल'));
  assert.ok(summary.includes('रेटिंग: 5/5 ★★★★★'));
});

test('summary: invalid input throws with structured errors', () => {
  assert.throws(
    () => buildFeedbackSummary({ rating: 7, returnAgain: true }),
    (err) => {
      assert.equal(err.name, 'KhelumaFeedbackError');
      assert.equal(err.code, 'FEEDBACK_INVALID');
      assert.ok(Array.isArray(err.errors));
      assert.ok(err.errors.some((e) => e.field === 'rating'));
      return true;
    },
  );
});

// --- Escaping -------------------------------------------------------------------

test('escapeHtml neutralises markup, quotes and ampersands', () => {
  assert.equal(
    escapeHtml('<script>alert("x")</script>'),
    '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;',
  );
  assert.equal(escapeHtml("a & b 'c'"), 'a &amp; b &#39;c&#39;');
  assert.equal(escapeHtml('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
  // Already-escaped text is escaped again, not trusted.
  assert.equal(escapeHtml('&lt;b&gt;'), '&amp;lt;b&amp;gt;');
  assert.equal(escapeHtml(''), '');
  assert.equal(escapeHtml(null), '');
  assert.equal(escapeHtml(undefined), '');
  assert.equal(escapeHtml(42), '42');
  // Devanagari passes through untouched.
  assert.equal(escapeHtml('क्या आसान था'), 'क्या आसान था');
});

// --- Storage adapter --------------------------------------------------------------

function fakeWebStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    _map: map,
  };
}

test('storage: save/load/clear round-trip via getItem-style adapter', () => {
  const storage = fakeWebStorage();
  assert.equal(loadFeedback(storage), null);
  const result = saveFeedback(good, storage, '2026-12-28T10:00:00.000Z');
  assert.deepEqual(result, { saved: true, key: FEEDBACK_STORAGE_KEY });
  assert.deepEqual(loadFeedback(storage), good);
  const raw = JSON.parse(storage._map.get(FEEDBACK_STORAGE_KEY));
  assert.equal(raw.version, 1);
  assert.equal(raw.savedAt, '2026-12-28T10:00:00.000Z');
  assert.deepEqual(clearFeedback(storage), { cleared: true, key: FEEDBACK_STORAGE_KEY });
  assert.equal(loadFeedback(storage), null);
});

test('storage: a Map works as the adapter too', () => {
  const map = new Map();
  assert.equal(saveFeedback(good, map).saved, true);
  assert.deepEqual(loadFeedback(map), good);
  assert.equal(clearFeedback(map).cleared, true);
  assert.equal(loadFeedback(map), null);
});

test('storage: no adapter means honestly not saved, never a crash', () => {
  assert.deepEqual(saveFeedback(good), { saved: false, reason: 'no-storage' });
  assert.deepEqual(saveFeedback(good, null), { saved: false, reason: 'no-storage' });
  assert.deepEqual(saveFeedback(good, {}), { saved: false, reason: 'no-storage' });
  assert.equal(loadFeedback(), null);
  assert.equal(loadFeedback(null), null);
  assert.deepEqual(clearFeedback(), { cleared: false, reason: 'no-storage' });
});

test('storage: invalid feedback is never saved', () => {
  const storage = fakeWebStorage();
  assert.throws(() => saveFeedback({ rating: 0, returnAgain: true }, storage));
  assert.equal(storage._map.size, 0);
});

test('storage: corrupt or foreign records load as null, never half-trusted', () => {
  const storage = fakeWebStorage();
  for (const raw of [
    'not json',
    '{"version":99,"feedback":{}}',
    '{"version":1,"feedback":{"rating":99,"returnAgain":true}}',
    '{"version":1}',
    '42',
  ]) {
    storage.setItem(FEEDBACK_STORAGE_KEY, raw);
    assert.equal(loadFeedback(storage), null, raw);
  }
});

// --- Local-only guarantee -----------------------------------------------------------

test('source contains no network API and no global store access', () => {
  const source = readFileSync(new URL('../src/feedback.js', import.meta.url), 'utf8');
  const banned = [
    /\bfetch\s*\(/,
    /XMLHttpRequest/,
    /WebSocket/,
    /sendBeacon/,
    /EventSource/,
    /https?:\/\//,
    /\blocalStorage\b/,
    /\bsessionStorage\b/,
    /\bindexedDB\b/,
    /navigator\s*\./,
    /document\s*\./,
    /window\s*\./,
  ];
  for (const pattern of banned) {
    assert.ok(!pattern.test(source), `feedback.js must not contain ${pattern}`);
  }
});
