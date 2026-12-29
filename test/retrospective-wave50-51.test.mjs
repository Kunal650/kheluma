// Wave 50-51 retrospective (docs/RETROSPECTIVE-WAVE50-51.md).
// Run: node --test test/retrospective-wave50-51.test.mjs
//
// Docs only. These checks pin the per-wave summary, the honest
// 0/10 gate, deferred 104/106/107, the UNTESTED list (real phone,
// screen reader, speaker, QR scan, print, download/file-picker,
// clipboard), the real fixes (Wave 50: export runtime 404 tooti
// HTML safal download + backup-note galat game, share paste 164
// roop do-link CRC, sim 'false' dabaa/jeet, print annotation-xml
// breakout; Wave 51: export 200 HTML tooti file + optional sfx/css
// degraded self-heal, share do-link encoded/bare chhupa + king=g1.,
// sim throwing getter hang + frozen throw, print integration
// basefont/isindex nakli shield, docs sweep supersede note, shell
// total 868.4 KiB headroom 51.6 cap unchanged, export pin 106 KiB
// nahi badha), and pilot-serving next steps; they reject invented
// Captain650 sign-off (pending/awaited is the truth) and fake
// users/income/upload/outreach/sale claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/RETROSPECTIVE-WAVE50-51.md', import.meta.url);
const read = () => readFileSync(docUrl, 'utf8');

test('retrospective exists with descriptor, honest board, verified numbers', () => {
  assert.ok(existsSync(docUrl), 'docs/RETROSPECTIVE-WAVE50-51.md missing');
  const doc = read();
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
  assert.ok(doc.includes('Cost ₹0'));
  assert.ok(doc.includes('317/100,000'));
  assert.ok(doc.includes('307 → 317'));
  assert.ok(doc.includes('Tasks 311–320'));
  // Ledger rows: 320 rows, 317 PASS, 3 DEFERRED.
  assert.ok(doc.includes('320'));
  // Merge records: shuruaat 2735, Wave 50 ant 2791, Wave 51 ant 2838.
  assert.ok(doc.includes('2735'));
  assert.ok(doc.includes('2791'));
  assert.ok(doc.includes('2838'));
  // Maker, never play-and-earn; pricing unchanged, nothing for sale.
  assert.ok(/play-and-earn/.test(doc));
  assert.ok(/kuch bhi sale par nahi/.test(doc));
  assert.ok(doc.includes('₹199–499'));
  assert.ok(doc.includes('₹999'));
  assert.ok(/subscription nahi/.test(doc));
});

test('per-wave summary covers Waves 50-51 with 5 PASS each', () => {
  const doc = read();
  for (const row of [
    /\| 50 \|.*\| 311–315 \| 5 \|/,
    /\| 51 \|.*\| 316–320 \| 5 \|/,
  ]) {
    assert.ok(row.test(doc), `missing wave row matching ${row}`);
  }
  for (const name of [
    'export-stale-wave50.test.mjs',
    'EXPORT-STALE-WAVE50.md',
    'share-paste-wave50.test.mjs',
    'SHARE-PASTE-WAVE50.md',
    'sim-boolean-wave50.test.mjs',
    'SIM-BOOLEAN-WAVE50.md',
    'print-cross-nested-wave50.test.mjs',
    'PRINT-CROSS-NESTED-WAVE50.md',
    'RETROSPECTIVE-WAVE48-49.md',
    'export-runtime-fail-wave51.test.mjs',
    'EXPORT-RUNTIME-FAIL-WAVE51.md',
    'share-do-link-wave51.test.mjs',
    'SHARE-DO-LINK-WAVE51.md',
    'sim-input-boolean-wave51.test.mjs',
    'SIM-INPUT-BOOLEAN-WAVE51.md',
    'print-annotation-wave51.test.mjs',
    'PRINT-ANNOTATION-WAVE51.md',
    'DOCS-STALE-SWEEP-WAVE51.md',
  ]) {
    assert.ok(doc.includes(name), `missing deliverable ${name}`);
  }
  assert.ok(doc.includes('307 → 312'));
  assert.ok(doc.includes('312 → 317'));
});

