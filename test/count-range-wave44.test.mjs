// Wave 44 Task 284: count range aur — khaali/ek/bahut count aur
// range copy sab jagah (src/exporter/verify/pilot/tools) jaanch.
// Range copy sach hai ya nahi: seema ke andar wala maan accept,
// bahar wala reject, aur sandesh wahi range bole. Khaali/ek/bahut
// count roop, ank Latin, sankhya kabhi invent nahi, 2+ ke purane
// sahi roop byte-barkarar (doc: docs/COUNT-RANGE-WAVE44.md).
//
// Asal bug mile aur fix hue:
//   A. Pilot day checklist ki ulti range "~60–10 मिनट पहले" —
//      ab "~10–60 मिनट पहले", sankhya wahi, kram baaki saari
//      minute-range jaisa badhta hua (pilot-day-checklist.html).
//   B. Exporter size 1 MB se just neeche "1024 KB" bolta tha —
//      KB range ki seema paar. Ab "1.0 MB" (src/exporter.js).
//   C. Tools perf formatBytes seema se just neeche "1024 B" /
//      "1024.0 KiB" bolta tha. Ab agla unit (tools/perf.js).
//
// Real phone UNTESTED — Node unit + source sweep hai.
// Users 0, revenue ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createDemoGame } from '../src/app.js';
import { validateGame } from '../src/schema.js';
import {
  RULE_EVENTS, RULE_ACTIONS, validateRuleParams, ruleParamFormHTML,
} from '../src/rules.js';
import { formatKb, buildExportHtml, EXPORT_REQUIRED_MODULES } from '../src/exporter.js';
import { checkTapTargets, runCacheCheck } from '../src/verify.js';
import { validateFeedback, feedbackLabels } from '../src/feedback.js';
import {
  emptySession, startSession, markMilestone, verdict,
  setCreatorCode, GATE_LIMIT_MS,
} from '../src/pilot-time-tracker.js';
import { evaluateGate, GATE_CRITERIA } from '../src/scorecard-tally.js';
import { formatBytes, bundleTableMarkdown, measureBundle } from '../tools/perf.js';

const root = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');
const DEVANAGARI_DIGIT = /[०-९]/;

// ------------------------------------------------ pilot range (fix A)
test('pilot day checklist: minute range badhti hui, ulti 60–10 nahi', () => {
  const page = read('pilot-day-checklist.html');
  assert.match(page, /शुरू से ~10–60 मिनट पहले/);
  assert.doesNotMatch(page, /60–10/);
  // Baaki minute range bhi badhti hui hain — wahi kram pin.
  for (const range of ['0–8', '0–2', '2–5', '5–8', '8–27', '8–18',
    '18–22', '22–25', '25–27', '27–30']) {
    assert.ok(page.includes(range), `range ${range} gayab`);
  }
});

test('pilot pages: koi ulti en-dash range nahi (bada–chhota)', () => {
  const pages = readdirSync(root)
    .filter((f) => f.endsWith('.html'));
  assert.ok(pages.length > 5);
  for (const page of pages) {
    const text = read(page);
    for (const m of text.matchAll(/(\d+(?:\.\d+)?)–(\d+(?:\.\d+)?)/g)) {
      assert.ok(Number(m[1]) <= Number(m[2]),
        `${page}: ulti range ${m[0]}`);
    }
  }
});

// ------------------------------------------------ exporter size (fix B)
test('exporter formatKb: 0/1/2 B, KB seema, 1024 KB kabhi nahi', () => {
  assert.equal(formatKb(0), '0 B');
  assert.equal(formatKb(1), '1 B');
  assert.equal(formatKb(2), '2 B');
  assert.equal(formatKb(1023), '1023 B');
  assert.equal(formatKb(1024), '1.0 KB');
  assert.equal(formatKb(2048), '2.0 KB');
  assert.equal(formatKb(102349), '100.0 KB');
  assert.equal(formatKb(102400), '100 KB');
  // Seema se just neeche: pehle "1024 KB" banta tha.
  assert.equal(formatKb(1048063), '1023 KB');
  assert.equal(formatKb(1048064), '1.0 MB');
  assert.equal(formatKb(1048575), '1.0 MB');
  assert.equal(formatKb(1048576), '1.0 MB');
  assert.equal(formatKb(2 * 1024 * 1024), '2.0 MB');
  for (const n of [0, 1, 1024, 1048575]) {
    assert.doesNotMatch(formatKb(n), DEVANAGARI_DIGIT);
  }
});

test('exporter sizeReport: size asal bytes, seema 2.0 MB, external 0', () => {
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = read(`src/${name}.js`);
  }
  const out = buildExportHtml(createDemoGame(),
    { css: read('styles.css'), jsModules });
  assert.equal(out.ok, true);
  assert.match(out.sizeReport.en,
    new RegExp(`File size: ${formatKb(out.bytes).replace('.', '\\.')} ` +
      '\\(cap 2\\.0 MB\\) · External requests: 0'));
  assert.doesNotMatch(out.sizeReport.en, /1024 KB/);
});

