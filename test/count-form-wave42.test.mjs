// Wave 42 Task 274: count form aur jagah — Wave 39 (tutorial/
// verify/import), Wave 40 (baaki repo + kuch tools) aur Wave 41
// (tools/ CLI output) ke baad woh kinare jo abhi tak pin nahi the:
// src/ ke status/error sandesh (remix, feedback, formatErrors,
// schema/storage cap), pilot pages ke inline script sandesh
// (tracker verdict, scorecard met-line, print-QR payload,
// pilot-backup restore list), exporter/verify ke baaki sandesh
// (cycle, unsupported, runtime cap; verify 0-roop, cache missing,
// summary label), aur board snapshot tools ke baaki output
// (duplicate/malformed row-week, inconsistent header, upsert
// minimum). count=0/1/2+ jahan lage, teeno bhasha jahan lage,
// ank Latin, sankhya kabhi invent nahi, 2+ ke purane sahi roop
// byte-barkarar (doc: docs/COUNT-FORM-WAVE42.md).
//
// Asal bug mila aur fix hua:
//   A. Remix validator gate 1 nayi error par bhi "introduced
//      validator errors: <1 code>" bolta tha (src/remix.js
//      remixValidatorErrorMessage; 2+ roop waisa hi).
//
// Real phone UNTESTED — Node unit + source sweep hai.
// Users 0, revenue ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createDemoGame } from '../src/app.js';
import { remixValidatorErrorMessage } from '../src/remix.js';
import { buildFeedbackSummary } from '../src/feedback.js';
import { formatErrors, formatRulesImportNotice } from '../src/error-messages.js';
import {
  buildExportHtml, EXPORT_REQUIRED_MODULES, EXPORT_MAX_RUNTIME_CHARS,
} from '../src/exporter.js';
import {
  checkTapTargets, measureFrameTimes, runCacheCheck, summarize,
  checkManifestIcons, EXPECTED_CACHE_URLS,
} from '../src/verify.js';
import { BACKUP_LABELS } from '../src/pilot-backup.js';
import { STRINGS } from '../src/strings.js';
import { ONBOARDING_LABELS } from '../src/onboarding.js';
import { cursorLabel } from '../src/editor-keys.js';
import { MAX_NAME_CHARS, MAX_JSON_BYTES, MAX_ENTITIES } from '../src/schema.js';
import { MAX_PROJECT_ID_CHARS, MAX_PROJECTS } from '../src/storage.js';
import { parseCsv, upsertRow, CSV_HEADER } from '../tools/board-snapshot.mjs';
import {
  parseWeeklyCsv, upsertWeekRow, WEEKLY_CSV_HEADER,
} from '../tools/board-weekly-snapshot.mjs';

const root = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');
const DEVANAGARI_DIGIT = /[०-९]/;

function runtimeSources() {
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = read(`src/${name}.js`);
  }
  return { css: read('styles.css'), jsModules };
}

