// Wave 40 Task 264: count form aur jagah — Wave 38 (rule vaakya
// countForm) aur Wave 39 (tutorial/verify/transfer) ke baad baaki
// repo dobara jaancha: strings.js, saare src, HTML pages, pilot
// tools, export HUD/error, validate sandesh, scorecard/tracker/
// backup. count=1 par bahuvachan ya 2+ par ekvachan jahan asal
// mein banta tha, wahan fix; 2+ ke purane sahi roop barkarar; ank
// Latin; sankhya kabhi invent nahi (doc: docs/COUNT-FORM-WAVE40.md).
//
// Asal bug mile aur fix hue:
//   A. Exporter error "missing runtime module source(s)" /
//      "unresolved import(s)" / "load external resources" — count
//      jaante hue bhi (s)/bahuvachan placeholder (src/exporter.js).
//   B. Verify manifest "missing PNG icons: <1 item>"
//      (src/verify.js).
//   C. Pilot-backup confirm 1 section par bhi "इन हिस्सों में /
//      these parts / in hisson me" (src/pilot-backup.js +
//      pilot-backup.html plan.length se roop chunta hai).
//   D. Board-check tool "PASS rows 1 hain" aur "duplicate task
//      numbers 3" (tools/check-board.mjs; board number nahi badla).
//   E. Sample-pack CLI summary "1 files, 1 bytes" ban sakta tha
//      (tools/build-sample-pack.mjs samplePackSummaryLine).
//
// Real phone UNTESTED — Node unit + source sweep hai.
// Users 0, revenue ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createDemoGame } from '../src/app.js';
import {
  buildExportHtml, EXPORT_REQUIRED_MODULES,
} from '../src/exporter.js';
import { checkManifestIcons } from '../src/verify.js';
import { BACKUP_LABELS } from '../src/pilot-backup.js';
import { checkBoard } from '../tools/check-board.mjs';
import { samplePackSummaryLine } from '../tools/build-sample-pack.mjs';
import { STRINGS } from '../src/strings.js';
import { VALIDATOR_MESSAGES } from '../src/validator.js';
import { evaluateGate } from '../src/scorecard-tally.js';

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

// ------------------------------------------------ exporter (fix A)
test('exporter missing source: 1 par source, 2 par sources, (s) nahi', () => {
  const one = runtimeSources();
  delete one.jsModules.sim;
  const out1 = buildExportHtml(createDemoGame(), one);
  assert.equal(out1.ok, false);
  assert.match(out1.errors[0].message,
    /^missing 1 runtime module source: sim$/);

  const two = runtimeSources();
  delete two.jsModules.sim;
  delete two.jsModules.rules;
  const out2 = buildExportHtml(createDemoGame(), two);
  assert.match(out2.errors[0].message,
    /^missing 2 runtime module sources: /);
  assert.doesNotMatch(out1.errors[0].message, /\(s\)/);
  assert.doesNotMatch(out2.errors[0].message, /\(s\)/);
});

test('exporter unresolved import: 1 par import, 2 par imports', () => {
  const one = runtimeSources();
  one.jsModules.extra =
    "import { nope } from './does-not-exist.js';\nexport const x = nope;";
  const out1 = buildExportHtml(createDemoGame(), one);
  assert.match(out1.errors[0].message, /^unresolved 1 import: /);

  const two = runtimeSources();
  two.jsModules.extra =
    "import { a } from './nope-a.js';\n" +
    "import { b } from './nope-b.js';\nexport const x = a + b;";
  const out2 = buildExportHtml(createDemoGame(), two);
  assert.match(out2.errors[0].message, /^unresolved 2 imports: /);
});

test('exporter external resource: 1 par resource, 2 par resources', () => {
  const one = runtimeSources();
  one.css = 'a{background:url(https://evil.example/x.png)}';
  const out1 = buildExportHtml(createDemoGame(), one);
  assert.equal(out1.errors[0].code, 'EXPORT_EXTERNAL_REF');
  assert.match(out1.errors[0].message,
    /^export would load 1 external resource: /);
  assert.equal(out1.externalRequests, 1);

  const two = runtimeSources();
  two.css = '@import "https://evil.example/x.css";\n' +
    'a{background:url(https://evil.example/y.png)}';
  const out2 = buildExportHtml(createDemoGame(), two);
  assert.match(out2.errors[0].message,
    /^export would load 2 external resources: /);
  assert.equal(out2.externalRequests, 2);
});

