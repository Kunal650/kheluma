// Wave 11 Task 119 tests: pilot scorecard tally tool
// (scorecard-tally.html + src/scorecard-tally.js).
// Logic tests pin the locked gate (10 / >=7 / >=3 / >=2 / >=1 from
// docs/PILOT-SCORECARD.md), honest all-zero defaults, sanitising, and
// storage round-trip. Page tests pin the standalone contract (zero
// external refs, Hindi labels, reset, localStorage) and that the
// inline logic copy has not drifted from src/scorecard-tally.js.
// Real browser rendering needs a browser; these tests pin everything
// Node can honestly check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  GATE_CRITERIA,
  TALLY_STORAGE_KEY,
  emptyTally,
  normalizeTally,
  evaluateGate,
  saveTally,
  loadTally,
  clearTally,
} from '../src/scorecard-tally.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const html = read('scorecard-tally.html');
const DEVANAGARI = /[\u0900-\u097F]/;

const FULL = { tried: 10, published: 7, shared: 3, returned: 2, paid: 1 };

function inlineTallyCode() {
  const m = html.match(
    /\/\/ ==== BEGIN INLINE COPY: src\/scorecard-tally\.js[^\n]*\n([\s\S]*?)\n\/\/ ==== END INLINE COPY: src\/scorecard-tally\.js ====/
  );
  assert.ok(m, 'inline copy markers present');
  return m[1];
}

test('gate criteria are the locked scorecard targets, in order', () => {
  assert.deepEqual(
    GATE_CRITERIA.map((c) => [c.key, c.target]),
    [
      ['tried', 10],
      ['published', 7],
      ['shared', 3],
      ['returned', 2],
      ['paid', 1],
    ]
  );
  for (const c of GATE_CRITERIA) assert.match(c.labelHi, DEVANAGARI);
});

test('default tally is honest zeros, gate pending (no fake data)', () => {
  assert.deepEqual(emptyTally(), {
    tried: 0,
    published: 0,
    shared: 0,
    returned: 0,
    paid: 0,
    realPhonePass: false,
  });
  const r = evaluateGate(emptyTally());
  assert.equal(r.metCount, 0);
  assert.equal(r.gatePass, false);
  assert.equal(r.realPhonePass, false);
  assert.equal(r.overallPass, false);
  assert.deepEqual(
    r.criteria.map((c) => [c.actual, c.remaining, c.percent, c.met]),
    [
      [0, 10, 0, false],
      [0, 7, 0, false],
      [0, 3, 0, false],
      [0, 2, 0, false],
      [0, 1, 0, false],
    ]
  );
});

test('exact targets pass the gate; overall also needs real-phone', () => {
  const noPhone = evaluateGate({ ...FULL, realPhonePass: false });
  assert.equal(noPhone.metCount, 5);
  assert.equal(noPhone.gatePass, true);
  assert.equal(noPhone.overallPass, false, 'real-phone still pending');

  const withPhone = evaluateGate({ ...FULL, realPhonePass: true });
  assert.equal(withPhone.gatePass, true);
  assert.equal(withPhone.realPhonePass, true);
  assert.equal(withPhone.overallPass, true);
  assert.ok(withPhone.criteria.every((c) => c.met && c.remaining === 0 && c.percent === 100));
});

test('one short on any criterion keeps the gate pending, remaining shown', () => {
  for (const key of Object.keys(FULL)) {
    const r = evaluateGate({ ...FULL, [key]: FULL[key] - 1, realPhonePass: true });
    assert.equal(r.gatePass, false, `${key} one short`);
    assert.equal(r.overallPass, false, `${key} one short`);
    assert.equal(r.metCount, 4);
    const c = r.criteria.find((x) => x.key === key);
    assert.equal(c.met, false);
    assert.equal(c.remaining, 1);
  }
});

test('over-target counts stay honest; only bar percent caps at 100', () => {
  const r = evaluateGate({ tried: 12, published: 9, shared: 3, returned: 2, paid: 2, realPhonePass: true });
  assert.equal(r.overallPass, true);
  const tried = r.criteria.find((c) => c.key === 'tried');
  assert.equal(tried.actual, 12, 'actual not capped down to target');
  assert.equal(tried.percent, 100);
  assert.equal(tried.remaining, 0);
  // Partial percent rounds for the bar.
  assert.equal(evaluateGate({ tried: 5 }).criteria[0].percent, 50);
  assert.equal(evaluateGate({ published: 1 }).criteria[1].percent, 14);
});

test('normalizeTally sanitises bad input down, never up', () => {
  assert.deepEqual(normalizeTally(null), emptyTally());
  assert.deepEqual(normalizeTally('10'), emptyTally());
  assert.deepEqual(normalizeTally([10, 7, 3, 2, 1]), emptyTally());
  assert.deepEqual(
    normalizeTally({
      tried: -3,
      published: 6.9,
      shared: NaN,
      returned: '2',
      paid: Infinity,
      realPhonePass: 'yes',
      extra: 99,
    }),
    { tried: 0, published: 6, shared: 0, returned: 0, paid: 0, realPhonePass: false }
  );
  // Missing fields are 0; only exactly true passes the phone check.
  assert.deepEqual(normalizeTally({ tried: 4, realPhonePass: true }), {
    ...emptyTally(),
    tried: 4,
    realPhonePass: true,
  });
});

