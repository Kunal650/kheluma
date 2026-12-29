// Wave 45 Task 289: range seema aur — 0, 1, cap, cap+1, negative,
// NaN/Infinity, bahut badi sankhya; src status, exporter, verify,
// pilot pages, tools CLI jahan range/seema boli jaati hai.
// Wave 43-44 ke fix (khaali rules 0..-1, pilot ulti minute range,
// exporter 1024 KB, formatBytes) ke aage ke kinare.
// 2+ ke purane sahi roop byte-barkarar, ank Latin, sankhya invent
// nahi (doc: docs/RANGE-SEEMA-WAVE45.md).
//
// Asal bug mile aur fix hue:
//   A. Exporter formatKb negative/NaN/Infinity par "-1 B" /
//      "NaN MB" / "Infinity MB" bolta tha (tools formatBytes pehle
//      se 0 B par girta hai) — ab wahi 0 B.
//   B. Verify checkTapTargets minPx NaN/negative/0 par jhootha PASS
//      (">= NaNpx"); measureFrameTimes thresholds NaN par minFrames
//      seema bypass karke PASS, detail mein NaN/Infinity — ab
//      kharab seema par default seema (48px / FPS_THRESHOLDS).
//   C. Save status formatSavedTime Date-seema se bahar ke finite ms
//      par "NaN:NaN PM" bolta tha — ab khaali (galat input wala
//      purana roop).
//   D. Tools perf measureBundle budget NaN/Infinity/negative par
//      markdown "10 B / 0 B — PASS" jhooth bolta tha — ab kharab
//      budget par default budget, 0 budget waisa hi.
//   E. Storage maxProjects NaN/Infinity par project cap bypass
//      (all.length >= NaN kabhi sach nahi) — ab kharab cap par
//      MAX_PROJECTS, 1/2 wali asal cap waisi hi.
//
// Real phone UNTESTED — Node unit + source sweep hai.
// Users 0, revenue ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createDemoGame } from '../src/app.js';
import { createEmptyGame } from '../src/schema.js';
import { formatKb, EXPORT_MAX_BYTES } from '../src/exporter.js';
import {
  checkTapTargets, measureFrameTimes, FPS_THRESHOLDS, MIN_TAP_TARGET_PX,
} from '../src/verify.js';
import { formatSavedTime } from '../src/save-indicator.js';
import { createProjectStore, MAX_PROJECTS } from '../src/storage.js';
import { shareLinkLengthWarning, SHARE_URL_CAP, SHARE_QR_LIMIT_BYTES }
  from '../src/share.js';
import { formatDuration, GATE_LIMIT_MS } from '../src/pilot-time-tracker.js';
import { normalizeTally, MAX_TALLY_COUNT } from '../src/scorecard-tally.js';
import { formatBytes, measureBundle, bundleTableMarkdown, BUDGETS }
  from '../tools/perf.js';
import { samplePackSummaryLine } from '../tools/build-sample-pack.mjs';
import { decodedLine } from '../tools/verify-poster-qr.mjs';

const root = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');
const DEVANAGARI_DIGIT = /[०-९]/;
const BAD = [-1, -Infinity, NaN, Infinity];

// ------------------------------------------------ exporter (fix A)
test('exporter formatKb: 0/1/2, cap, cap+1, kharab maan par 0 B', () => {
  assert.equal(formatKb(0), '0 B');
  assert.equal(formatKb(1), '1 B');
  assert.equal(formatKb(2), '2 B');
  assert.equal(formatKb(EXPORT_MAX_BYTES), '2.0 MB');
  assert.equal(formatKb(EXPORT_MAX_BYTES + 1), '2.0 MB');
  // Pehle: "-1 B", "NaN MB", "Infinity MB", "-Infinity B".
  for (const v of BAD) assert.equal(formatKb(v), '0 B', String(v));
  assert.equal(formatKb('5'), '0 B');
  assert.equal(formatKb(undefined), '0 B');
  // Bahut badi asal sankhya waisi hi, ank Latin, NaN/Infinity nahi.
  assert.equal(formatKb(1e21), '953674316406250.0 MB');
  assert.doesNotMatch(formatKb(1e21), DEVANAGARI_DIGIT);
});

// ------------------------------------------------ verify (fix B)
test('verify tap: minPx kharab ho to default 48 seema, jhootha PASS nahi', () => {
  assert.equal(MIN_TAP_TARGET_PX, 48);
  // 47px asal mein 48 se neeche hai — kharab minPx use PASS na kare.
  for (const minPx of [0, -1, NaN, Infinity, -Infinity, '48']) {
    const r = checkTapTargets([47], minPx);
    assert.equal(r.status, 'FAIL', String(minPx));
    assert.equal(r.detail, 'under 48px: target-1 47x47');
  }
  // Sahi seema waisi hi: cap par PASS, cap-1 FAIL, 0/1 size FAIL.
  assert.equal(checkTapTargets([48]).status, 'PASS');
  assert.equal(checkTapTargets([48], 48).detail,
    'all 1 tap target >= 48px (measured on device)');
  assert.equal(checkTapTargets([48, 48], 48).detail,
    'all 2 tap targets >= 48px (measured on device)');
  assert.equal(checkTapTargets([0]).status, 'FAIL');
  assert.equal(checkTapTargets([1]).status, 'FAIL');
  assert.equal(checkTapTargets([-1]).status, 'FAIL');
  assert.equal(checkTapTargets([NaN]).status, 'UNTESTED');
  assert.equal(checkTapTargets([Infinity]).status, 'UNTESTED');
  assert.equal(checkTapTargets([1e21]).status, 'PASS');
});