// ------------------------------------------------ src error (fix A)
test('remix validator gate: 1 par error, 2+ par purana errors roop', () => {
  assert.equal(
    remixValidatorErrorMessage('gali', [{ code: 'GOAL_UNREACHABLE' }]),
    'startRemix: remix of gali introduced validator error: GOAL_UNREACHABLE');
  // 2+ roop byte-barkarar: purani string bilkul waisi hi.
  assert.equal(
    remixValidatorErrorMessage('gali',
      [{ code: 'GOAL_UNREACHABLE' }, { code: 'KEY_UNREACHABLE' }]),
    'startRemix: remix of gali introduced validator errors: ' +
      'GOAL_UNREACHABLE, KEY_UNREACHABLE');
  // Caller (startRemix) helper hi use karta hai, purani string nahi.
  const src = read('src/remix.js');
  assert.match(src, /new Error\(remixValidatorErrorMessage\(templateId, newErrors\)\)/);
  assert.doesNotMatch(src, /introduced validator errors: ` \+/);
});

test('feedback invalid: 1 ya 2 field, list hai — count-shabd invent nahi', () => {
  let one;
  try {
    buildFeedbackSummary({ rating: 9, returnAgain: true });
  } catch (e) { one = e; }
  assert.equal(one.message, 'Invalid feedback: rating (rating-invalid)');
  assert.equal(one.errors.length, 1);

  let two;
  try {
    buildFeedbackSummary({ rating: 9, easy: 'x'.repeat(501), returnAgain: true });
  } catch (e) { two = e; }
  assert.equal(two.message,
    'Invalid feedback: rating (rating-invalid), easy (too-long)');
  assert.equal(two.errors.length, 2);
});

test('formatErrors: 0 par fallback, 1/2 par jude sandesh, duplicate ek baar', () => {
  for (const lang of ['hi', 'en', 'hinglish']) {
    const empty = formatErrors([], lang);
    assert.match(empty, /^⚠️ \S/);
    assert.doesNotMatch(empty, /undefined|NaN/);
    const one = formatErrors([{ code: 'TOO_MANY_RULES' }], lang);
    assert.match(one, /100/); // cap sankhya teeno bhasha mein ek
    const dup = formatErrors(
      [{ code: 'TOO_MANY_RULES' }, { code: 'TOO_MANY_RULES' }], lang);
    assert.equal(dup, one);
  }
  // Rules notice: koi loss nahi to null — "0 niyam" wala jhootha
  // sandesh banta hi nahi; count sirf asal loss par.
  assert.equal(formatRulesImportNotice([], 'hi'), null);
  assert.equal(formatRulesImportNotice(null, 'en'), null);
});

test('schema/storage cap sandesh: seema hamesha 2+, bahuvachan sahi jagah', () => {
  // chars/bytes/entities ke saath aane wali har seema 2 se badi hai,
  // isliye "80 chars" / "524288 bytes" ka bahuvachan sahi hai aur
  // "1 chars" wala roop banta hi nahi.
  for (const cap of [MAX_NAME_CHARS, MAX_JSON_BYTES, MAX_ENTITIES,
    MAX_PROJECT_ID_CHARS, MAX_PROJECTS]) {
    assert.ok(cap > 1, `cap ${cap} 2+ hona chahiye`);
  }
  const schema = read('src/schema.js');
  assert.match(schema, /exactly one start entity required, got \$\{startCount\}/);
  const storage = read('src/storage.js');
  assert.match(storage, /project limit reached \(\$\{maxProjects\}\); delete a project first/);
});

test('strings pilotNote count=0: हैं/are/hain bahuvachan kriya sahi', () => {
  assert.match(STRINGS.hi.pilotNote, /यूज़र 0 हैं/);
  assert.match(STRINGS.en.pilotNote, /Users are 0/);
  assert.match(STRINGS.hinglish.pilotNote, /user 0 hain/);
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.doesNotMatch(STRINGS[lang].pilotNote, DEVANAGARI_DIGIT);
  }
});

test('onboarding kadam + editor cursor: 1 par label roop teeno bhasha', () => {
  assert.equal(ONBOARDING_LABELS.hi.stepOf(1, 1), 'कदम 1 / 1');
  assert.equal(ONBOARDING_LABELS.en.stepOf(1, 1), 'Step 1 of 1');
  assert.equal(ONBOARDING_LABELS.hinglish.stepOf(1, 1), 'Kadam 1 / 1');
  assert.equal(ONBOARDING_LABELS.en.stepOf(2, 5), 'Step 2 of 5');
  const cur = cursorLabel({ x: 0, y: 0 });
  assert.match(cur.hi, /कॉलम 1, पंक्ति 1/);
  assert.match(cur.en, /column 1, row 1/);
  assert.match(cur.hinglish, /column 1, pankti 1/);
});

// ------------------------------------------------ exporter baaki
test('exporter cycle: modules bahuvachan sahi — required set hi 2+ hai', () => {
  assert.ok(EXPORT_REQUIRED_MODULES.length > 1);
  const src = runtimeSources();
  src.jsModules.sim =
    "import { x } from './renderer.js';\nexport const y = x;";
  src.jsModules.renderer =
    "import { y } from './sim.js';\nexport const x = y;";
  const out = buildExportHtml(createDemoGame(), src);
  assert.equal(out.ok, false);
  assert.equal(out.errors[0].code, 'EXPORT_CYCLE');
  // Missing-check pehle chalta hai, isliye yahan hamesha poora
  // required set (8 module) maujood hai — "modules" jhooth nahi.
  assert.equal(out.errors[0].message,
    'runtime modules have an import cycle');
});

test('exporter unsupported: har sandesh ek cheez, ekvachan "is not supported"', () => {
  const src = runtimeSources();
  src.jsModules.sim = 'export default 1;';
  const out = buildExportHtml(createDemoGame(), src);
  assert.equal(out.ok, false);
  assert.equal(out.errors[0].message,
    'module "sim": default export is not supported in single-file export');
});

test('exporter runtime cap: chars seema 2+, sandesh mein asal sankhya', () => {
  assert.ok(EXPORT_MAX_RUNTIME_CHARS > 1);
  const src = runtimeSources();
  src.css = 'a'.repeat(EXPORT_MAX_RUNTIME_CHARS + 1);
  const out = buildExportHtml(createDemoGame(), src);
  assert.equal(out.ok, false);
  assert.equal(out.errors[0].message,
    `runtime sources exceed ${EXPORT_MAX_RUNTIME_CHARS} chars`);
  assert.doesNotMatch(out.errors[0].message, DEVANAGARI_DIGIT);
});

// ------------------------------------------------ verify baaki
test('verify 0-roop: no tap targets / no frame timestamps bahuvachan sahi', () => {
  assert.equal(checkTapTargets([]).detail,
    'no tap targets measured on a real phone yet');
  assert.match(measureFrameTimes([]).detail, /^no frame timestamps measured yet/);
  assert.match(measureFrameTimes([1000]).detail, /^no frame timestamps/);
});

test('verify cache missing 1: list hai, count-shabd invent nahi', async () => {
  const present = new Set(EXPECTED_CACHE_URLS.slice(1));
  const caches = {
    keys: async () => ['kheluma-cache-v1'],
    match: async (url) => (present.has(url) ? {} : undefined),
  };
  const one = await runCacheCheck({ caches });
  assert.equal(one.status, 'FAIL');
  assert.equal(one.detail, `missing from cache: ${EXPECTED_CACHE_URLS[0]}`);

  const none = await runCacheCheck({
    caches: { keys: async () => [], match: async () => undefined },
  });
  assert.match(none.detail, /^no kheluma-cache-\* cache yet/);
});

test('verify summary label count + manifest PASS icons (3 listed)', () => {
  const s = summarize([
    { status: 'PASS' }, { status: 'FAIL' }, { status: 'UNTESTED' },
    { status: 'UNTESTED' },
  ]);
  assert.deepEqual(s.counts, { PASS: 1, FAIL: 1, UNTESTED: 2 });
  assert.equal(s.total, 4);
  assert.deepEqual(summarize([]).counts, { PASS: 0, FAIL: 0, UNTESTED: 0 });
  const ok = checkManifestIcons({
    icons: [
      { type: 'image/png', sizes: '192x192', purpose: 'any' },
      { type: 'image/png', sizes: '512x512', purpose: 'any' },
      { type: 'image/png', sizes: '512x512', purpose: 'maskable' },
    ],
  });
  assert.equal(ok.detail, '192/512 PNG + maskable icons listed');
});

// ------------------------------------------------ pilot inline
test('pilot tracker inline verdict: 1 बार / 2 बार, मदद मिली aparivartit', () => {
  const html = read('pilot-time-tracker.html');
  // Inline copy src wali hi line rakhti hai: बार aparivartit hai,
  // मिली मदद (ekvachan) se milti hai, count se nahi.
  assert.match(html, /publish से पहले ' \+ v\.helpBeforePublish \+ ' बार मदद मिली/);
  assert.match(html, /मदद माँगी: \$\{s\.help\.length\} बार/);
  assert.doesNotMatch(html, DEVANAGARI_DIGIT);
});

test('scorecard inline met-line: label roop, count colon ke baad 0/1/5', () => {
  const html = read('scorecard-tally.html');
  assert.match(html,
    /'पूरे हुए criteria: ' \+ result\.metCount \+ ' \/ 5'/);
  assert.match(html, /' \(' \+ c\.remaining \+ ' और चाहिए\)'/);
  assert.doesNotMatch(html, DEVANAGARI_DIGIT);
});

test('print-QR payload bytes: allowed link hi 2+ bytes, bahuvachan sahi', () => {
  const html = read('print-qr.html');
  assert.match(html, /result\.payloadBytes \+ ' bytes\)\. Ab Print karo dabao\.'/);
  const hosts = html.match(/PRINT_QR_ALLOWED_HOSTS = \[([^\]]+)\]/)[1]
    .match(/'([^']+)'/g).map((h) => h.slice(1, -1));
  assert.ok(hosts.length >= 1);
  // Sabse chhota allowed link bhi http:// + host hai — 1 byte
  // wala roop banta hi nahi, isliye "bytes" hamesha sahi hai.
  const shortest = Math.min(...hosts.map((h) => `http://${h}`.length));
  assert.ok(shortest > 1, `shortest allowed link ${shortest} bytes`);
});

test('pilot-backup restore list: teeno bhasha, count-shabd invent nahi', () => {
  // Status ke peeche section list aati hai; label mein koi
  // count-vaakya nahi, isliye 1 section par bhi roop sahi hai.
  assert.equal(BACKUP_LABELS.hi.restored, 'रीस्टोर हो गया:');
  assert.equal(BACKUP_LABELS.en.restored, 'Restored:');
  assert.equal(BACKUP_LABELS.hinglish.restored, 'Restore ho gaya:');
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.match(BACKUP_LABELS[lang].restoreFailed, /^\S/);
    assert.doesNotMatch(BACKUP_LABELS[lang].restoreFailed, DEVANAGARI_DIGIT);
  }
  const html = read('pilot-backup.html');
  assert.match(html, /labels\.restoreFailed\} \$\{result\.restored\.join\(', '\)\}/);
});

