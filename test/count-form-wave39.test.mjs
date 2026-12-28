// Wave 39 Task 259: "count form sab jagah" — Wave 38 mein rule
// vaakya countForm se fix hua tha; yahan poore repo ki har
// sankhya+shabd wali copy jaanchi: HUD, warnings, caps,
// validator, tutorial, pilot pages, export copy. count=1 par
// ekvachan, 2+ par bahuvachan, teeno bhasha (hi/en/hinglish),
// ank Latin, sankhya invent nahi.
//
// Asal bug mile aur fix hue:
//   A. Tutorial progress done=1 par "1/3 पूरे हुए / poore hue"
//      bahuvachan kriya bolta tha (src/tutorial-progress.js).
//   B. Verify detail "all 1 tap targets", "only 1 frames
//      measured", "1 frames on this device", "all 1 shell
//      entries" (src/verify.js).
//   C. Import warning "1 rule(s) left out" — count jaante hue
//      bhi (s) wala placeholder roop (src/transfer.js).
// Baaki jagah sahi nikli aur yahan pin hai (doc:
// docs/COUNT-FORM-WAVE39.md).
//
// Real phone UNTESTED — Node unit + source sweep hai.
// Users 0, revenue ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { TUTORIAL_PROGRESS_LABELS } from '../src/tutorial-progress.js';
import { ONBOARDING_LABELS } from '../src/onboarding.js';
import {
  checkTapTargets, measureFrameTimes, runCacheCheck,
  EXPECTED_CACHE_URLS,
} from '../src/verify.js';
import { createEmptyGame } from '../src/schema.js';
import { importGameJSON } from '../src/transfer.js';
import {
  ERROR_MESSAGES, formatRulesImportNotice,
} from '../src/error-messages.js';
import { VALIDATOR_MESSAGES } from '../src/validator.js';
import { FEEDBACK_LABELS } from '../src/feedback.js';
import { ruleSentence } from '../src/rules.js';
import { hudText } from '../src/sim.js';
import { formatSavedTime } from '../src/save-indicator.js';
import { shareLinkLengthWarning } from '../src/share.js';
import { encodeQR } from '../src/qr.js';
import {
  emptySession, startSession, addHelp, summaryText,
} from '../src/pilot-time-tracker.js';
import { evaluateGate } from '../src/scorecard-tally.js';
import { EXPORT_UI, EXPORT_REQUIRED_MODULES, buildExportHtml }
  from '../src/exporter.js';
import { createDemoGame } from '../src/app.js';

const LANGS = ['hi', 'en', 'hinglish'];
const DEVANAGARI_DIGIT = /[०-९]/;
const root = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');

// ------------------------------------------------ tutorial pragati
test('tutorial progress done=1: ekvachan hi/hinglish, en aparivartit (fix A)', () => {
  assert.match(TUTORIAL_PROGRESS_LABELS.hi.progress(1, 3), /1\/3 पूरा हुआ —/);
  assert.match(TUTORIAL_PROGRESS_LABELS.hinglish.progress(1, 3),
    /1\/3 poora hua —/);
  assert.match(TUTORIAL_PROGRESS_LABELS.en.progress(1, 3),
    /1\/3 completed —/);
  assert.doesNotMatch(TUTORIAL_PROGRESS_LABELS.hi.progress(1, 3), /पूरे हुए/);
  assert.doesNotMatch(TUTORIAL_PROGRESS_LABELS.hinglish.progress(1, 3),
    /poore hue/);
});

test('tutorial progress 0 aur 2+: purana bahuvachan roop waisa hi', () => {
  for (const done of [0, 2, 3]) {
    assert.match(TUTORIAL_PROGRESS_LABELS.hi.progress(done, 3),
      new RegExp(`${done}/3 पूरे हुए —`));
    assert.match(TUTORIAL_PROGRESS_LABELS.hinglish.progress(done, 3),
      new RegExp(`${done}/3 poore hue —`));
    assert.match(TUTORIAL_PROGRESS_LABELS.en.progress(done, 3),
      new RegExp(`${done}/3 completed —`));
  }
  // total=1 kinara bhi ekvachan.
  assert.match(TUTORIAL_PROGRESS_LABELS.hi.progress(1, 1), /1\/1 पूरा हुआ/);
});

