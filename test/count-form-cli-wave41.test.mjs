// Wave 41 Task 269: count form CLI — Wave 38 (rule vaakya), Wave 39
// (tutorial/verify/import) aur Wave 40 (baaki repo + kuch tools) ke
// baad tools/ ke saare CLI scripts ke OUTPUT ki jaanch: 1 par
// ekvachan, 2+ par bahuvachan, 0 par sahi roop, ank Latin, sankhya
// kabhi invent nahi, 2+ ke purane sahi roop barkarar
// (doc: docs/COUNT-FORM-CLI-WAVE41.md).
//
// Asal copy bug mile aur fix hue:
//   A. Board-check PASS line "LEDGER PASS rows 1" ban sakti thi
//      (tools/check-board.mjs boardCheckPassLine).
//   B. Board-check FAIL header ek hi problem par bhi "mismatches:"
//      (boardCheckFailHeader).
//   C. Poster-QR CLI asal poster par hi "blocks 1" bol raha tha
//      (tools/verify-poster-qr.mjs qrInfoLine), aur 1-byte payload
//      par "Decoded (1 bytes)" banta tha (decodedLine).
//
// Baaki CLI (board-snapshot, board-weekly-snapshot,
// build-sample-pack, make-icons, make-screenshots,
// make-demo-thumbnail, jam-demo, perf) jaanch mein sahi nikle aur
// yahan pin hain.
//
// Real phone UNTESTED — Node unit + asal CLI spawn + source sweep.
// Users 0, revenue ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  checkBoard, boardCheckPassLine, boardCheckFailHeader,
} from '../tools/check-board.mjs';
import {
  verifyPosterQr, qrInfoLine, decodedLine,
} from '../tools/verify-poster-qr.mjs';
import {
  samplePackSummaryLine, buildSamplePack,
} from '../tools/build-sample-pack.mjs';
import { encodePng } from '../tools/make-icons.mjs';
import { JAM_DEMO } from '../tools/jam-demo.mjs';
import { formatBytes, bundleTableMarkdown, measureBundle } from '../tools/perf.js';

const root = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');
const DEVANAGARI_DIGIT = /[०-९]/;

function runCli(script, args = []) {
  return spawnSync(process.execPath, [join('tools', script), ...args], {
    cwd: new URL('.', root).pathname,
    encoding: 'utf8',
  });
}

// ------------------------------------------------ board-check (fix A/B)
function boardFiles(ledger, passRows, extraRows = []) {
  const rows = Array.from({ length: passRows }, (_, i) =>
    `| ${i + 1} | Task ${i + 1} | PASS | saboot |`);
  const table = [
    '| Users | 0 |', '| Revenue | ₹0 |', '| Cost | ₹0 |',
    `| Ledger | ${ledger}/100,000 PASS |`,
  ].join('\n');
  return {
    'README.md': table,
    'docs/BOARD.md': table,
    'index.html':
      `Users 0 · Revenue ₹0 · Cost ₹0 · Ledger ${ledger}/100,000 PASS`,
    'docs/LEDGER.md': [
      `**Board: ${ledger} / 100,000 PASS · Users 0 · Revenue ₹0 · Cost ₹0**`,
      ...rows, ...extraRows,
    ].join('\n'),
  };
}

test('board-check PASS line: row 1 ekvachan, rows 0/2+ purana roop', () => {
  const one = checkBoard(boardFiles(1, 1));
  assert.equal(one.ok, true, one.problems.join(' | '));
  assert.match(boardCheckPassLine(one.summary),
    /LEDGER PASS row 1 \(DEFERRED 0\)/);
  assert.doesNotMatch(boardCheckPassLine(one.summary), /rows 1/);

  const zero = checkBoard(boardFiles(0, 0));
  assert.equal(zero.ok, true, zero.problems.join(' | '));
  assert.match(boardCheckPassLine(zero.summary),
    /Ledger 0\/100,000 · Users 0 · Revenue ₹0 · Cost ₹0 · LEDGER PASS rows 0/);

  const many = checkBoard(boardFiles(267, 267));
  assert.equal(many.ok, true, many.problems.join(' | '));
  // 2+ ka purana roop byte-barkarar, sankhya wahi jo summary mein hai.
  assert.equal(boardCheckPassLine(many.summary),
    'Board check PASS: Ledger 267/100,000 · Users 0 · Revenue ₹0 · ' +
    'Cost ₹0 · LEDGER PASS rows 267 (DEFERRED 0) — README.md, ' +
    'docs/BOARD.md, index.html, docs/LEDGER.md sab consistent');
});

