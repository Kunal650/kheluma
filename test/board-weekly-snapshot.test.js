// Wave 19 Task 159 tests: weekly board snapshot cron-ready script
// (tools/board-weekly-snapshot.mjs). CSV hamesha temp file mein likhi
// jati hai; asli docs/board-weekly-history.csv sirf padhi jati hai
// (aakhri honesty test) taaki test run history ko kabhi na badle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  WEEKLY_CSV_HEADER,
  formatWeeklyCsv,
  isoWeekKey,
  parseWeeklyCsv,
  upsertWeekRow,
  weeklyRowFromSummary,
  weeklySnapshotBoard,
} from '../tools/board-weekly-snapshot.mjs';
import { todayIST } from '../tools/board-snapshot.mjs';
import { checkBoard, readBoardFiles } from '../tools/check-board.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CLI = join(ROOT, 'tools/board-weekly-snapshot.mjs');

// Consistent fixture: ledger 3, users 0, revenue ₹0, cost ₹0.
function fixtureFiles(ledger = 3) {
  const passRows = Array.from(
    { length: ledger },
    (_, i) => `| ${i + 1} | Task ${i + 1} | PASS | ok |`,
  ).join('\n');
  return {
    'README.md': [
      '| Users | 0 |',
      '| Revenue | ₹0 |',
      '| Cost | ₹0 |',
      `| Ledger | ${ledger}/100,000 PASS (Wave 1) |`,
    ].join('\n'),
    'docs/BOARD.md': [
      '| Users | 0 |',
      '| Revenue | ₹0 |',
      '| Cost | ₹0 |',
      `| Ledger | ${ledger}/100,000 PASS (Wave 1) |`,
    ].join('\n'),
    'index.html':
      `<p class="board">Users 0 · Revenue ₹0 · Cost ₹0 · Ledger ${ledger}/100,000 PASS</p>`,
    'docs/LEDGER.md': [
      `**Board: ${ledger} / 100,000 PASS · Users 0 · Revenue ₹0 · Cost ₹0**`,
      passRows,
    ].join('\n'),
  };
}

function tempCsv(initialText) {
  const dir = mkdtempSync(join(tmpdir(), 'kheluma-board-weekly-'));
  const csvPath = join(dir, 'board-weekly-history.csv');
  if (initialText !== undefined) writeFileSync(csvPath, initialText, 'utf8');
  return csvPath;
}

function runCli(args) {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' });
}

test('isoWeekKey ISO week deta hai, saal ke kinare par bhi sahi', () => {
  assert.equal(isoWeekKey('2026-12-28'), '2026-W53'); // Somvaar
  assert.equal(isoWeekKey('2027-01-01'), '2026-W53'); // Shukravaar, pichla ISO saal
  assert.equal(isoWeekKey('2027-01-03'), '2026-W53'); // Ravivaar, wahi week
  assert.equal(isoWeekKey('2027-01-04'), '2027-W01'); // agla Somvaar
  assert.equal(isoWeekKey('2025-12-29'), '2026-W01'); // agla ISO saal
  assert.throws(() => isoWeekKey('2026-02-30'), /date/);
});

test('nayi week par row append hoti hai, cost ke saath', () => {
  const csvPath = tempCsv();
  const result = weeklySnapshotBoard({
    csvPath,
    date: '2026-12-28',
    files: fixtureFiles(),
  });
  assert.equal(result.action, 'added');
  assert.deepEqual(result.row, {
    week: '2026-W53',
    date: '2026-12-28',
    ledger: 3,
    users: 0,
    revenue_inr: 0,
    cost_inr: 0,
  });
  assert.equal(
    readFileSync(csvPath, 'utf8'),
    `${WEEKLY_CSV_HEADER}\n2026-W53,2026-12-28,3,0,0,0\n`,
  );
});

test('duplicate week guard: usi week dobara = nayi row nahi, wahi row update', () => {
  const csvPath = tempCsv(`${WEEKLY_CSV_HEADER}\n2026-W53,2026-12-28,3,0,0,0\n`);
  // Usi ISO week ka doosra din (2027-01-01 bhi 2026-W53 hai), ledger badha.
  const result = weeklySnapshotBoard({
    csvPath,
    date: '2027-01-01',
    files: fixtureFiles(5),
  });
  assert.equal(result.action, 'updated');
  assert.equal(result.totalRows, 1);
  assert.equal(
    readFileSync(csvPath, 'utf8'),
    `${WEEKLY_CSV_HEADER}\n2026-W53,2027-01-01,5,0,0,0\n`,
  );
});

test('usi week + wahi numbers dobara = unchanged, file nahi badalti', () => {
  const initial = `${WEEKLY_CSV_HEADER}\n2026-W53,2026-12-28,3,0,0,0\n`;
  const csvPath = tempCsv(initial);
  const result = weeklySnapshotBoard({
    csvPath,
    date: '2026-12-28',
    files: fixtureFiles(),
  });
  assert.equal(result.action, 'unchanged');
  assert.equal(readFileSync(csvPath, 'utf8'), initial);
});