// ------------------------------------------------ verify detail
test('verify tap targets: 1 par target, 2+ par targets (fix B)', () => {
  assert.match(checkTapTargets([48]).detail,
    /^all 1 tap target >= 48px/);
  assert.match(checkTapTargets([48, 64]).detail,
    /^all 2 tap targets >= 48px/);
  assert.match(checkTapTargets([48, 64, 80]).detail,
    /^all 3 tap targets >= 48px/);
});

test('verify frames: 1 par frame, 2+ par frames (fix B)', () => {
  const stamps = (frames) =>
    Array.from({ length: frames + 1 }, (_, i) => i * 16);
  assert.match(measureFrameTimes(stamps(1)).detail,
    /^only 1 frame measured \(need >= 30\)/);
  assert.match(measureFrameTimes(stamps(2)).detail,
    /^only 2 frames measured \(need >= 30\)/);
  // minFrames ghata kar 1 frame wala poora detail bhi ekvachan.
  assert.match(measureFrameTimes(stamps(1), { minFrames: 1 }).detail,
    /^1 frame on this device:/);
  assert.match(measureFrameTimes(stamps(60)).detail,
    /^60 frames on this device:/);
});

test('verify cache: 1 par entry, asal list par entries (fix B)', async () => {
  const caches = {
    keys: async () => ['kheluma-cache-v1'],
    match: async () => ({}),
  };
  const one = await runCacheCheck({ caches, expected: ['./index.html'] });
  assert.match(one.detail, /holds all 1 shell entry$/);
  const all = await runCacheCheck({ caches });
  assert.match(all.detail,
    new RegExp(`holds all ${EXPECTED_CACHE_URLS.length} shell entries$`));
  assert.ok(EXPECTED_CACHE_URLS.length > 1, 'asal list bahuvachan hai');
});

// ------------------------------------------------ import warning
const rule = (i) => ({
  id: `rule-${i}`,
  when: { event: 'keyCollected' },
  then: { action: 'addLife', n: 1 },
});
const importWithRules = (n) => {
  const g = createEmptyGame({ name: 'count-form' });
  g.rules = Array.from({ length: n }, (_, i) => rule(i + 1));
  return importGameJSON(JSON.stringify(g));
};

test('import truncated warning: 1 rule / 5 rules, (s) nahi (fix C)', () => {
  const truncOf = (r) => r.warnings.find((w) =>
    w.code === 'TRUNCATED' && w.path === 'rules');
  assert.match(truncOf(importWithRules(101)).message,
    /rules truncated to 100; 1 rule left out$/);
  assert.match(truncOf(importWithRules(105)).message,
    /rules truncated to 100; 5 rules left out$/);
  assert.doesNotMatch(truncOf(importWithRules(101)).message, /\(s\)/);
});

test('rules notice count=1/2 teeno bhasha ekvachan/bahuvachan', () => {
  const notice = (n, lang) =>
    formatRulesImportNotice(importWithRules(100 + n).warnings, lang);
  assert.match(notice(1, 'hi'), /^⚠️ 1 नियम नहीं आया —/);
  assert.match(notice(2, 'hi'), /^⚠️ 2 नियम नहीं आए —/);
  assert.match(notice(1, 'en'), /^⚠️ 1 rule did not come in —/);
  assert.match(notice(2, 'en'), /^⚠️ 2 rules did not come in —/);
  assert.match(notice(1, 'hinglish'), /^⚠️ 1 niyam nahi aaya —/);
  assert.match(notice(2, 'hinglish'), /^⚠️ 2 niyam nahi aaye —/);
});