test('board-check FAIL header: 1 problem mismatch, 2+ mismatches', () => {
  assert.equal(boardCheckFailHeader(1), 'Board check FAIL — mismatch:');
  assert.equal(boardCheckFailHeader(2), 'Board check FAIL — mismatches:');
  assert.equal(boardCheckFailHeader(7), 'Board check FAIL — mismatches:');

  // Asal ek-problem wala board: duplicate DEFERRED number, PASS
  // count phir bhi sahi — sirf ek problem banti hai.
  const oneProblem = checkBoard(boardFiles(3, 3, [
    '| 3 | Dobara | DEFERRED | dup |',
  ]));
  assert.equal(oneProblem.ok, false);
  assert.equal(oneProblem.problems.length, 1, oneProblem.problems.join(' | '));
  assert.match(oneProblem.problems[0], /duplicate task number 3 —/);
});

test('board-check asal CLI: PASS line ka roop count se milta hai', () => {
  const run = runCli('check-board.mjs');
  assert.equal(run.status, 0, run.stderr);
  const m = run.stdout.match(/LEDGER PASS (row|rows) (\d+) \(DEFERRED (\d+)\)/);
  assert.ok(m, run.stdout);
  // Sankhya invent nahi: roop asal count ke hisaab se hai.
  assert.equal(m[1], Number(m[2]) === 1 ? 'row' : 'rows');
  assert.doesNotMatch(run.stdout, DEVANAGARI_DIGIT);
});

// ------------------------------------------------ poster QR (fix C)
test('poster-QR CLI: block 1 ekvachan, blocks 2+ purana roop', () => {
  const r = verifyPosterQr(read('poster.html'));
  assert.equal(r.ok, true, r.errors.join(' | '));
  // Asal poster ka QR 1 block ka hai — pehle CLI "blocks 1" bolta tha.
  assert.equal(r.blockCount, 1);
  assert.match(qrInfoLine(r), /, block 1$/);
  assert.doesNotMatch(qrInfoLine(r), /blocks 1/);
  // Modules hamesha 21x21+ hain, bahuvachan sahi jagah.
  assert.match(qrInfoLine(r), /\d+x\d+ modules,/);
  assert.match(qrInfoLine(r), /format copies BCH-ok \d+\/2,/);

  const two = qrInfoLine({
    version: 10, size: 57, ecLevel: 'M', mask: 0,
    formatCopiesOk: 2, blockCount: 2,
  });
  assert.equal(two,
    '  QR: version 10, 57x57 modules, EC level M, mask 0, ' +
    'format copies BCH-ok 2/2, blocks 2');
});

test('poster-QR decoded line: 1 byte ekvachan, 0/2+ bytes', () => {
  assert.equal(decodedLine(1, 'a'), '  Decoded (1 byte): a');
  assert.equal(decodedLine(0, ''), '  Decoded (0 bytes): ');
  assert.equal(decodedLine(2, 'ab'), '  Decoded (2 bytes): ab');
  const r = verifyPosterQr(read('poster.html'));
  assert.equal(decodedLine(r.byteLength, r.decoded),
    `  Decoded (${r.byteLength} bytes): ${r.decoded}`);
});

test('poster-QR asal CLI: block 1 aur bytes ka sahi roop', () => {
  const run = runCli('verify-poster-qr.mjs');
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /, block 1\n/);
  assert.doesNotMatch(run.stdout, /blocks 1|\(1 bytes\)/);
  assert.match(run.stdout, /Decoded \(\d+ bytes\): https:\/\//);
});

// ------------------------------------------------ snapshot CLI pin
test('board-snapshot asal CLI: kul 1 row, phir kul 2 rows', () => {
  const csv = join(mkdtempSync(join(tmpdir(), 'w41-')), 'board.csv');
  const first = runCli('board-snapshot.mjs',
    ['--csv', csv, '--date', '2026-12-28']);
  assert.equal(first.status, 0, first.stdout + first.stderr);
  assert.match(first.stdout, /mein kul 1 row\)/);
  assert.doesNotMatch(first.stdout, /kul 1 rows/);

  const second = runCli('board-snapshot.mjs',
    ['--csv', csv, '--date', '2026-12-29']);
  assert.equal(second.status, 0, second.stdout + second.stderr);
  assert.match(second.stdout, /mein kul 2 rows\)/);
});

test('board-weekly-snapshot asal CLI dry-run: kul 1 row', () => {
  const csv = join(mkdtempSync(join(tmpdir(), 'w41-')), 'weekly.csv');
  const run = runCli('board-weekly-snapshot.mjs',
    ['--csv', csv, '--dry-run']);
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /mein kul 1 row\)/);
  assert.doesNotMatch(run.stdout, /kul 1 rows/);
  // Usage text ka count roop bhi sahi hai.
  const help = runCli('board-weekly-snapshot.mjs', ['--help']);
  assert.match(help.stdout, /Ek week = ek row/);
});

