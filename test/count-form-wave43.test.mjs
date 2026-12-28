// Wave 43 Task 279: count form aur — bachi jagah (src status,
// exporter, verify, pilot pages, tools) ekvachan/bahuvachan copy.
// Wave 39-42 ke baad woh kinare jo abhi pin nahi the: rule-delete
// index range, save-indicator relative minute, HUD label count,
// exporter sizeReport, verify tap/frame/cache 1-roop, pilot
// tracker summary help count, scorecard remaining, share/QR lambai
// warning, feedback cap teeno bhasha, tools perf formatBytes aur
// jam/screenshot note. count=0/1/2+ jahan lage, ank Latin, sankhya
// kabhi invent nahi, 2+ ke purane sahi roop byte-barkarar
// (doc: docs/COUNT-FORM-WAVE43.md).
//
// Asal bug mila aur fix hua:
//   A. Khaali rules par rule-delete "index 0 is outside 0..-1"
//      bolta tha — jhoothi range. Ab "there are no rules";
//      1+ par purana range roop waisa hi (src/rule-delete.js).
//
// Real phone UNTESTED — Node unit + source sweep hai.
// Users 0, revenue ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createDemoGame } from '../src/app.js';
import { removeRule, replaceRule } from '../src/rule-delete.js';
import { formatSavedTime } from '../src/save-indicator.js';
import { hudText } from '../src/sim.js';
import { buildExportHtml, EXPORT_REQUIRED_MODULES } from '../src/exporter.js';
import {
  checkTapTargets, measureFrameTimes, runCacheCheck,
} from '../src/verify.js';
import {
  emptySession, startSession, addHelp, summaryText,
} from '../src/pilot-time-tracker.js';
import { evaluateGate } from '../src/scorecard-tally.js';
import { shareLinkLengthWarning, SHARE_URL_CAP } from '../src/share.js';
import { encodeQR } from '../src/qr.js';
import {
  feedbackLabels, MAX_EASY_CHARS, MAX_HARD_CHARS, MAX_PHONE_CHARS,
} from '../src/feedback.js';
import { formatBytes, bundleTableMarkdown, measureBundle } from '../tools/perf.js';

const root = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');
const DEVANAGARI_DIGIT = /[०-९]/;

// ------------------------------------------------ src status (fix A)
test('rule-delete khaali rules: "0..-1" nahi, 1+ par purana range roop', () => {
  const empty = removeRule({ rules: [] }, 0);
  assert.equal(empty.ok, false);
  assert.equal(empty.errors[0].message,
    'index 0 is outside: there are no rules');
  assert.doesNotMatch(empty.errors[0].message, /-1/);
  // replaceRule bhi wahi jaanch use karta hai.
  assert.equal(replaceRule({ rules: [] }, 2, {}).errors[0].message,
    'index 2 is outside: there are no rules');
  // 1 rule: range 0..0; 2 rules: 0..1 — purana roop byte-barkarar.
  const one = { id: 'r1', when: { event: 'gameStart' }, then: { action: 'winGame' } };
  assert.equal(removeRule({ rules: [one] }, 1).errors[0].message,
    'index 1 is outside 0..0');
  assert.equal(removeRule({ rules: [one, one] }, 5).errors[0].message,
    'index 5 is outside 0..1');
  assert.equal(removeRule({ rules: [one] }, -1).errors[0].message,
    'index -1 is outside 0..0');
});

test('save-indicator relative minute: 1/2 teeno bhasha, shabd aparivartit', () => {
  const now = 1_700_000_000_000;
  // मिनट/minute/min teeno mein aparivartit hai — 1 par bhi sahi,
  // aur 60 second se pehle count-vaakya banta hi nahi.
  assert.equal(formatSavedTime(now - 30_000, 'hi', now), 'अभी-अभी');
  assert.equal(formatSavedTime(now - 60_000, 'hi', now), '1 मिनट पहले');
  assert.equal(formatSavedTime(now - 120_000, 'hi', now), '2 मिनट पहले');
  assert.equal(formatSavedTime(now - 60_000, 'en', now), '1 min ago');
  assert.equal(formatSavedTime(now - 120_000, 'en', now), '2 min ago');
  assert.equal(formatSavedTime(now - 60_000, 'hinglish', now), '1 minute pehle');
  assert.equal(formatSavedTime(now - 120_000, 'hinglish', now), '2 minute pehle');
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.doesNotMatch(formatSavedTime(now - 60_000, lang, now),
      DEVANAGARI_DIGIT);
  }
});

