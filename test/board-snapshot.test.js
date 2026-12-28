// Wave 18 Task 155 tests: daily board snapshot tool
// (tools/board-snapshot.mjs). Fixture board texts board-check.test.js
// wale formats ki nakal hain; CSV hamesha temp file mein likhi jati
// hai, asli docs/board-history.csv sirf padhi jati hai (aakhri tests)
// taaki test run history ko kabhi na badle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CSV_HEADER,
  formatCsv,
  isValidDateString,
  parseCsv,
  rowFromSummary,
  snapshotBoard,
  todayIST,
  upsertRow,
} from '../tools/board-snapshot.mjs';
import { checkBoard, readBoardFiles } from '../tools/check-board.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// Consistent fixture: ledger 3, users 0, revenue ₹0, cost ₹0.
function fixtureFiles(overrides = {}) {
  const files = {
    'README.md': [
      '| Users | 0 |',
      '| Revenue | ₹0 |',
      '| Cost | ₹0 |',
      '| Ledger | 3/100,000 PASS (Wave 1) |',
    ].join('\n'),
    'docs/BOARD.md': [
      '| Users | 0 |',
      '| Revenue | ₹0 |',
      '| Cost | ₹0 |',
      '| Ledger | 3/100,000 PASS (Wave 1) |',
    ].join('\n'),
    'index.html':
      '<p class="board">Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 3/100,000 PASS</p>',
    'docs/LEDGER.md': [
      '**Board: 3 / 100,000 PASS · Users 0 · Revenue ₹0 · Cost ₹0**',
      '| 1 | A | PASS | ok |',
      '| 2 | B | PASS | ok |',
      '| 3 | C | PASS | ok |',
    ].join('\n'),
  };
  return { ...files, ...overrides };
}

function tempCsv(initialText) {
  const dir = mkdtempSync(join(tmpdir(), 'kheluma-board-snapshot-'));
  const csvPath = join(dir, 'board-history.csv');
  if (initialText !== undefined) writeFileSync(csvPath, initialText, 'utf8');
  return csvPath;
}

test('nayi date par row append hoti hai, header ke saath CSV banti hai', () => {
  const csvPath = tempCsv();
  const result = snapshotBoard({
    csvPath,
    date: '2026-12-28',
    files: fixtureFiles(),
  });
  assert.equal(result.action, 'added');
  assert.deepEqual(result.row, {
    date: '2026-12-28',
    ledger: 3,
    users: 0,
    revenue_inr: 0,
  });
  assert.equal(
    readFileSync(csvPath, 'utf8'),
    `${CSV_HEADER}\n2026-12-28,3,0,0\n`,
  );
});

test('duplicate date par nayi row nahi, wahi row update hoti hai', () => {
  const csvPath = tempCsv(`${CSV_HEADER}\n2026-12-28,2,0,0\n`);
  const result = snapshotBoard({
    csvPath,
    date: '2026-12-28',
    files: fixtureFiles(),
  });
  assert.equal(result.action, 'updated');
  assert.equal(result.totalRows, 1);
  assert.equal(
    readFileSync(csvPath, 'utf8'),
    `${CSV_HEADER}\n2026-12-28,3,0,0\n`,
  );
});

test('wahi date + wahi numbers dobara chalane par unchanged, file nahi badalti', () => {
  const initial = `${CSV_HEADER}\n2026-12-28,3,0,0\n`;
  const csvPath = tempCsv(initial);
  const result = snapshotBoard({
    csvPath,
    date: '2026-12-28',
    files: fixtureFiles(),
  });
  assert.equal(result.action, 'unchanged');
  assert.equal(readFileSync(csvPath, 'utf8'), initial);
});

test('alag-alag dates ki rows date order mein sorted rehti hain', () => {
  const csvPath = tempCsv(`${CSV_HEADER}\n2026-12-30,5,1,199\n`);
  snapshotBoard({ csvPath, date: '2026-12-28', files: fixtureFiles() });
  snapshotBoard({ csvPath, date: '2026-12-29', files: fixtureFiles() });
  assert.deepEqual(parseCsv(readFileSync(csvPath, 'utf8')), [
    { date: '2026-12-28', ledger: 3, users: 0, revenue_inr: 0 },
    { date: '2026-12-29', ledger: 3, users: 0, revenue_inr: 0 },
    { date: '2026-12-30', ledger: 5, users: 1, revenue_inr: 199 },
  ]);
});

test('board inconsistent ho to snapshot mana, CSV chhui nahi jati', () => {
  const initial = `${CSV_HEADER}\n2026-12-27,2,0,0\n`;
  const csvPath = tempCsv(initial);
  const files = fixtureFiles();
  files['index.html'] = files['index.html'].replace('3/100,000', '2/100,000');
  assert.throws(
    () => snapshotBoard({ csvPath, date: '2026-12-28', files }),
    /board inconsistent/,
  );
  assert.equal(readFileSync(csvPath, 'utf8'), initial);
});

