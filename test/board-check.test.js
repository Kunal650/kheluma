// Wave 10 Task 115 tests: board/ledger consistency checker
// (tools/check-board.mjs). Fixture texts asli formats ki nakal hain —
// README/BOARD table, index board line + coordinator comment, LEDGER
// header + verdict rows — taaki mismatch pakda jaye bina asli files
// chhuye. Aakhri tests asli repo files par check chalate hain; ledger
// number hardcode nahi hai, parse hota hai, isiliye coordinator ke
// agle bump (jaise 107 -> 112) par bhi ye pass rahenge jab tak chaaro
// jagah aur PASS rows saath badhein.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkBoard,
  countLedgerVerdicts,
  extractBoardClaims,
  readBoardFiles,
} from '../tools/check-board.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// Consistent fixture: ledger 3 (3 PASS rows + 1 DEFERRED), users 0,
// revenue ₹0, cost ₹0 — chaaro files mein ek jaisa.
function fixtureFiles(overrides = {}) {
  const files = {
    'README.md': [
      '## ईमानदार बोर्ड / Honest board',
      '',
      '| Metric | Value |',
      '| --- | --- |',
      '| Users | 0 |',
      '| Revenue | ₹0 |',
      '| Cost | ₹0 |',
      '| Ledger | 3/100,000 PASS (Wave 1; 4 deferred, not counted) |',
      '',
      '- Optional packs: ₹199–499 each. Bundle: ₹999.',
      'Actual sales so far: ₹0.',
    ].join('\n'),
    'docs/BOARD.md': [
      '## Board',
      '',
      '| Metric | Value |',
      '| --- | --- |',
      '| Users | 0 |',
      '| Revenue | ₹0 |',
      '| Cost | ₹0 |',
      '| Ledger | 3/100,000 PASS (Wave 1) |',
    ].join('\n'),
    'index.html': [
      '<!-- Honest board: coordinator yahin se bump karta hai (Ledger 3/100,000). -->',
      '<p class="board">Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 3/100,000 PASS · Wave 1</p>',
    ].join('\n'),
    'docs/LEDGER.md': [
      '# Kheluma ledger',
      '**Board: 3 / 100,000 PASS · Users 0 · Revenue ₹0 · Cost ₹0**',
      '',
      '## Wave 1 (Tasks 1-4; 3 PASS, 1 DEFERRED)',
      '| # | Task | Verdict | Evidence |',
      '|---|---|---|---|',
      '| 1 | Scaffold | PASS | tests green, validator PASS bhi |',
      '| 2 | Schema | PASS | tests green |',
      '| 3 | Sim | PASS | tests green |',
      '| 4 | Multi-level | DEFERRED | pilot ke baad |',
      '',
      'Honest limits: users 0, revenue ₹0, cost ₹0. Ledger **2/100,000 PASS** (purana wave snapshot).',
      '| **Total** | | **2 / 100,000** | | | purana total, historical |',
    ].join('\n'),
  };
  return { ...files, ...overrides };
}

test('consistent fixture PASS: ledger/users/revenue/cost + PASS rows match', () => {
  const result = checkBoard(fixtureFiles());
  assert.deepEqual(result.problems, []);
  assert.equal(result.ok, true);
  assert.equal(result.summary.ledger, 3);
  assert.equal(result.summary.users, 0);
  assert.equal(result.summary.revenue, 0);
  assert.equal(result.summary.cost, 0);
  assert.equal(result.summary.passRows, 3);
  assert.equal(result.summary.deferredRows, 1);
});

test('ledger mismatch FAIL: index.html purana number reh gaya', () => {
  const files = fixtureFiles();
  files['index.html'] = files['index.html'].replaceAll('3/100,000', '2/100,000');
  const result = checkBoard(files);
  assert.equal(result.ok, false);
  assert.ok(
    result.problems.some((p) => p.includes('Ledger mismatch') && p.includes('index.html=2')),
    `problems: ${result.problems.join(' | ')}`,
  );
});

test('ledger mismatch FAIL: index comment bump bhool gaya, board line sahi hai', () => {
  const files = fixtureFiles();
  files['index.html'] = files['index.html'].replace(
    '(Ledger 3/100,000)',
    '(Ledger 2/100,000)',
  );
  const result = checkBoard(files);
  assert.equal(result.ok, false);
  assert.ok(result.problems.some((p) => p.includes('Ledger mismatch')));
});

test('users mismatch FAIL pakda jata hai', () => {
  const files = fixtureFiles();
  files['docs/BOARD.md'] = files['docs/BOARD.md'].replace('| Users | 0 |', '| Users | 5 |');
  const result = checkBoard(files);
  assert.equal(result.ok, false);
  assert.ok(
    result.problems.some((p) => p.includes('Users mismatch') && p.includes('docs/BOARD.md=5')),
    `problems: ${result.problems.join(' | ')}`,
  );
});