test('HUD label count: score/lives/timer 0/1/2 label roop, ank Latin', () => {
  const state = (score, lives, timeLeft) => ({
    game: { settings: {} }, score, lives, timeLeft,
  });
  // Label colon ke pehle hai, count baad mein — 1 par bhi
  // "सिक्के: 1" label hai, count-vaakya nahi.
  assert.equal(hudText(state(0, 3, null)), 'सिक्के: 0 · ❤️ 3');
  assert.equal(hudText(state(1, 1, 1)), 'सिक्के: 1 · ❤️ 1 · ⏱ 1');
  assert.equal(hudText(state(2, 2, 2)), 'सिक्के: 2 · ❤️ 2 · ⏱ 2');
  assert.equal(hudText(state(1, 1, null), { score: 'Coins' }),
    'Coins: 1 · ❤️ 1');
  assert.doesNotMatch(hudText(state(1, 1, 1)), DEVANAGARI_DIGIT);
});

// ------------------------------------------------ exporter baaki
test('exporter sizeReport: external 0 label, size KB, teeno bhasha', () => {
  const jsModules = {};
  for (const name of [...EXPORT_REQUIRED_MODULES, 'sfx']) {
    jsModules[name] = read(`src/${name}.js`);
  }
  const out = buildExportHtml(createDemoGame(),
    { css: read('styles.css'), jsModules });
  assert.equal(out.ok, true);
  // "बाहर से लोड: 0" label count hai; size asal bytes se aata hai,
  // sankhya invent nahi hoti.
  assert.match(out.sizeReport.hi, /फ़ाइल का आकार: [\d.]+ (B|KB|MB) \(सीमा /);
  assert.match(out.sizeReport.hi, /बाहर से लोड: 0 ·/);
  assert.match(out.sizeReport.en, /External requests: 0 · Plays offline/);
  assert.match(out.sizeReport.hinglish, /Bahar se load: 0 ·/);
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.doesNotMatch(out.sizeReport[lang], DEVANAGARI_DIGIT);
    assert.doesNotMatch(out.sizeReport[lang], /undefined|NaN|\{count\}/);
  }
});

// ------------------------------------------------ verify baaki
test('verify tap target: 1 par target, 2+ par purana targets roop', () => {
  assert.equal(checkTapTargets([{ id: 'a', width: 48, height: 48 }]).detail,
    'all 1 tap target >= 48px (measured on device)');
  assert.equal(checkTapTargets([
    { id: 'a', width: 48, height: 48 }, { id: 'b', width: 60, height: 60 },
  ]).detail, 'all 2 tap targets >= 48px (measured on device)');
  // FAIL list roop hai: culprit ke naam, count-shabd invent nahi.
  assert.equal(checkTapTargets([{ id: 'a', width: 10, height: 48 }]).detail,
    'under 48px: a 10x48');
});

test('verify frame count: 1 frame, 2 frames, jank label count', () => {
  assert.match(measureFrameTimes([0, 16]).detail,
    /^only 1 frame measured \(need >= 30\)/);
  assert.match(measureFrameTimes([0, 16, 32]).detail,
    /^only 2 frames measured \(need >= 30\)/);
  const many = measureFrameTimes(
    Array.from({ length: 31 }, (_, i) => i * 16));
  assert.match(many.detail, /^30 frames on this device: avg /);
  assert.match(many.detail, /, jank 0 — /);
});

test('verify cache PASS: 1 entry, 2+ entries, 0 par entries bahuvachan', async () => {
  const caches = {
    keys: async () => ['kheluma-cache-v1'],
    match: async () => ({}),
  };
  const one = await runCacheCheck({ caches, expected: ['./index.html'] });
  assert.equal(one.detail,
    'kheluma-cache-v1 holds all 1 shell entry');
  const two = await runCacheCheck({
    caches, expected: ['./index.html', './styles.css'],
  });
  assert.equal(two.detail,
    'kheluma-cache-v1 holds all 2 shell entries');
  const zero = await runCacheCheck({ caches, expected: [] });
  assert.equal(zero.detail,
    'kheluma-cache-v1 holds all 0 shell entries');
});