// ------------------------------------------------ sample-pack pin
test('sample-pack CLI: 0/1/2+ file-byte roop, khaali pack error', () => {
  assert.equal(samplePackSummaryLine(0, 0),
    'kheluma sample pack: 0 files, 0 bytes');
  assert.equal(samplePackSummaryLine(1, 1),
    'kheluma sample pack: 1 file, 1 byte');
  assert.equal(samplePackSummaryLine(25, 17668),
    'kheluma sample pack: 25 files, 17668 bytes');

  const empty = mkdtempSync(join(tmpdir(), 'w41-empty-'));
  assert.throws(
    () => buildSamplePack({ sourceDir: empty, outFile: join(empty, 'x.zip') }),
    /no files found in /);
});

// ------------------------------------------------ icons/perf/jam pin
test('make-icons encodePng: expected bytes kabhi 1 nahi banta', () => {
  // width*height*4 hai: 0 par "0 bytes", sabse chhota asal 4 bytes.
  assert.throws(() => encodePng(0, 5, Buffer.alloc(1)),
    /expected 0 bytes, got 1$/);
  assert.throws(() => encodePng(1, 1, Buffer.alloc(0)),
    /expected 4 bytes, got 0$/);
  // PNG signature hi 8 bytes hai, isliye icon/screenshot/thumbnail
  // CLI ka "N bytes" hamesha 2+ par padta hai.
  assert.ok(encodePng(1, 1, Buffer.alloc(4)).length > 8);
});

test('perf formatBytes/bundle table: unit aparivartit, 0/1/2 sahi', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(1), '1 B');
  assert.equal(formatBytes(2), '2 B');
  assert.equal(formatBytes(1024), '1.0 KiB');
  const md = bundleTableMarkdown(measureBundle([
    { name: 'a.js', bytes: 1 }, { name: 'b.js', bytes: 0 },
  ]));
  assert.match(md, /\| a\.js \| editor \| 1 B \|/);
  assert.match(md, /\| b\.js \| editor \| 0 B \|/);
  assert.doesNotMatch(md, DEVANAGARI_DIGIT);
});

test('jam-demo notes: cap sankhya 2+ par bahuvachan sahi jagah', () => {
  const notes = JAM_DEMO.adaptationSlots.map((s) => s.note).join('\n');
  assert.match(notes, /max 80 akshar/);
  assert.match(notes, /max 120 akshar/);
  assert.match(notes, /max 24 akshar/);
  assert.doesNotMatch(notes, DEVANAGARI_DIGIT);
});

// ------------------------------------------------ source sweep
test('sweep tools/: static "1 + bahuvachan", (s), Devanagari ank nahi', () => {
  const files = readdirSync(new URL('tools/', root))
    .filter((f) => /\.(mjs|js)$/.test(f)).map((f) => `tools/${f}`);
  assert.equal(files.length, 10, 'saare tools CLI sweep mein aaye');
  const badEn = /\b1 (coins|points|lives|seconds|minutes|rules|things|chars|characters|items|enemies|games|levels|steps|days|weeks|hours|bytes|entries|targets|players|stars|creators|users|frames|tiles|sprites|templates|projects|questions|people|icons|resources|files|sources|imports|rows|numbers|warnings|errors|keys|doors|blocks|modules|copies|mismatches|codewords|cards|pages|words|letters|sessions|parts|sections)\b/;
  for (const file of files) {
    const text = read(file);
    assert.doesNotMatch(text, badEn, `${file} mein "1 + bahuvachan"`);
    assert.doesNotMatch(text.replace(/http\(s\)/g, ''),
      /\b[a-z]{3,}\(s\)(?=[:\s])/, `${file} mein (s) placeholder`);
    assert.doesNotMatch(text, DEVANAGARI_DIGIT,
      `${file} mein Devanagari ank — ank Latin rehte hain`);
  }
});

test('fix hue CLI sandeshon mein placeholder/NaN leak nahi', () => {
  const r = verifyPosterQr(read('poster.html'));
  const samples = [
    boardCheckPassLine(checkBoard(boardFiles(1, 1)).summary),
    boardCheckFailHeader(1),
    qrInfoLine(r),
    decodedLine(1, 'a'),
    samplePackSummaryLine(1, 1),
  ];
  for (const s of samples) {
    assert.doesNotMatch(s, /\{count\}|\{n\}|%s|undefined|NaN|\[object|\(s\)/);
    assert.doesNotMatch(s, DEVANAGARI_DIGIT);
  }
});