test('agli week par dusri row append hoti hai, order sorted rehta hai', () => {
  const csvPath = tempCsv(`${WEEKLY_CSV_HEADER}\n2027-W01,2027-01-04,9,0,0,0\n`);
  weeklySnapshotBoard({ csvPath, date: '2026-12-28', files: fixtureFiles() });
  assert.deepEqual(
    parseWeeklyCsv(readFileSync(csvPath, 'utf8')).map((r) => r.week),
    ['2026-W53', '2027-W01'],
  );
});

test('--dry-run (function) kuch nahi likhta: na nayi file, na badlav', () => {
  const csvPath = tempCsv();
  const added = weeklySnapshotBoard({
    csvPath,
    date: '2026-12-28',
    files: fixtureFiles(),
    dryRun: true,
  });
  assert.equal(added.action, 'added');
  assert.equal(added.dryRun, true);
  assert.equal(existsSync(csvPath), false, 'dry-run ne file bana di');

  const initial = `${WEEKLY_CSV_HEADER}\n2026-W53,2026-12-28,3,0,0,0\n`;
  const csvPath2 = tempCsv(initial);
  const updated = weeklySnapshotBoard({
    csvPath: csvPath2,
    date: '2027-01-01',
    files: fixtureFiles(5),
    dryRun: true,
  });
  assert.equal(updated.action, 'updated');
  assert.equal(readFileSync(csvPath2, 'utf8'), initial);
});

test('board inconsistent ho to snapshot mana, CSV chhui nahi jati', () => {
  const initial = `${WEEKLY_CSV_HEADER}\n2026-W52,2026-12-21,2,0,0,0\n`;
  const csvPath = tempCsv(initial);
  const files = fixtureFiles();
  files['index.html'] = files['index.html'].replace('3/100,000', '2/100,000');
  assert.throws(
    () => weeklySnapshotBoard({ csvPath, date: '2026-12-28', files }),
    /board inconsistent/,
  );
  assert.equal(readFileSync(csvPath, 'utf8'), initial);
});

test('malformed maujooda CSV par rukta hai, history overwrite nahi hoti', () => {
  for (const bad of [
    'galat,header\n2026-W53,2026-12-28,3,0,0,0\n',
    `${WEEKLY_CSV_HEADER}\n2026-W53,2026-12-28,teen,0,0,0\n`,
    `${WEEKLY_CSV_HEADER}\n2026-W53,2026-12-28,3,0,0\n`, // cost column gayab
    `${WEEKLY_CSV_HEADER}\n2026-W53,2026-02-30,3,0,0,0\n`, // nakli date
    // week key date ki ISO week se match nahi karti
    `${WEEKLY_CSV_HEADER}\n2026-W52,2026-12-28,3,0,0,0\n`,
    // duplicate week rows
    `${WEEKLY_CSV_HEADER}\n2026-W53,2026-12-28,3,0,0,0\n2026-W53,2027-01-01,5,0,0,0\n`,
  ]) {
    const csvPath = tempCsv(bad);
    assert.throws(
      () => weeklySnapshotBoard({ csvPath, date: '2027-01-04', files: fixtureFiles() }),
      /CSV/,
      `malformed CSV accept ho gayi: ${JSON.stringify(bad)}`,
    );
    assert.equal(readFileSync(csvPath, 'utf8'), bad);
  }
});

test('weeklyRowFromSummary null/negative numbers reject karta hai (cost samet)', () => {
  const ok = { ledger: 3, users: 0, revenue: 0, cost: 0 };
  assert.throws(
    () => weeklyRowFromSummary({ ...ok, ledger: null }, '2026-12-28'),
    /ledger/,
  );
  assert.throws(
    () => weeklyRowFromSummary({ ...ok, cost: null }, '2026-12-28'),
    /cost/,
  );
  assert.throws(
    () => weeklyRowFromSummary({ ...ok, cost: -1 }, '2026-12-28'),
    /cost/,
  );
  assert.throws(() => weeklyRowFromSummary(ok, '28-12-2026'), /date/);
});

test('parseWeeklyCsv/formatWeeklyCsv round-trip + khaali file = koi row nahi', () => {
  assert.deepEqual(parseWeeklyCsv(''), []);
  const rows = [
    { week: '2027-W01', date: '2027-01-04', ledger: 10, users: 2, revenue_inr: 499, cost_inr: 99 },
    { week: '2026-W53', date: '2026-12-28', ledger: 3, users: 0, revenue_inr: 0, cost_inr: 0 },
  ];
  assert.deepEqual(parseWeeklyCsv(formatWeeklyCsv(rows)), [rows[1], rows[0]]);
  assert.ok(formatWeeklyCsv(rows).endsWith('\n'));
});