// ------------------------------------------------ pilot pages
test('pilot tracker summary: मदद 0/1/2 बार, बार aparivartit', () => {
  const t0 = 1_700_000_000_000;
  let s = startSession(emptySession('C-01'), t0).session ?? emptySession('C-01');
  if (s.startedAt === null) s = { ...s, startedAt: t0 };
  assert.match(summaryText(s, t0), /मदद माँगी: 0 बार/);
  const one = addHelp(s, t0 + 1000, 'atak gaya');
  s = one.session ?? s;
  assert.match(summaryText(s, t0 + 2000), /मदद माँगी: 1 बार/);
  const two = addHelp(s, t0 + 3000, 'phir');
  s = two.session ?? s;
  assert.match(summaryText(s, t0 + 4000), /मदद माँगी: 2 बार/);
  // Inline page copy src wali hi line rakhti hai.
  assert.match(read('pilot-time-tracker.html'),
    /मदद माँगी: \$\{s\.help\.length\} बार/);
});

test('scorecard remaining: 1 aur chahiye, metCount label 0/1/5', () => {
  const r = evaluateGate({ tried: 9, published: 7, shared: 3, returned: 2, paid: 1 });
  const tried = r.criteria.find((c) => c.key === 'tried');
  assert.equal(tried.remaining, 1);
  assert.equal(r.metCount, 4);
  assert.equal(evaluateGate({}).metCount, 0);
  assert.equal(evaluateGate({
    tried: 10, published: 7, shared: 3, returned: 2, paid: 1,
  }).metCount, 5);
  // Inline status: "(1 और चाहिए)" mein चाहिए aparivartit hai,
  // met-line label roop hai (Wave 42 se pin, yahan remaining asal).
  const html = read('scorecard-tally.html');
  assert.match(html, /' \(' \+ c\.remaining \+ ' और चाहिए\)'/);
  assert.doesNotMatch(html, DEVANAGARI_DIGIT);
});

test('pilot static gate copy: 30 मिनट / 10 creators / 7 sankhya asal', () => {
  // Static gate sankhya locked hai (10/7/30) — copy mein wahi
  // ank Latin mein, badli hui sankhya invent nahi.
  for (const f of ['pilot-invite.html', 'pilot-pack.html',
    'pilot-score-sheet.html', 'pilot-time-tracker.html']) {
    const text = read(f);
    assert.match(text, /30 मिनट/, f);
    assert.doesNotMatch(text, DEVANAGARI_DIGIT, f);
    assert.doesNotMatch(text, /\b1 (creators|minutes|seconds)\b/, f);
  }
  assert.match(read('pilot-time-tracker.html'), /10 creators में से कम से कम 7/);
});

// ------------------------------------------------ share / QR / feedback
test('share lambai warning: cap 2+ hai, chars/akshar bahuvachan sahi', () => {
  assert.ok(SHARE_URL_CAP > 1);
  const w = shareLinkLengthWarning('x'.repeat(SHARE_URL_CAP + 1));
  assert.equal(w.chars, SHARE_URL_CAP + 1);
  assert.match(w.en, new RegExp(`\\(${SHARE_URL_CAP + 1} chars\\)`));
  assert.match(w.hi, new RegExp(`\\(${SHARE_URL_CAP + 1} अक्षर\\)`));
  assert.match(w.hinglish, new RegExp(`\\(${SHARE_URL_CAP + 1} akshar\\)`));
  assert.equal(shareLinkLengthWarning('chhota'), null);
});