// ------------------------------------------------ board snapshot baaki
test('board-snapshot: duplicate/malformed ek row ki baat, upsert minimum 1', () => {
  assert.throws(
    () => parseCsv(`${CSV_HEADER}\n2026-12-28,267,0,0\n2026-12-28,267,0,0\n`),
    /CSV mein duplicate date hai: 2026-12-28/);
  assert.throws(
    () => parseCsv(`${CSV_HEADER}\nkharab-row\n`),
    /CSV row malformed hai: "kharab-row"/);
  // Upsert ke baad kam-se-kam 1 row: "kul 0 rows" banta hi nahi.
  const { rows, action } = upsertRow([], {
    date: '2026-12-28', ledger: 267, users: 0, revenue_inr: 0,
  });
  assert.equal(action, 'added');
  assert.equal(rows.length, 1);
});

test('board-weekly: duplicate/malformed ek week-row ki baat, upsert minimum 1', () => {
  const row = '2026-W53,2026-12-28,267,0,0,0';
  assert.throws(
    () => parseWeeklyCsv(`${WEEKLY_CSV_HEADER}\n${row}\n${row}\n`),
    /CSV mein duplicate week hai: 2026-W53/);
  assert.throws(
    () => parseWeeklyCsv(`${WEEKLY_CSV_HEADER}\nkharab-row\n`),
    /CSV row malformed hai: "kharab-row"/);
  const { rows } = upsertWeekRow([], {
    week: '2026-W53', date: '2026-12-28', ledger: 267,
    users: 0, revenue_inr: 0, cost_inr: 0,
  });
  assert.equal(rows.length, 1);
  // Inconsistent header mein count-shabd nahi: 1 problem par bhi
  // roop sahi, sankhya invent nahi hoti.
  for (const f of ['tools/board-snapshot.mjs', 'tools/board-weekly-snapshot.mjs']) {
    assert.match(read(f), /board inconsistent hai/);
    assert.doesNotMatch(read(f), /problems? (hain|hai) \d/);
  }
});