// ------------------------------------------------ verify (fix B)
test('verify manifest: 1 missing par icon, 3 par icons', () => {
  const icon = (sizes, purpose) =>
    ({ type: 'image/png', sizes, purpose });
  const one = checkManifestIcons({
    icons: [icon('192x192', 'any'), icon('512x512', 'any')],
  });
  assert.match(one.detail, /^missing 1 PNG icon: 512 maskable$/);

  const three = checkManifestIcons({ icons: [] });
  assert.match(three.detail, /^missing 3 PNG icons: /);

  const ok = checkManifestIcons({
    icons: [
      icon('192x192', 'any'), icon('512x512', 'any'),
      icon('512x512', 'maskable'),
    ],
  });
  assert.match(ok.detail, /icons listed$/);
});

// ------------------------------------------------ backup (fix C)
test('pilot-backup confirm: 1 section ekvachan, 2+ purana bahuvachan', () => {
  assert.match(BACKUP_LABELS.hi.confirmOverwriteOne, /इस हिस्से में/);
  assert.match(BACKUP_LABELS.hi.confirmFreshOne, /^इस हिस्से में/);
  assert.match(BACKUP_LABELS.en.confirmOverwriteOne, /for this part /);
  assert.match(BACKUP_LABELS.en.confirmFreshOne, /for this part yet/);
  assert.match(BACKUP_LABELS.hinglish.confirmOverwriteOne, /is hisse me/);
  assert.match(BACKUP_LABELS.hinglish.confirmFreshOne, /^Is hisse me/);
  // 2+ ke purane roop waise ke waise.
  assert.match(BACKUP_LABELS.hi.confirmOverwrite, /इन हिस्सों में/);
  assert.match(BACKUP_LABELS.en.confirmFresh, /for these parts yet/);
  assert.match(BACKUP_LABELS.hinglish.confirmOverwrite, /in hisson me/);
  // Page asal plan ki lambai se roop chunta hai (sankhya invent nahi).
  const page = read('pilot-backup.html');
  assert.match(page, /plan\.length === 1/);
  assert.match(page, /labels\.confirmOverwriteOne/);
  assert.match(page, /labels\.confirmFreshOne/);
});

// ------------------------------------------------ board tool (fix D)
function boardFiles(passRows, extraRows = []) {
  const rows = Array.from({ length: passRows }, (_, i) =>
    `| ${i + 1} | Task ${i + 1} | PASS | saboot |`);
  const ledger = [
    '**Board: 3 / 100,000 PASS · Users 0 · Revenue ₹0 · Cost ₹0**',
    ...rows, ...extraRows,
  ].join('\n');
  const table = [
    '| Users | 0 |', '| Revenue | ₹0 |', '| Cost | ₹0 |',
    '| Ledger | 3/100,000 PASS |',
  ].join('\n');
  return {
    'README.md': table,
    'docs/BOARD.md': table,
    'index.html': 'Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 3/100,000 PASS',
    'docs/LEDGER.md': ledger,
  };
}

test('board-check: PASS row 1 hai / rows 2 hain, number(s) sahi roop', () => {
  const one = checkBoard(boardFiles(1));
  assert.ok(one.problems.some((p) =>
    p.includes('PASS row 1 hai lekin board ledger 3/100,000')),
  one.problems.join(' | '));

  const two = checkBoard(boardFiles(2));
  assert.ok(two.problems.some((p) =>
    p.includes('PASS rows 2 hain lekin board ledger 3/100,000')),
  two.problems.join(' | '));

  const dupOne = checkBoard(boardFiles(3, ['| 3 | Dobara | PASS | dup |']));
  assert.ok(dupOne.problems.some((p) =>
    p.includes('duplicate task number 3 —')), dupOne.problems.join(' | '));

  const dupTwo = checkBoard(boardFiles(3, [
    '| 2 | Dobara | PASS | dup |', '| 3 | Dobara | PASS | dup |',
  ]));
  assert.ok(dupTwo.problems.some((p) =>
    p.includes('duplicate task numbers 2, 3 —')),
  dupTwo.problems.join(' | '));
});

// ------------------------------------------------ sample pack (fix E)
test('sample-pack summary: 1 file/byte ekvachan, 25/2+ bahuvachan', () => {
  assert.equal(samplePackSummaryLine(1, 1),
    'kheluma sample pack: 1 file, 1 byte');
  assert.equal(samplePackSummaryLine(25, 4096),
    'kheluma sample pack: 25 files, 4096 bytes');
  assert.equal(samplePackSummaryLine(1, 4096),
    'kheluma sample pack: 1 file, 4096 bytes');
});