test('revenue mismatch FAIL pakda jata hai', () => {
  const files = fixtureFiles();
  files['index.html'] = files['index.html'].replace('Revenue ₹0', 'Revenue ₹499');
  const result = checkBoard(files);
  assert.equal(result.ok, false);
  assert.ok(
    result.problems.some((p) => p.includes('Revenue mismatch') && p.includes('index.html=499')),
    `problems: ${result.problems.join(' | ')}`,
  );
});

test('cost mismatch FAIL pakda jata hai', () => {
  const files = fixtureFiles();
  files['README.md'] = files['README.md'].replace('| Cost | ₹0 |', '| Cost | ₹99 |');
  const result = checkBoard(files);
  assert.equal(result.ok, false);
  assert.ok(result.problems.some((p) => p.includes('Cost mismatch')));
});

test('PASS rows board number se kam hon to FAIL (ledger daawa phula hua)', () => {
  const files = fixtureFiles();
  files['docs/LEDGER.md'] = files['docs/LEDGER.md'].replace(
    '| 3 | Sim | PASS | tests green |',
    '| 3 | Sim | REWORK | fix baaki hai |',
  );
  const result = checkBoard(files);
  assert.equal(result.ok, false);
  assert.ok(
    result.problems.some((p) => p.includes('PASS rows 2') && p.includes('3/100,000')),
    `problems: ${result.problems.join(' | ')}`,
  );
});

test('duplicate task number FAIL (count phulane ki koshish)', () => {
  const files = fixtureFiles();
  files['docs/LEDGER.md'] += '\n| 3 | Sim dobara | PASS | duplicate |\n';
  const result = checkBoard(files);
  assert.equal(result.ok, false);
  // Wave 40 Task 264: ek duplicate number par ekvachan roop.
  assert.ok(result.problems.some((p) => p.includes('duplicate task number 3')));
});

test('board claim gayab ho to FAIL, chupchaap pass nahi', () => {
  const files = fixtureFiles({ 'docs/BOARD.md': '# Board\n\nNumbers yahan nahi hain.\n' });
  const result = checkBoard(files);
  assert.equal(result.ok, false);
  assert.ok(result.problems.some((p) => p.includes('docs/BOARD.md') && p.includes('Ledger')));
  assert.ok(result.problems.some((p) => p.includes('docs/BOARD.md') && p.includes('Users')));
});

test('extractBoardClaims pricing/math ke ₹ ko board claim nahi manta', () => {
  const claims = extractBoardClaims(
    '| Revenue | ₹0 |\nPacks ₹199–499, bundle ₹999, 28 × ₹999 = ₹27,972 gross.',
  );
  assert.deepEqual(claims.revenue, [0]);
});

test('countLedgerVerdicts sirf verdict column ginta hai, evidence ka PASS nahi', () => {
  const verdicts = countLedgerVerdicts(
    [
      '| 1 | A | PASS | validator PASS, tests PASS |',
      '| 2 | B | DEFERRED | PASS baad mein |',
      '| 3 | C | REJECT | — |',
    ].join('\n'),
  );
  assert.equal(verdicts.counts.PASS, 1);
  assert.equal(verdicts.counts.DEFERRED, 1);
  assert.equal(verdicts.counts.REJECT, 1);
  assert.deepEqual(verdicts.duplicates, []);
});

test('asli repo files abhi consistent hain (ledger number parse hota hai, hardcode nahi)', () => {
  const result = checkBoard(readBoardFiles(ROOT));
  assert.deepEqual(result.problems, []);
  assert.equal(result.ok, true);
  assert.ok(result.summary.ledger > 0);
  assert.equal(result.summary.passRows, result.summary.ledger);
  // Chaaro files ka ledger claim summary se barabar — bump ke baad bhi
  // yahi shart rahegi, koi fixed number assert nahi ho raha.
  for (const name of ['README.md', 'docs/BOARD.md', 'index.html']) {
    const text = readFileSync(join(ROOT, name), 'utf8');
    for (const value of extractBoardClaims(text).ledger) {
      assert.equal(value, result.summary.ledger, `${name} ledger claim`);
    }
  }
});

test('CLI asli repo par exit 0 + summary print karta hai', () => {
  const out = execFileSync(process.execPath, [join(ROOT, 'tools/check-board.mjs')], {
    encoding: 'utf8',
  });
  assert.match(out, /Board check PASS: Ledger \d+\/100,000/);
  assert.match(out, /Users \d+ · Revenue ₹\d+ · Cost ₹\d+/);
});