test('storage round-trip, clear, and corrupt record falls back to zeros', () => {
  const store = new Map();
  assert.deepEqual(loadTally(store), emptyTally(), 'nothing saved yet');

  const tally = { ...FULL, realPhonePass: true };
  assert.deepEqual(saveTally(tally, store), { saved: true, key: TALLY_STORAGE_KEY });
  assert.deepEqual(loadTally(store), tally);

  assert.deepEqual(clearTally(store), { cleared: true, key: TALLY_STORAGE_KEY });
  assert.deepEqual(loadTally(store), emptyTally());

  store.set(TALLY_STORAGE_KEY, 'not json {');
  assert.deepEqual(loadTally(store), emptyTally(), 'corrupt JSON -> zeros');
  store.set(TALLY_STORAGE_KEY, JSON.stringify({ version: 999, tally }));
  assert.deepEqual(loadTally(store), emptyTally(), 'wrong version -> zeros');
  store.set(
    TALLY_STORAGE_KEY,
    JSON.stringify({ version: 1, tally: { tried: -5, paid: 'x', realPhonePass: 1 } })
  );
  assert.deepEqual(loadTally(store), emptyTally(), 'stored junk sanitised');

  // No adapter: honestly reported, nothing persisted.
  assert.deepEqual(saveTally(tally), { saved: false, reason: 'no-storage' });
  assert.deepEqual(loadTally(), emptyTally());
  assert.deepEqual(clearTally(), { cleared: false, reason: 'no-storage' });
});

test('scorecard-tally.html exists, Hindi page, name + descriptor + honest board', () => {
  assert.ok(existsSync(new URL('scorecard-tally.html', root)));
  assert.match(html, /<!DOCTYPE html>/i);
  assert.match(html, /<html lang="hi">/);
  assert.match(html, /खेलुमा/);
  assert.ok(html.includes('Kheluma: make 2D games in your browser'), 'exact descriptor');
  assert.ok(html.includes('users 0'), 'honest users 0 line');
  assert.ok(html.includes('revenue ₹0'), 'honest revenue 0 line');
  assert.ok(html.includes('play-and-earn'), 'not play-and-earn');
  assert.ok(html.includes('approved payment path'), 'paid criterion honesty');
});

test('zero external requests: standalone, file:// safe', () => {
  assert.doesNotMatch(html, /\b(?:src|href)\s*=\s*["']https?:\/\//i);
  assert.doesNotMatch(html, /\b(?:src|href)\s*=\s*["']\/\//i);
  assert.doesNotMatch(html, /<link\b/i, 'no stylesheet/manifest links');
  assert.doesNotMatch(html, /<img\b/i, 'no images to fetch');
  assert.doesNotMatch(html, /<script[^>]*\bsrc\s*=/i, 'scripts are inline');
  assert.doesNotMatch(html, /@import\b|url\(\s*["']?https?:/i);
  assert.doesNotMatch(html, /\bfetch\s*\(|XMLHttpRequest|WebSocket/);
  assert.doesNotMatch(html, /^\s*import\s/m, 'no module import (file:// safe)');
});

test('page wiring: inputs start at 0, phone unchecked, bars, reset, localStorage', () => {
  // Rows are built from GATE_CRITERIA; inputs default to value 0.
  assert.match(html, /GATE_CRITERIA\.forEach/);
  assert.match(html, /input\.type = 'number'/);
  assert.match(html, /input\.value = '0'/);
  assert.match(html, /input\.min = '0'/);
  assert.match(html, /addEventListener\('input', render\)/);
  // Real-phone checkbox present and not pre-checked (no fake pass).
  assert.match(html, /<input type="checkbox" id="real-phone-pass">/);
  assert.doesNotMatch(html, /id="real-phone-pass"[^>]*\bchecked\b/);
  assert.match(html, /Real-phone check पास हुआ/);
  // Live bars + honest pending/PASS summary.
  assert.match(html, /role', 'progressbar'/);
  assert.match(html, /evaluateGate\(readForm\(\)\)/);
  assert.ok(html.includes('Overall: pending'));
  assert.ok(html.includes('Overall: PASS'));
  assert.ok(html.includes('अभी बाकी'), 'Hindi remaining status');
  // localStorage save/load + reset button that clears.
  assert.match(html, /window\.localStorage/);
  assert.match(html, /saveTally\(result\.tally, storage\(\)\)/);
  assert.match(html, /loadTally\(storage\(\)\)/);
  assert.match(html, /id="reset-btn"/);
  assert.match(html, /सब 0 पर reset करो/);
  assert.match(html, /clearTally\(storage\(\)\)/);
  assert.match(html, /writeForm\(emptyTally\(\)\)/);
});

test('inline tally copy matches src/scorecard-tally.js exactly (export aside)', () => {
  const src = read('src/scorecard-tally.js').replace(/^export /gm, '').trim();
  assert.equal(
    inlineTallyCode().trim(),
    src,
    'inline copy drifted from src/scorecard-tally.js — re-inline it into scorecard-tally.html'
  );
  assert.match(html, /file:\/\//, 'inline choice justified in page');
});

test('inline tally code actually evaluates the gate (functional, offline)', () => {
  const make = new Function(
    inlineTallyCode() + '\nreturn { GATE_CRITERIA, emptyTally, evaluateGate };'
  );
  const inline = make();
  assert.equal(inline.evaluateGate(inline.emptyTally()).overallPass, false);
  assert.equal(
    inline.evaluateGate({ ...FULL, realPhonePass: true }).overallPass,
    true
  );
  assert.equal(inline.GATE_CRITERIA.length, 5);
});