// ------------------------------------------------ baaki jagah pin
test('strings/validate/scorecard: sankhya+shabd roop sahi jagah', () => {
  // strings.js: 3 kadam teeno bhasha, ank Latin.
  assert.equal(STRINGS.hi.firstVisitAria, '3 कदम');
  assert.equal(STRINGS.en.firstVisitAria, '3 steps');
  assert.equal(STRINGS.hinglish.firstVisitAria, '3 kadam');
  // Validate cap seema hamesha 2+ hai, bahuvachan sahi jagah.
  assert.match(VALIDATOR_MESSAGES.BAD_SIZE.hi, /4 से 256/);
  assert.match(VALIDATOR_MESSAGES.BAD_SIZE.en, /between 4 and 256/);
  assert.match(VALIDATOR_MESSAGES.TOO_MANY_ENTITIES.en, /2000 things/);
  // Scorecard remaining asal count, cap nahi; page "(N और चाहिए)".
  const r = evaluateGate({ tried: 9, paid: 0 });
  assert.equal(r.criteria.find((c) => c.key === 'tried').remaining, 1);
  assert.equal(r.criteria.find((c) => c.key === 'paid').remaining, 1);
  assert.match(read('scorecard-tally.html'), /और चाहिए\)/);
  // Pilot static: 30 मिनट/10 creators/18 साल bahuvachan sahi jagah.
  assert.match(read('pilot-pack.html'), /30 मिनट में पहला गेम — 5 कदम/);
  assert.match(read('pilot-pack.html'), /10 creators confirm/);
  assert.match(read('poster.html'), /18 साल से कम/);
  // Sample-pack counts asal pack se: 9/10/11/2 sab bahuvachan jagah.
  assert.match(read('sample-pack.html'),
    /9 tiles, 10 sprites, 11 awaazein/);
});

// ------------------------------------------------ source sweep
test('sweep: (s) placeholder aur static "1 + bahuvachan" kahin nahi', () => {
  const files = [
    ...readdirSync(new URL('src/', root))
      .filter((f) => f.endsWith('.js')).map((f) => `src/${f}`),
    ...readdirSync(root).filter((f) => f.endsWith('.html')),
    ...readdirSync(new URL('tools/', root))
      .filter((f) => /\.(mjs|js)$/.test(f)).map((f) => `tools/${f}`),
  ];
  assert.ok(files.length > 60, 'sweep asal mein poore repo par chala');
  const badEn = /\b1 (coins|points|lives|seconds|minutes|rules|things|chars|characters|items|enemies|games|levels|steps|days|hours|bytes|entries|targets|players|stars|creators|users|frames|tiles|sprites|templates|projects|questions|people|icons|resources|files|sources|imports|rows|numbers|warnings|errors|keys|doors|blocks|cards|pages|words|letters|sessions|parts|sections)\b/;
  const badHi = /1 (सिक्के|चीज़ें|अक्षरों|नियमों|कदमों|गेमों|लोगों|हिस्सों|फ़ाइलें|आवाज़ें)/;
  for (const file of files) {
    const text = read(file);
    assert.doesNotMatch(text, badEn, `${file} mein "1 + bahuvachan" (en)`);
    assert.doesNotMatch(text, badHi, `${file} mein "1 + bahuvachan" (hi)`);
    // Shabd ke peeche (s) placeholder — (s) => arrow isse alag hai.
    assert.doesNotMatch(text.replace(/http\(s\)/g, ''),
      /\b[a-z]{3,}\(s\)(?=[:\s])/, `${file} mein (s) placeholder`);
    assert.doesNotMatch(text, DEVANAGARI_DIGIT,
      `${file} mein Devanagari ank — ank Latin rehte hain`);
  }
});

test('fix hue sandeshon mein placeholder/NaN leak nahi', () => {
  const sources = runtimeSources();
  delete sources.jsModules.sim;
  const samples = [
    buildExportHtml(createDemoGame(), sources).errors[0].message,
    checkManifestIcons({ icons: [] }).detail,
    samplePackSummaryLine(1, 1),
    BACKUP_LABELS.hi.confirmOverwriteOne,
    BACKUP_LABELS.en.confirmFreshOne,
  ];
  for (const s of samples) {
    assert.doesNotMatch(s, /\{count\}|\{n\}|%s|undefined|NaN|\[object|\(s\)/);
    assert.doesNotMatch(s, DEVANAGARI_DIGIT);
  }
});