test('verify FPS: thresholds kharab ho to default seema, detail saaf', () => {
  const stamps = (n, step) => Array.from({ length: n }, (_, i) => i * step);
  // Sirf 2 frame: minFrames NaN/0/negative seema bypass na kare.
  for (const minFrames of [NaN, 0, -1, Infinity]) {
    const m = measureFrameTimes(stamps(3, 16.7), { minFrames });
    assert.equal(m.status, 'UNTESTED', String(minFrames));
    assert.match(m.detail, /need >= 30/);
  }
  // passAvgFps NaN/Infinity detail mein na aaye, verdict default se.
  for (const passAvgFps of [NaN, Infinity, -1, 0]) {
    const m = measureFrameTimes(stamps(31, 100), { passAvgFps });
    assert.equal(m.status, 'FAIL', String(passAvgFps));
    assert.doesNotMatch(m.detail, /NaN|Infinity/);
    assert.match(m.detail, /pass needs avg >= 30 FPS and p95 <= 50 ms/);
  }
  // Default seema ke kinare waisi hi: 29 frame UNTESTED, 30 frame naapa.
  assert.equal(measureFrameTimes(stamps(30, 16.7)).status, 'UNTESTED');
  assert.equal(measureFrameTimes(stamps(31, 16.7)).status, 'PASS');
  assert.equal(FPS_THRESHOLDS.minFrames, 30);
});

// ------------------------------------------------ src status (fix C)
test('save status: Date-seema se bahar NaN:NaN nahi, khaali', () => {
  const now = new Date(2026, 0, 1, 15, 42).getTime();
  // Purane sahi roop byte-barkarar.
  assert.equal(formatSavedTime(now - 30_000, 'en', now), 'just now');
  assert.equal(formatSavedTime(now - 60_000, 'en', now), '1 min ago');
  assert.equal(formatSavedTime(now - 120_000, 'en', now), '2 min ago');
  assert.equal(formatSavedTime(now, 'en'), '3:42 PM');
  // Pehle: 1e21 par "NaN:NaN PM" (finite ms, invalid Date).
  for (const v of [1e21, -1e21, 8.64e15 + 1, -8.64e15 - 1, NaN, Infinity]) {
    assert.equal(formatSavedTime(v, 'en', now), '', String(v));
  }
  // Date-seema ke theek andar wala maan ab bhi ghadi bolta hai.
  assert.doesNotMatch(formatSavedTime(8.64e15, 'en'), /NaN/);
});

// ------------------------------------------------ tools perf (fix D)
test('tools perf: budget kharab ho to default, markdown jhooth nahi', () => {
  for (const budget of [NaN, Infinity, -1, 'x']) {
    const r = measureBundle([{ name: 'a.js', bytes: 10 }],
      { editor: budget });
    assert.equal(r.totals.byGroup.editor.budget, BUDGETS.editor,
      String(budget));
    assert.equal(r.totals.byGroup.editor.ok, true);
    const md = bundleTableMarkdown(r);
    assert.doesNotMatch(md, /NaN|Infinity|\/ 0 B/);
    assert.match(md, /- editor: 10 B \/ 1\.50 MiB/);
  }
  // 0 budget asal seema hai: 0 byte PASS, 1 byte FAIL, percent 0.
  const zero = measureBundle([{ name: 'a.js', bytes: 0 }], { editor: 0 });
  assert.equal(zero.totals.byGroup.editor.ok, true);
  const over = measureBundle([{ name: 'a.js', bytes: 1 }], { editor: 0 });
  assert.equal(over.totals.byGroup.editor.ok, false);
  assert.equal(over.totals.byGroup.editor.percent, 0);
  // Cap par PASS, cap+1 FAIL (default budget).
  const cap = measureBundle([{ name: 'a.js', bytes: BUDGETS.editor }]);
  assert.equal(cap.totals.byGroup.editor.ok, true);
  assert.equal(cap.totals.byGroup.editor.percent, 100);
  const capPlus = measureBundle(
    [{ name: 'a.js', bytes: BUDGETS.editor + 1 }]);
  assert.equal(capPlus.totals.byGroup.editor.ok, false);
  // formatBytes kharab maan pehle se 0 B — pin.
  for (const v of BAD) assert.equal(formatBytes(v), '0 B', String(v));
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(1), '1 B');
  assert.equal(formatBytes(2), '2 B');
});