// ------------------------------------------------ tools perf (fix C)
test('tools perf formatBytes: 0/1/2 B, seema par agla unit', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(1), '1 B');
  assert.equal(formatBytes(2), '2 B');
  assert.equal(formatBytes(1023), '1023 B');
  assert.equal(formatBytes(1023.4), '1023 B');
  // Seema se just neeche: pehle "1024 B" / "1024.0 KiB" banta tha.
  assert.equal(formatBytes(1023.5), '1.0 KiB');
  assert.equal(formatBytes(1024), '1.0 KiB');
  assert.equal(formatBytes(2048), '2.0 KiB');
  assert.equal(formatBytes(1048575), '1.00 MiB');
  assert.equal(formatBytes(1048576), '1.00 MiB');
  assert.equal(formatBytes(2 * 1048576), '2.00 MiB');
});

test('tools perf bundle table: seema wala size bhi sahi unit mein', () => {
  const md = bundleTableMarkdown(measureBundle([
    { name: 'a.js', bytes: 1048575 },
    { name: 'b.js', bytes: 1 },
  ]));
  assert.match(md, /\| a\.js \| editor \| 1\.00 MiB \|/);
  assert.match(md, /\| b\.js \| editor \| 1 B \|/);
  assert.doesNotMatch(md, /1024(\.0)? (B|KiB)/);
});

// ------------------------------------------------ src range sach
test('schema range copy sach: 4..256, 0..99, 1..99, 0..3600, 0..1', () => {
  const base = createDemoGame();
  const errs = (mutate) => {
    const g = structuredClone(base);
    mutate(g);
    return validateGame(g).errors;
  };
  for (const [w, bad] of [[3, true], [4, false], [256, false], [257, true]]) {
    const found = errs((g) => { g.width = w; })
      .filter((e) => e.code === 'BAD_SIZE');
    assert.equal(found.length > 0, bad, `width ${w}`);
    if (bad) assert.equal(found[0].message,
      'width must be an integer 4..256');
  }
  for (const [tile, bad] of [[-1, true], [0, false], [99, false], [100, true]]) {
    const found = errs((g) => { g.layers.solid[0] = tile; })
      .filter((e) => e.code === 'BAD_TILE');
    assert.equal(found.length > 0, bad, `tile ${tile}`);
    if (bad) assert.equal(found[0].message,
      'tile id must be an integer 0..99');
  }
  const setting = (key, value) => errs((g) => {
    g.settings = { ...(g.settings || {}), [key]: value };
  }).filter((e) => e.path === `settings.${key}`);
  for (const [v, bad] of [[0, true], [1, false], [99, false], [100, true]]) {
    assert.equal(setting('lives', v).length > 0, bad, `lives ${v}`);
  }
  assert.equal(setting('lives', 0)[0].message,
    'lives must be an integer 1..99');
  for (const [v, bad] of [[-1, true], [0, false], [3600, false], [3601, true]]) {
    assert.equal(setting('timeLimitSec', v).length > 0, bad, `time ${v}`);
  }
  assert.equal(setting('timeLimitSec', 3601)[0].message,
    'timeLimitSec must be 0..3600 (0 = no timer)');
  for (const [v, bad] of [[-0.1, true], [0, false], [1, false], [1.1, true]]) {
    assert.equal(setting('musicVolume', v).length > 0, bad, `vol ${v}`);
  }
  assert.equal(setting('musicVolume', 2)[0].message,
    'musicVolume must be 0..1');
});

test('rules param range: hint, min/max attr aur error ek hi range', () => {
  const cases = [
    ['event', 'coinCollected', 'count'], ['event', 'enemyStomped', 'count'],
    ['event', 'timerBelow', 'seconds'], ['event', 'scoreAtLeast', 'n'],
    ['action', 'addScore', 'n'], ['action', 'addLife', 'n'],
  ];
  for (const [kind, id, name] of cases) {
    const entry = [...RULE_EVENTS, ...RULE_ACTIONS].find((e) => e.id === id);
    const param = entry.params.find((p) => p.name === name);
    assert.ok(param.min < param.max, `${id} range ulti/khaali`);
    for (const [v, ok] of [[param.min - 1, false], [param.min, true],
      [param.max, true], [param.max + 1, false]]) {
      const r = validateRuleParams(kind, id, { [name]: v });
      assert.equal(r.ok, ok, `${id} ${name}=${v}`);
      if (!ok) assert.equal(r.errors[0].message,
        `"${name}" must be a whole number ${param.min}..${param.max}`);
    }
    const html = ruleParamFormHTML(kind, id, { lang: 'en' });
    assert.ok(html.includes(`min="${param.min}" max="${param.max}"`),
      `${id} min/max attr`);
    assert.ok(html.includes(`>${param.min}–${param.max}`),
      `${id} hint range`);
    assert.doesNotMatch(html, DEVANAGARI_DIGIT);
  }
});