// ------------------------------------------------ rule vaakya (Wave 38)
test('rule vaakya count=1/2+ teeno bhasha (Wave 38 roop barkarar)', () => {
  const r = (count, n) => ({
    id: 'r',
    when: { event: 'enemyStomped', count },
    then: { action: 'addScore', n },
  });
  assert.match(ruleSentence(r(1, 1), 'hi'), /1 दुश्मन दबा हो, तो 1 अंक मिले$/);
  assert.match(ruleSentence(r(2, 2), 'hi'), /2 दुश्मन दबे हों, तो 2 अंक मिलें$/);
  assert.match(ruleSentence(r(1, 1), 'en'), /1 enemy is stomped.*add 1 point$/);
  assert.match(ruleSentence(r(2, 2), 'en'), /2 enemies are stomped.*add 2 points$/);
  assert.match(ruleSentence(r(1, 1), 'hinglish'), /1 dushman daba ho.*1 ank mile$/);
  assert.match(ruleSentence(r(2, 2), 'hinglish'), /2 dushman dabe hon.*2 ank milen$/);
});

// ------------------------------------------------ HUD / kadam / samay
test('HUD label:value, kadam, save-minute: 1 aur 2+ dono sahi', () => {
  const state = (score, lives, timeLeft) => ({
    score, lives, timeLeft, game: { settings: {} },
  });
  // Label naam hai, count-vaakya nahi — 1 par bhi wahi label.
  assert.equal(hudText(state(1, 1, 1)), 'सिक्के: 1 · ❤️ 1 · ⏱ 1');
  assert.equal(hudText(state(2, 2, 2)), 'सिक्के: 2 · ❤️ 2 · ⏱ 2');
  assert.equal(ONBOARDING_LABELS.hi.stepOf(1, 6), 'कदम 1 / 6');
  assert.equal(ONBOARDING_LABELS.en.stepOf(1, 1), 'Step 1 of 1');
  assert.equal(ONBOARDING_LABELS.hinglish.stepOf(2, 6), 'Kadam 2 / 6');
  const now = 1_000_000_000_000;
  // मिनट/min/minute aparivartit shabd — dono kinare sahi.
  assert.equal(formatSavedTime(now - 60_000, 'hi', now), '1 मिनट पहले');
  assert.equal(formatSavedTime(now - 120_000, 'hi', now), '2 मिनट पहले');
  assert.equal(formatSavedTime(now - 60_000, 'en', now), '1 min ago');
  assert.equal(formatSavedTime(now - 60_000, 'hinglish', now),
    '1 minute pehle');
});

// ------------------------------------------------ caps / validator
test('cap copy: seema hamesha 2+ hai, bahuvachan sahi, sankhya ek', () => {
  for (const table of [ERROR_MESSAGES, VALIDATOR_MESSAGES]) {
    assert.match(table.TOO_MANY_ENTITIES.hi, /2000 चीज़ें/);
    assert.match(table.TOO_MANY_ENTITIES.en, /2000 things/);
    assert.match(table.TOO_MANY_ENTITIES.hinglish, /2000 cheezein/);
    assert.match(table.TOO_MANY_RULES.hi, /100 नियम/);
    assert.match(table.TOO_MANY_RULES.en, /100 rules/);
    assert.match(table.TOO_MANY_RULES.hinglish, /100 niyam/);
  }
  // Feedback cap 500/60 — bahuvachan (अक्षरों/characters/aksharon).
  assert.match(FEEDBACK_LABELS.hi.errEasyLong, /500 अक्षरों/);
  assert.match(FEEDBACK_LABELS.en.errEasyLong, /500 characters/);
  assert.match(FEEDBACK_LABELS.hinglish.errPhoneLong, /60 aksharon/);
});