test('upsertWeekRow input rows mutate nahi karta', () => {
  const rows = [
    { week: '2026-W53', date: '2026-12-28', ledger: 3, users: 0, revenue_inr: 0, cost_inr: 0 },
  ];
  const { rows: next, action } = upsertWeekRow(rows, { ...rows[0], ledger: 9 });
  assert.equal(action, 'updated');
  assert.equal(rows[0].ledger, 3);
  assert.equal(next[0].ledger, 9);
});

test('CLI --dry-run exit 0 deta hai aur file nahi banata', () => {
  const csvPath = tempCsv();
  const run = runCli(['--dry-run', '--csv', csvPath]);
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /Board weekly snapshot dry-run added: \d{4}-W\d{2},/);
  assert.equal(existsSync(csvPath), false);
});

test('CLI temp CSV par aaj ka snapshot likhta hai, dobara unchanged, dono exit 0', () => {
  const csvPath = tempCsv();
  const today = todayIST();
  const run1 = runCli(['--date', today, '--csv', csvPath]);
  assert.equal(run1.status, 0, run1.stderr);
  assert.match(run1.stdout, /Board weekly snapshot added:/);
  const rows = parseWeeklyCsv(readFileSync(csvPath, 'utf8'));
  assert.equal(rows.length, 1);
  assert.equal(rows[0].date, today);
  assert.equal(rows[0].week, isoWeekKey(today));

  const run2 = runCli(['--csv', csvPath]);
  assert.equal(run2.status, 0, run2.stderr);
  assert.match(run2.stdout, /Board weekly snapshot unchanged:/);
  assert.equal(parseWeeklyCsv(readFileSync(csvPath, 'utf8')).length, 1);
});

test('CLI usage galtiyon par exit 2: unknown flag, galat date, backdate write', () => {
  const csvPath = tempCsv();
  for (const args of [
    ['--galat-flag'],
    ['--date', '2026-02-30', '--csv', csvPath],
    ['--date'], // value gayab
    // aaj se alag date par asal write = backdate/future history, mana hai
    ['--date', '2020-01-06', '--csv', csvPath],
    ['--date', '2999-01-04', '--csv', csvPath],
  ]) {
    const run = runCli(args);
    assert.equal(run.status, 2, `${args.join(' ')} -> ${run.status}: ${run.stdout} ${run.stderr}`);
    assert.match(run.stderr, /Board weekly snapshot FAIL/);
  }
  assert.equal(existsSync(csvPath), false, 'usage galti par file ban gayi');
  // Wahi alag date --dry-run mein chalegi (kuch likhta nahi).
  const dry = runCli(['--dry-run', '--date', '2020-01-06', '--csv', csvPath]);
  assert.equal(dry.status, 0, dry.stderr);
  assert.equal(existsSync(csvPath), false);
});

test('CLI malformed CSV par exit 1 deta hai, file nahi badalti', () => {
  const bad = `${WEEKLY_CSV_HEADER}\n2026-W53,2026-12-28,3,0,0,0\n2026-W53,2027-01-01,5,0,0,0\n`;
  const csvPath = tempCsv(bad);
  const run = runCli(['--csv', csvPath]);
  assert.equal(run.status, 1, `${run.stdout} ${run.stderr}`);
  assert.match(run.stderr, /duplicate week/);
  assert.equal(readFileSync(csvPath, 'utf8'), bad);
});

test('CLI --help exit 0 aur exit codes batata hai', () => {
  const run = runCli(['--help']);
  assert.equal(run.status, 0);
  assert.match(run.stdout, /Exit codes: 0/);
});

test('asli docs/board-weekly-history.csv honest hai: weeks unique/sorted, numbers board se aage nahi', () => {
  const text = readFileSync(join(ROOT, 'docs/board-weekly-history.csv'), 'utf8');
  const rows = parseWeeklyCsv(text);
  assert.ok(rows.length >= 1, 'kam se kam initial row honi chahiye');
  const weeks = rows.map((r) => r.week);
  assert.deepEqual(weeks, [...weeks].sort());
  assert.equal(new Set(weeks).size, weeks.length);
  // Koi historical number aaj ke verified board se bada nahi ho sakta
  // (ledger/users/revenue/cost sirf badhte hain) — phula hua daawa
  // yahin pakda jayega. Board number hardcode nahi, check-board se hai.
  const board = checkBoard(readBoardFiles(ROOT));
  assert.equal(board.ok, true, board.problems.join(' | '));
  for (const row of rows) {
    assert.ok(row.ledger <= board.summary.ledger, `${row.week} ledger`);
    assert.ok(row.users <= board.summary.users, `${row.week} users`);
    assert.ok(row.revenue_inr <= board.summary.revenue, `${row.week} revenue`);
    assert.ok(row.cost_inr <= board.summary.cost, `${row.week} cost`);
    assert.ok(row.date <= todayIST(), `${row.week} future date`);
  }
});