test('feedback rating range 1 se 5: 0/6 reject, 1/5 accept, teeno bhasha', () => {
  for (const [rating, ok] of [[0, false], [1, true], [5, true], [6, false]]) {
    assert.equal(
      validateFeedback({ rating, returnAgain: true }).ok, ok,
      `rating ${rating}`);
  }
  assert.match(feedbackLabels('hi').errRating, /1 से 5/);
  assert.match(feedbackLabels('en').errRating, /from 1 to 5/);
  assert.match(feedbackLabels('hinglish').errRating, /1 se 5/);
});

// ------------------------------------------------ verify count
test('verify tap/cache: khaali/ek/bahut count roop', async () => {
  assert.equal(checkTapTargets([]).detail,
    'no tap targets measured on a real phone yet');
  assert.equal(checkTapTargets([48]).detail,
    'all 1 tap target >= 48px (measured on device)');
  assert.equal(checkTapTargets([48, 48]).detail,
    'all 2 tap targets >= 48px (measured on device)');
  const caches = {
    keys: async () => ['kheluma-cache-v1'],
    match: async () => ({}),
  };
  assert.equal((await runCacheCheck({ caches, expected: [] })).detail,
    'kheluma-cache-v1 holds all 0 shell entries');
  assert.equal((await runCacheCheck({ caches, expected: ['./a'] })).detail,
    'kheluma-cache-v1 holds all 1 shell entry');
  assert.equal(
    (await runCacheCheck({ caches, expected: ['./a', './b'] })).detail,
    'kheluma-cache-v1 holds all 2 shell entries');
});

// ------------------------------------------------ pilot count/range
test('pilot tracker: creator code C-01..C-10, gate <30 sakht seema', () => {
  for (const [code, ok] of [['C-00', false], ['C-01', true],
    ['C-10', true], ['C-11', false]]) {
    assert.equal(setCreatorCode(emptySession(), code).ok, ok, code);
  }
  const at = (ms) => {
    let s = startSession(emptySession(), 1_000_000).session;
    s = markMilestone(s, 'publish', 1_000_000 + ms).session;
    return verdict(s);
  };
  assert.equal(at(GATE_LIMIT_MS - 1).under30, true);
  assert.equal(at(GATE_LIMIT_MS).under30, false);
  assert.equal(at(GATE_LIMIT_MS + 1).under30, false);
  assert.equal(at(GATE_LIMIT_MS - 1).gate2Pass, true);
  assert.equal(at(GATE_LIMIT_MS).gate2Pass, false);
});

test('scorecard: target seema par remaining/percent, actual kata nahi', () => {
  for (const { key, target } of GATE_CRITERIA) {
    const at = (actual) => evaluateGate({ [key]: actual })
      .criteria.find((c) => c.key === key);
    assert.deepEqual(
      [at(0).met, at(0).remaining, at(0).percent],
      [false, target, 0], `${key} 0`);
    if (target > 1) {
      assert.equal(at(target - 1).met, false, `${key} target-1`);
      assert.equal(at(target - 1).remaining, 1, `${key} remaining 1`);
    }
    assert.deepEqual(
      [at(target).met, at(target).remaining, at(target).percent],
      [true, 0, 100], `${key} target`);
    // Target se zyada: actual waisa hi dikhta hai, remaining 0,
    // percent 100 par ruka — sankhya invent/kati nahi.
    assert.equal(at(target + 1).actual, target + 1, `${key} actual`);
    assert.equal(at(target + 1).remaining, 0, `${key} remaining 0`);
    assert.equal(at(target + 1).percent, 100, `${key} percent cap`);
  }
});

// ------------------------------------------------ static sweep
test('static sweep: 1 + bahuvachan, (s), Devanagari ank kahin nahi', () => {
  const files = [
    ...readdirSync(new URL('src/', root)).map((f) => `src/${f}`),
    ...readdirSync(new URL('tools/', root)).map((f) => `tools/${f}`),
    ...readdirSync(root).filter((f) => f.endsWith('.html')),
  ].filter((f) => /\.(js|mjs|html)$/.test(f));
  const plural = /\b1 (creators|minutes|seconds|items|files|bytes|chars|characters|rules|entities|projects|games|levels|steps|sections|parts|entries|icons|targets|frames|rows|blocks|modules|imports|sources|resources|warnings|errors|things|coins|lives|points|days|hours|sessions|checks|tiles)\b/;
  for (const f of files) {
    const text = read(f);
    assert.doesNotMatch(text, plural, `${f}: 1 + bahuvachan`);
    assert.doesNotMatch(text, DEVANAGARI_DIGIT, `${f}: Devanagari ank`);
  }
});

test('placeholder leak: fix/pin hue sandesh saaf hain', () => {
  const samples = [
    formatKb(1048575), formatBytes(1023.5), formatBytes(1048575),
    checkTapTargets([48]).detail,
    feedbackLabels('en').errRating,
  ];
  for (const s of samples) {
    assert.doesNotMatch(s, /\{count\}|\{n\}|%s|undefined|NaN|\(s\)/);
  }
});