test('QR too-large: bytes hamesha seema se zyada, bahuvachan sahi jagah', () => {
  const out = encodeQR('x'.repeat(3000));
  assert.equal(out.ok, false);
  assert.match(out.error.message, /\(3000 bytes;/);
  assert.match(out.error.message, /Payload is 3000 bytes;/);
  // 1 byte wala text error banta hi nahi.
  assert.equal(encodeQR('x').ok, true);
  // Inline print-qr copy bhi wahi roop rakhti hai.
  assert.match(read('print-qr.html'), /bytes; ` \+/);
});

test('feedback cap sandesh teeno bhasha: seema 2+, akshar roop sahi', () => {
  for (const cap of [MAX_EASY_CHARS, MAX_HARD_CHARS, MAX_PHONE_CHARS]) {
    assert.ok(cap > 1, `cap ${cap} 2+ hona chahiye`);
  }
  assert.match(feedbackLabels('hi').errEasyLong, /500 अक्षरों से/);
  assert.match(feedbackLabels('en').errEasyLong, /500 characters/);
  assert.match(feedbackLabels('hinglish').errEasyLong, /500 aksharon se/);
  assert.match(feedbackLabels('en').errPhoneLong, /60 characters/);
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.doesNotMatch(feedbackLabels(lang).errHardLong, DEVANAGARI_DIGIT);
  }
});

// ------------------------------------------------ tools baaki
test('tools perf formatBytes: 0/1/2 B label, KiB/MiB ek dashamlav', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(1), '1 B');
  assert.equal(formatBytes(2), '2 B');
  assert.equal(formatBytes(1024), '1.0 KiB');
  assert.equal(formatBytes(2048), '2.0 KiB');
  const table = bundleTableMarkdown(measureBundle({ 'a.js': 1 }));
  assert.match(table, /\| a\.js \| editor \| 1 B \| 100\.0% \|/);
  assert.doesNotMatch(table, /undefined|NaN/);
});

test('tools jam/screenshot note: cap 2+, tiles label count', () => {
  const jam = read('tools/jam-demo.mjs');
  // Note caps (80/120/24 akshar) sab 2+ hain, akshar aparivartit.
  for (const cap of [80, 120, 24]) {
    assert.match(jam, new RegExp(`max ${cap} akshar`));
  }
  const shots = read('tools/make-screenshots.mjs');
  // tiles=/entities= label count hai, count-vaakya nahi.
  assert.match(shots, /tiles=\$\{stats\.tilesDrawn\} entities=\$\{stats\.entitiesDrawn\}/);
  assert.match(shots, /\$\{png\.length\} bytes/);
  // Icon PNG hamesha 2+ bytes ka hota hai (192/512 size), isliye
  // "bytes" bahuvachan sahi jagah; expected bhi size*size*4 hai.
  const icons = read('tools/make-icons.mjs');
  assert.match(icons, /expected \$\{width \* height \* 4\} bytes/);
  assert.match(icons, /\$\{png\.length\} bytes/);
});

// ------------------------------------------------ sweep
test('sweep pilot+src status: static "1 + bahuvachan", Devanagari ank nahi', () => {
  const files = [
    ...readdirSync(root).filter((f) => f.startsWith('pilot-') && f.endsWith('.html')),
    'scorecard-tally.html', 'verify.html', 'print-qr.html',
    'src/rule-delete.js', 'src/save-indicator.js', 'src/sim.js',
    'src/exporter.js', 'src/verify.js', 'tools/perf.js',
  ];
  assert.ok(files.length > 10);
  const plural = '(?:creators|minutes|seconds|rules|entities|things|files|bytes|chars|characters|items|keys|rows|blocks|modules|errors|warnings|steps|games|levels|templates|tiles|sprites|players|attempts|sections|parts|criteria|entries|targets|frames|icons|resources|imports|sources|points|lives)';
  for (const f of files) {
    const text = read(f);
    assert.doesNotMatch(text, new RegExp(`\\b1 ${plural}\\b`), f);
    // Hindi static ekvachan ke saath bahuvachan roop nahi.
    assert.doesNotMatch(text,
      /1 (मिनटों|सेकंडों|चीज़ें|नियमों|सिक्के|कदमों|दिनों)/, f);
    assert.doesNotMatch(text, DEVANAGARI_DIGIT, f);
  }
});

test('fix/pin hue sandeshon mein placeholder/NaN leak nahi', () => {
  const now = 1_700_000_000_000;
  const msgs = [
    removeRule({ rules: [] }, 0).errors[0].message,
    removeRule({ rules: [{ id: 'r' }] }, 9).errors[0].message,
    formatSavedTime(now - 60_000, 'hi', now),
    hudText({ game: { settings: {} }, score: 1, lives: 1, timeLeft: 1 }),
    checkTapTargets([{ width: 48, height: 48 }]).detail,
    measureFrameTimes([0, 16]).detail,
    formatBytes(1),
    shareLinkLengthWarning('x'.repeat(SHARE_URL_CAP + 1)).en,
  ];
  for (const m of msgs) {
    assert.doesNotMatch(m, /\{count\}|\{n\}|%s|undefined|NaN|\(s\)/);
  }
});