test('Wave 50 export tooti HTML safal, share paste do-link CRC', () => {
  const doc = read();
  assert.ok(/## Bug kahani/.test(doc));
  assert.ok(/tooti HTML "safal"\s+download hoti thi, fix hua/.test(doc));
  assert.ok(/404 ka "Not Found" text module/.test(doc));
  assert.ok(/backup-note async import ke baad naya game/.test(doc));
  assert.ok(/stale par\s+download milta hai warning nahi/.test(doc));
  assert.ok(/164 roop jaanche gaye, 151 khule/.test(doc));
  assert.ok(/do-link faisla\s+ab CRC karta hai/.test(doc));
  assert.ok(/kata\/badla link\s+kabhi nahi khulta/.test(doc));
  assert.ok(/Real phone aur real\s+screen reader UNTESTED hai/.test(doc));
});

test('Wave 50 sim false dabaa jeet, print annotation-xml breakout', () => {
  const doc = read();
  // Sim boolean: 'false' dabaa/jeet, count coerce, hash wahi.
  assert.ok(/`right='false'` par khiladi/.test(doc));
  assert.ok(/`won='false'`\s+jeet ka text deta tha/.test(doc));
  assert.ok(/180-tick hash `32c708e1`\s+pehle\/baad wahi hai/.test(doc));
  // Print cross-nested: annotation-xml breakout, leak koi nahi.
  assert.ok(/teen chhed\s+synthetic saabit hue aur band hue/.test(doc));
  assert.ok(/Annotation-xml\s+breakout pop wahi rukta hai/.test(doc));
  assert.ok(/asal page leak\s+koi nahi mila/.test(doc));
  assert.ok(/fix invent\s+nahi kiya gaya/.test(doc));
  assert.ok(/asal\s+print UNTESTED hai/.test(doc));
});

test('Wave 51 export 200 HTML tooti file, share doosra link chhupa', () => {
  const doc = read();
  assert.ok(/200 HTML error\s+page bhi tooti file "safal" deta tha/.test(doc));
  assert.ok(/optional\s+sfx\/css fail par poora export fail hota tha/.test(doc));
  assert.ok(/degraded \+ self-heal refetch/.test(doc));
  assert.ok(/per-module cache \+ ek\s+in-flight load \+ 30s timeout/.test(doc));
  // Share do-link: encoded/bare chhupa, king=g1., budget 8.
  assert.ok(/Encoded\/QP doosra link aur\s+Roman-chipka bare doosra link/.test(doc));
  assert.ok(/`king=g1\.` mein nishan match/.test(doc));
  assert.ok(/budget sab roop milakar 8 hai/.test(doc));
  assert.ok(/kata\/badla link\s+kabhi nahi khulta/.test(doc));
});

test('Wave 51 sim throwing getter hang, print nakli shield, size sach', () => {
  const doc = read();
  // Sim input: throwing getter hang, snapshot, hash pin barkarar.
  assert.ok(/throwing getter\s+khel hang karta tha/.test(doc));
  assert.ok(/input ek baar snapshot hota hai/.test(doc));
  assert.ok(/normal\s+hash pin barkarar hai/.test(doc));
  // Print annotation: integration point nakli shield.
  assert.ok(/integration point\s+ke andar nakli shield asal maan liya jaata tha/.test(doc));
  assert.ok(/Basefont\/bgsound\/isindex\/frameset guard stack rok dete/.test(doc));
  // Docs sweep supersede note; shell cap unchanged, pin nahi badha.
  assert.ok(/Wave 49\/50 ke chhah docs supersede/.test(doc));
  assert.ok(/868\.4 KiB/.test(doc));
  assert.ok(/51\.6 KiB/.test(doc));
  assert.ok(/cap 920 KiB dono waves mein\s+unchanged raha/.test(doc));
  assert.ok(/[Ee]xport pin is baar bhi nahi badha/.test(doc));
  assert.ok(/pin 106 KiB dono waves\s+mein wahi raha/.test(doc));
  assert.ok(/103\.0 KiB/.test(doc));
});

test('deferred 104/106/107 stay deferred, 0 new deferred', () => {
  const doc = read();
  assert.ok(/Naye DEFERRED: 0/.test(doc));
  assert.ok(doc.includes('104 (multi-level)'));
  assert.ok(doc.includes('106 (power-up/double jump)'));
  assert.ok(doc.includes('107 (coin magnet/heart)'));
  assert.ok(/Ab bhi \*\*DEFERRED\*\*/.test(doc));
  assert.ok(/pilot proof se pehle nahi/.test(doc));
  assert.ok(/gate compliance hai, bhool nahi/.test(doc));
});

test('nothing uploaded, sent, or sold in this period', () => {
  const doc = read();
  assert.ok(/[Uu]pload pack ab bhi DRAFT hai/.test(doc));
  assert.ok(/koi naya outreach nahi bheja gaya/.test(doc));
  assert.ok(/koi payment path nahi khula/.test(doc));
  assert.ok(/cron nahi lagega/.test(doc));
  // No fake users or income claims anywhere.
  assert.ok(!/users [1-9]/i.test(doc));
  assert.ok(!/revenue ₹[1-9]/i.test(doc));
});

test('gate status is honestly 0/10 on every criterion', () => {
  const doc = read();
  assert.ok(/## Gate status/.test(doc));
  assert.ok(/NOT STARTED/.test(doc));
  assert.equal((doc.match(/\*\*0 \/ 10\*\*/g) || []).length, 5);
  assert.ok(/pilot replies abhi awaited/i.test(doc));
  assert.ok(/Reddit route band/.test(doc));
});

test('UNTESTED list: phone, screen reader, speaker, scan, print, download', () => {
  const doc = read();
  assert.ok(/## Honest limits/.test(doc));
  assert.ok(/\*\*Real phone abhi bhi UNTESTED hai\.\*\*/.test(doc));
  assert.ok(/\*\*Asal screen reader UNTESTED hai\.\*\*/.test(doc));
  assert.ok(/\*\*Asal speaker UNTESTED hai\.\*\*/.test(doc));
  assert.ok(/\*\*Asal QR scan UNTESTED hai\.\*\*/.test(doc));
  assert.ok(/\*\*Asal print UNTESTED hai\.\*\*/.test(doc));
  assert.ok(/\*\*Asal download\/file-picker UNTESTED hai\.\*\*/.test(doc));
  for (const pattern of [
    /airplane-mode PWA reload/,
    /IndexedDB/,
    /320px/,
    /pinch\/pan asal\s+ungliyon se/,
    /sticky play layout/,
    /native share/,
    /do-tab\s+warning/,
    /asal clipboard bhi UNTESTED/i,
    /asal heap/,
  ]) {
    assert.ok(pattern.test(doc), `missing UNTESTED item matching ${pattern}`);
  }
});

test('Captain650 compliance from evidence; sign-off pending, not invented', () => {
  const doc = read();
  assert.ok(/## Captain650 gate compliance/.test(doc));
  assert.ok(/Pilot-serving-only scope gate/.test(doc));
  assert.ok(/Pricing unchanged/.test(doc));
  assert.ok(/alag sign-off record nahi hai/.test(doc));
  assert.ok(/sign-off pending\/awaited\s+hai/.test(doc));
  assert.ok(/koi sign-off invent nahi kiya gaya/.test(doc));
  // 100,000 is a ledger of tasks, not agents at once.
  assert.ok(/ek\s+saath chalte 100,000 agents nahi/.test(doc));
});

test('next steps serve the pilot only', () => {
  const doc = read();
  assert.ok(/## Agla kadam — pilot proof/.test(doc));
  assert.ok(/\*\*Pilot replies ka intezaar\*\*/.test(doc));
  assert.ok(/real-phone check pehle session ke andar/.test(doc));
  assert.ok(/asal print/.test(doc));
  assert.ok(/Kunal pass gate ke baad/.test(doc));
  assert.ok(/gate ke baad ya\s+alag two-key faisle se/.test(doc));
  assert.ok(doc.includes('317/100,000 PASS (Waves 1–51, 3 DEFERRED not counted)'));
});