// ------------------------------------------------ storage cap (fix E)
test('storage: maxProjects kharab ho to cap bypass nahi', async () => {
  // NaN/Infinity/0/negative cap par default MAX_PROJECTS lage:
  // pehla save chale (cap 0 wala jhootha reject bhi nahi).
  for (const maxProjects of [NaN, Infinity, 0, -1]) {
    const store = createProjectStore({ indexedDB: null, maxProjects });
    const saved = await store.saveProject(createEmptyGame({ name: 'A' }));
    assert.ok(saved.id, String(maxProjects));
  }
  // Asal cap waisi hi: cap=1 par pehla ok, dusra PROJECT_LIMIT (1).
  const store = createProjectStore({ indexedDB: null, maxProjects: 1 });
  await store.saveProject(createEmptyGame({ name: 'A' }));
  await assert.rejects(
    store.saveProject(createEmptyGame({ name: 'B' })),
    /project limit reached \(1\)/);
  assert.equal(MAX_PROJECTS, 50);
});

// ------------------------------------------------ pin: sahi kinare
test('share seema: QR cap aur URL cap ke dono kinare sach', () => {
  assert.equal(shareLinkLengthWarning(''), null);
  assert.equal(shareLinkLengthWarning('x'), null);
  assert.equal(
    shareLinkLengthWarning('x'.repeat(SHARE_QR_LIMIT_BYTES)), null);
  assert.equal(
    shareLinkLengthWarning('x'.repeat(SHARE_QR_LIMIT_BYTES + 1)).level,
    'qr');
  assert.equal(
    shareLinkLengthWarning('x'.repeat(SHARE_URL_CAP)).level, 'qr');
  const long = shareLinkLengthWarning('x'.repeat(SHARE_URL_CAP + 1));
  assert.equal(long.level, 'long');
  assert.equal(long.chars, SHARE_URL_CAP + 1);
  assert.match(long.en, new RegExp(`${SHARE_URL_CAP + 1} chars`));
  assert.doesNotMatch(long.hi, DEVANAGARI_DIGIT);
});

test('pilot: duration cap, tally cap, kharab maan 0 par', () => {
  assert.equal(formatDuration(0), '00:00');
  assert.equal(formatDuration(1000), '00:01');
  assert.equal(formatDuration(GATE_LIMIT_MS - 1000), '29:59');
  assert.equal(formatDuration(GATE_LIMIT_MS), '30:00');
  for (const v of BAD) assert.equal(formatDuration(v), '00:00', String(v));
  assert.equal(formatDuration(1e21), '12:00:00');
  const tally = normalizeTally(
    { tried: -1, published: NaN, shared: Infinity, returned: 1e21, paid: 1 });
  assert.deepEqual(
    [tally.tried, tally.published, tally.shared, tally.returned, tally.paid],
    [0, 0, 0, MAX_TALLY_COUNT, 1]);
});

test('tools CLI line: 0/1/2 roop byte-barkarar', () => {
  assert.equal(samplePackSummaryLine(0, 0),
    'kheluma sample pack: 0 files, 0 bytes');
  assert.equal(samplePackSummaryLine(1, 1),
    'kheluma sample pack: 1 file, 1 byte');
  assert.equal(samplePackSummaryLine(2, 2),
    'kheluma sample pack: 2 files, 2 bytes');
  assert.equal(decodedLine(0, ''), '  Decoded (0 bytes): ');
  assert.equal(decodedLine(1, 'x'), '  Decoded (1 byte): x');
  assert.equal(decodedLine(2, 'xy'), '  Decoded (2 bytes): xy');
});

test('pilot pages: number input seema aur ulti range nahi', () => {
  const tally = read('scorecard-tally.html');
  assert.match(tally, /input\.min = '0'/);
  assert.match(tally, /aria-valuemin', '0'/);
  const pages = readdirSync(root).filter((f) => f.endsWith('.html'));
  assert.ok(pages.length > 5);
  for (const page of pages) {
    const text = read(page);
    for (const m of text.matchAll(/(\d+(?:\.\d+)?)–(\d+(?:\.\d+)?)/g)) {
      assert.ok(Number(m[1]) <= Number(m[2]),
        `${page}: ulti range ${m[0]}`);
    }
    assert.doesNotMatch(text, DEVANAGARI_DIGIT, `${page}: Devanagari ank`);
  }
});

test('placeholder leak: fix/pin hue status sandesh saaf hain', () => {
  const samples = [
    formatKb(NaN), formatBytes(Infinity),
    checkTapTargets([47], NaN).detail,
    measureFrameTimes([0, 16.7], { minFrames: NaN }).detail,
    formatSavedTime(1e21, 'en'),
    bundleTableMarkdown(measureBundle(
      [{ name: 'a.js', bytes: 10 }], { editor: Infinity })),
    samplePackSummaryLine(2, 2), decodedLine(2, 'xy'),
  ];
  for (const s of samples) {
    assert.doesNotMatch(s, /\{count\}|\{n\}|%s|undefined|NaN|Infinity|\(s\)/);
    assert.doesNotMatch(s, DEVANAGARI_DIGIT);
  }
  // Demo game asal hai — status jaanch khaali game par nahi hui.
  assert.ok(createDemoGame().name.length > 0);
});