// ------------------------------------------------ sweep
test('sweep src+html+tools: static "1 + bahuvachan", (s), Devanagari ank nahi', () => {
  const files = [
    ...readdirSync(new URL('src/', root)).filter((f) => f.endsWith('.js'))
      .map((f) => `src/${f}`),
    ...readdirSync(root).filter((f) => f.endsWith('.html')),
    ...readdirSync(new URL('tools/', root))
      .filter((f) => /\.(mjs|js)$/.test(f)).map((f) => `tools/${f}`),
  ];
  assert.ok(files.length > 60);
  const plural = '(?:coins|seconds|minutes|rules|entities|things|files|bytes|chars|characters|items|keys|rows|blocks|modules|imports|resources|sources|icons|entries|targets|frames|errors|warnings|creators|steps|games|levels|templates|tiles|sprites|players|attempts|sections|parts|criteria)';
  for (const f of files) {
    const text = read(f);
    assert.doesNotMatch(text, new RegExp(`\\b1 ${plural}\\b`), f);
    // (s) placeholder sirf sangya ke peeche: cursorLabel(s) jaisi
    // function call ismein nahi aati.
    assert.doesNotMatch(text,
      new RegExp(`\\b(?:${plural.slice(3, -1)}|source|import|resource|number|mismatch|block|target|frame|entry|icon)\\(s\\)`), f);
    assert.doesNotMatch(text, DEVANAGARI_DIGIT, f);
  }
});

test('fix/pin hue sandeshon mein placeholder/NaN leak nahi', () => {
  const msgs = [
    remixValidatorErrorMessage('gali', [{ code: 'X' }]),
    remixValidatorErrorMessage('gali', [{ code: 'X' }, { code: 'Y' }]),
    formatErrors([], 'hi'),
    checkTapTargets([]).detail,
    measureFrameTimes([]).detail,
    STRINGS.hi.pilotNote, STRINGS.en.pilotNote, STRINGS.hinglish.pilotNote,
  ];
  for (const m of msgs) {
    assert.doesNotMatch(m, /\{count\}|\{n\}|%s|undefined|NaN|\(s\)/);
  }
});