test('malformed maujooda CSV par rukta hai, history overwrite nahi hoti', () => {
  for (const bad of [
    'galat,header\n2026-12-28,3,0,0\n',
    `${CSV_HEADER}\n2026-12-28,teen,0,0\n`,
    `${CSV_HEADER}\n2026-12-28,3,0\n`,
    `${CSV_HEADER}\n2026-02-30,3,0,0\n`,
    `${CSV_HEADER}\n2026-12-28,3,0,0\n2026-12-28,3,0,0\n`,
  ]) {
    const csvPath = tempCsv(bad);
    assert.throws(
      () => snapshotBoard({ csvPath, date: '2026-12-29', files: fixtureFiles() }),
      /CSV/,
      `malformed CSV accept ho gayi: ${JSON.stringify(bad)}`,
    );
    assert.equal(readFileSync(csvPath, 'utf8'), bad);
  }
});

test('galat date reject hoti hai (format + asli calendar date)', () => {
  assert.equal(isValidDateString('2026-12-28'), true);
  assert.equal(isValidDateString('2024-02-29'), true);
  assert.equal(isValidDateString('2026-02-29'), false);
  assert.equal(isValidDateString('2026-13-01'), false);
  assert.equal(isValidDateString('28-12-2026'), false);
  assert.equal(isValidDateString(''), false);
  assert.throws(
    () => rowFromSummary({ ledger: 3, users: 0, revenue: 0 }, '2026-02-30'),
    /date/,
  );
});

test('rowFromSummary null/negative numbers reject karta hai', () => {
  assert.throws(
    () => rowFromSummary({ ledger: null, users: 0, revenue: 0 }, '2026-12-28'),
    /ledger/,
  );
  assert.throws(
    () => rowFromSummary({ ledger: 3, users: -1, revenue: 0 }, '2026-12-28'),
    /users/,
  );
  assert.throws(
    () => rowFromSummary({ ledger: 3, users: 0, revenue: 1.5 }, '2026-12-28'),
    /revenue/,
  );
});

test('parseCsv/formatCsv round-trip + khaali file = koi row nahi', () => {
  assert.deepEqual(parseCsv(''), []);
  const rows = [
    { date: '2026-12-29', ledger: 10, users: 2, revenue_inr: 499 },
    { date: '2026-12-28', ledger: 3, users: 0, revenue_inr: 0 },
  ];
  assert.deepEqual(parseCsv(formatCsv(rows)), [rows[1], rows[0]]);
  assert.ok(formatCsv(rows).endsWith('\n'));
});

test('upsertRow input rows mutate nahi karta', () => {
  const rows = [{ date: '2026-12-28', ledger: 3, users: 0, revenue_inr: 0 }];
  const { rows: next, action } = upsertRow(rows, {
    date: '2026-12-28',
    ledger: 9,
    users: 0,
    revenue_inr: 0,
  });
  assert.equal(action, 'updated');
  assert.equal(rows[0].ledger, 3);
  assert.equal(next[0].ledger, 9);
});

test('todayIST Asia/Kolkata ka din deta hai, UTC ka nahi', () => {
  // 2026-12-28T20:00Z = 2026-12-29 01:30 IST.
  assert.equal(todayIST(new Date('2026-12-28T20:00:00Z')), '2026-12-29');
  assert.equal(todayIST(new Date('2026-12-28T10:00:00Z')), '2026-12-28');
});

test('asli docs/board-history.csv honest hai: dates unique/sorted, numbers board se aage nahi', () => {
  const text = readFileSync(join(ROOT, 'docs/board-history.csv'), 'utf8');
  const rows = parseCsv(text);
  assert.ok(rows.length >= 1, 'kam se kam initial row honi chahiye');
  const dates = rows.map((r) => r.date);
  assert.deepEqual(dates, [...dates].sort());
  // History ka koi number aaj ke verified board se bada nahi ho
  // sakta (ledger/users/revenue sirf badhte hain) — phula hua
  // historical daawa yahin pakda jayega. Board number hardcode
  // nahi hai, check-board se parse hota hai.
  const board = checkBoard(readBoardFiles(ROOT));
  assert.equal(board.ok, true, board.problems.join(' | '));
  for (const row of rows) {
    assert.ok(row.ledger <= board.summary.ledger, `${row.date} ledger`);
    assert.ok(row.users <= board.summary.users, `${row.date} users`);
    assert.ok(row.revenue_inr <= board.summary.revenue, `${row.date} revenue`);
  }
});

test('CLI temp CSV par asli board ka snapshot likhta hai, dobara unchanged', () => {
  const csvPath = tempCsv();
  const args = [
    join(ROOT, 'tools/board-snapshot.mjs'),
    '--date',
    '2026-12-28',
    '--csv',
    csvPath,
  ];
  const out1 = execFileSync(process.execPath, args, { encoding: 'utf8' });
  assert.match(out1, /Board snapshot added: 2026-12-28,\d+,\d+,\d+/);
  const out2 = execFileSync(process.execPath, args, { encoding: 'utf8' });
  assert.match(out2, /Board snapshot unchanged: 2026-12-28,/);
  assert.equal(parseCsv(readFileSync(csvPath, 'utf8')).length, 1);
});

test('CLI galat --date par exit 1 deta hai', () => {
  assert.throws(
    () =>
      execFileSync(
        process.execPath,
        [join(ROOT, 'tools/board-snapshot.mjs'), '--date', '2026-02-30'],
        { encoding: 'utf8', stdio: 'pipe' },
      ),
    (err) => err.status === 1 && /Board snapshot FAIL/.test(String(err.stderr)),
  );
});