// ------------------------------------------------ share / QR warning
test('share/QR lambai warning sirf seema ke paar — bahuvachan jagah sahi', () => {
  // Chhota link: warning hi nahi, isliye 1-char wala roop banta hi nahi.
  assert.equal(shareLinkLengthWarning('x'), null);
  const qr = shareLinkLengthWarning('x'.repeat(3000));
  assert.match(qr.hi, /\(3000 अक्षर\)/);
  assert.match(qr.en, /\(3000 chars\)/);
  assert.match(qr.hinglish, /\(3000 akshar\)/);
  const tooBig = encodeQR('x'.repeat(3000));
  assert.equal(tooBig.ok, false);
  assert.match(tooBig.error.message, /\(3000 bytes;/);
  assert.match(tooBig.error.message, /2331 bytes/);
});

// ------------------------------------------------ pilot
test('pilot tracker madad: 1 बार / 2 बार aparivartit, sach count', () => {
  const t0 = 1_700_000_000_000;
  let s = startSession(emptySession(), t0).session;
  s = addHelp(s, t0 + 60_000).session;
  assert.match(summaryText(s, t0 + 120_000), /मदद माँगी: 1 बार/);
  s = addHelp(s, t0 + 180_000).session;
  assert.match(summaryText(s, t0 + 240_000), /मदद माँगी: 2 बार/);
  assert.match(summaryText(s, t0 + 240_000), /Publish 30 मिनट से कम में:/);
});

test('scorecard gate count asal, cap nahi; remaining 1 par bhi sach', () => {
  const r = evaluateGate({ tried: 1, published: 6 });
  const tried = r.criteria.find((c) => c.key === 'tried');
  assert.equal(tried.actual, 1);
  assert.equal(tried.target, 10);
  const published = r.criteria.find((c) => c.key === 'published');
  assert.equal(published.remaining, 1); // page: "(1 और चाहिए)" — चाहिए aparivartit
  assert.match(read('scorecard-tally.html'), /पूरे हुए criteria: /);
});

// ------------------------------------------------ export copy
test('export copy: size report 0 aur unit, koi count-vaakya bug nahi', () => {
  const names = [...EXPORT_REQUIRED_MODULES, 'sfx'];
  const jsModules = {};
  for (const name of names) jsModules[name] = read(`src/${name}.js`);
  const out = buildExportHtml(createDemoGame(), {
    css: read('styles.css'), jsModules,
  });
  assert.equal(out.ok, true);
  assert.match(out.sizeReport.hi, /बाहर से लोड: 0/);
  assert.match(out.sizeReport.en, /External requests: 0/);
  assert.match(out.sizeReport.hinglish, /Bahar se load: 0/);
  assert.match(out.sizeReport.en, /\d+(\.\d+)? (B|KB|MB)/);
  for (const lang of LANGS) {
    assert.doesNotMatch(JSON.stringify(EXPORT_UI[lang]),
      /\b1 (coins|points|lives|seconds|minutes|rules|things)\b/);
  }
});

// ------------------------------------------------ source sweep
test('source sweep: static "1 + bahuvachan" kahin nahi, ank Latin', () => {
  const files = readdirSync(new URL('src/', root))
    .filter((f) => f.endsWith('.js')).map((f) => `src/${f}`);
  files.push(...readdirSync(root).filter((f) => f.endsWith('.html')));
  assert.ok(files.length > 50, 'sweep asal mein poore repo par chala');
  const badEn = /\b1 (coins|points|lives|seconds|minutes|rules|things|chars|characters|items|enemies|games|levels|steps|days|hours|bytes|entries|targets|players|stars|creators|users|frames|tiles|sprites|templates|projects|questions|people)\b/;
  const badHi = /1 (सिक्के|चीज़ें|अक्षरों|नियमों|कदमों|गेमों|लोगों)/;
  for (const file of files) {
    const text = read(file);
    assert.doesNotMatch(text, badEn, `${file} mein "1 + bahuvachan" (en)`);
    assert.doesNotMatch(text, badHi, `${file} mein "1 + bahuvachan" (hi)`);
    assert.doesNotMatch(text, DEVANAGARI_DIGIT,
      `${file} mein Devanagari ank — ank Latin rehte hain`);
  }
});

test('count wali stringon mein placeholder/NaN leak nahi', () => {
  const samples = [
    TUTORIAL_PROGRESS_LABELS.hi.progress(1, 3),
    checkTapTargets([48]).detail,
    measureFrameTimes([0, 16]).detail,
    truncSample(),
  ];
  function truncSample() {
    return importWithRules(101).warnings
      .find((w) => w.code === 'TRUNCATED' && w.path === 'rules').message;
  }
  for (const s of samples) {
    assert.doesNotMatch(s, /\{count\}|\{n\}|%s|undefined|NaN|\[object|\(s\)/);
    assert.doesNotMatch(s, DEVANAGARI_DIGIT);
  }
});
