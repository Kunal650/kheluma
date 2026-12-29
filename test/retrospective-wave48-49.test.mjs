// Wave 48-49 retrospective (docs/RETROSPECTIVE-WAVE48-49.md).
// Run: node --test test/retrospective-wave48-49.test.mjs
//
// Docs only. These checks pin the per-wave summary, the honest
// 0/10 gate, deferred 104/106/107, the UNTESTED list (real phone,
// screen reader, speaker, QR scan, print, download/file-picker,
// clipboard), the real fixes (Wave 48: export warnings app phenk
// deta tha, share paste chipka sahi link, sim vy=-1e308 hang
// god-mode, print mglyph/foreign end tag; Wave 49: export notice
// async der wala export kuchalta tha, share paste emoji tukde
// CRC, sim kharab boolean jhoothi jeet, print cross-nested
// parent namespace, docs sweep supersede note, shell total
// 868.2 KiB headroom 51.8 cap unchanged, export pin 106 KiB
// nahi badha), and pilot-serving next steps; they reject
// invented Captain650 sign-off (pending/awaited is the truth)
// and fake users/income/upload/outreach/sale claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/RETROSPECTIVE-WAVE48-49.md', import.meta.url);
const read = () => readFileSync(docUrl, 'utf8');

test('retrospective exists with descriptor, honest board, verified numbers', () => {
  assert.ok(existsSync(docUrl), 'docs/RETROSPECTIVE-WAVE48-49.md missing');
  const doc = read();
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
  assert.ok(doc.includes('Cost ₹0'));
  assert.ok(doc.includes('307/100,000'));
  assert.ok(doc.includes('297 → 307'));
  assert.ok(doc.includes('Tasks 301–310'));
  // Ledger rows: 310 rows, 307 PASS, 3 DEFERRED.
  assert.ok(doc.includes('310'));
  // Merge records: shuruaat 2642, Wave 48 ant 2690, Wave 49 ant 2735.
  assert.ok(doc.includes('2642'));
  assert.ok(doc.includes('2690'));
  assert.ok(doc.includes('2735'));
  // Commits: Wave 48 4f25056, Wave 49 2f07cda.
  assert.ok(doc.includes('4f25056'));
  assert.ok(doc.includes('2f07cda'));
  // Maker, never play-and-earn; pricing unchanged, nothing for sale.
  assert.ok(/play-and-earn/.test(doc));
  assert.ok(/kuch bhi sale par nahi/.test(doc));
  assert.ok(doc.includes('₹199–499'));
  assert.ok(doc.includes('₹999'));
  assert.ok(/subscription nahi/.test(doc));
});

test('per-wave summary covers Waves 48-49 with 5 PASS each', () => {
  const doc = read();
  for (const row of [
    /\| 48 \|.*\| 301–305 \| 5 \|/,
    /\| 49 \|.*\| 306–310 \| 5 \|/,
  ]) {
    assert.ok(row.test(doc), `missing wave row matching ${row}`);
  }
  for (const name of [
    'export-signboard-warning-wave48.test.mjs',
    'EXPORT-SIGNBOARD-WARNING-WAVE48.md',
    'share-paste-saaf-wave48.test.mjs',
    'SHARE-PASTE-SAAF-WAVE48.md',
    'sim-coord-seema-wave48.test.mjs',
    'SIM-COORD-SEEMA-WAVE48.md',
    'print-namespace-wave48.test.mjs',
    'PRINT-NAMESPACE-WAVE48.md',
    'RETROSPECTIVE-WAVE46-47.md',
    'export-notice-more.test.mjs',
    'EXPORT-NOTICE-WAVE49.md',
    'share-paste-more.test.mjs',
    'SHARE-PASTE-WAVE49.md',
    'sim-seema-more.test.mjs',
    'SIM-SEEMA-WAVE49.md',
    'print-namespace-more.test.mjs',
    'PRINT-NAMESPACE-WAVE49.md',
    'DOCS-STALE-SWEEP-WAVE49.md',
  ]) {
    assert.ok(doc.includes(name), `missing deliverable ${name}`);
  }
  assert.ok(doc.includes('297 → 302'));
  assert.ok(doc.includes('302 → 307'));
});

test('Wave 48 export warnings phenk, share paste chipka link CRC', () => {
  const doc = read();
  assert.ok(/## Bug kahani/.test(doc));
  assert.ok(/export\s+warnings app phenk deta tha, fix hua/.test(doc));
  assert.ok(/JSON export par koi status hi nahi tha/.test(doc));
  assert.ok(/kitna kata ye sankhya invent nahi hoti/.test(doc));
  assert.ok(/export file\s+ke andar warning text nahi jaata/.test(doc));
  assert.ok(/chipka sahi link\s+khulta nahi tha/.test(doc));
  assert.ok(/CRC\+schema jaanch se hi khulta hai/.test(doc));
  assert.ok(/kata\/badla\/caps-ulta link kabhi nahi khulta/.test(doc));
  assert.ok(/Real phone aur real\s+screen reader UNTESTED hai/.test(doc));
});

test('Wave 48 sim coord hang god-mode, print mglyph foreign end tag', () => {
  const doc = read();
  // Sim coord: vy=-1e308 hang, invuln NaN god-mode, hash wahi.
  assert.ok(/`vy=-1e308` par tile-loop/.test(doc));
  assert.ok(/`invuln=NaN` par hamesha god-mode/.test(doc));
  assert.ok(/180-tick hash `32c708e1`\s+pehle\/baad wahi hai/.test(doc));
  // Print namespace: mglyph MathML, foreign end tag, leak koi nahi.
  assert.ok(/mglyph aur foreign\s+end tag ke chhed synthetic saabit hue/.test(doc));
  assert.ok(/Mglyph\/malignmark MathML tatva hain, HTML nahi/.test(doc));
  assert.ok(/asal\s+page leak koi nahi mila/.test(doc));
  assert.ok(/fix\s+invent nahi kiya gaya/.test(doc));
  assert.ok(/asal print UNTESTED/.test(doc));
});

test('Wave 49 export notice async kuchalta tha, share paste tukde', () => {
  const doc = read();
  assert.ok(/der wala HTML\s+export naye state ko kuchalta tha/.test(doc));
  assert.ok(/purane game ki kata warning naye game ki\s+screen par wapas/.test(doc));
  assert.ok(/JSON export mein\s+try\/catch hi nahi tha/.test(doc));
  assert.ok(/notice aakhiri\s+click ka sach hai, aakhiri completion ka nahi/.test(doc));
  // Share paste: 95 roop, 27 khulte, bacha ek andaza nahi.
  assert.ok(/95 roop jaanche gaye/.test(doc));
  assert.ok(/27 ab khulte hain/.test(doc));
  assert.ok(/andaza nahi lagaya jaata/.test(doc));
  assert.ok(/kata\/badla link\s+kabhi nahi khulta/.test(doc));
});

test('Wave 49 sim boolean jhoothi jeet, print cross-nested, size sach', () => {
  const doc = read();
  // Sim seema: won=1 jhoothi jeet, sirf asal true, hash pin barkarar.
  assert.ok(/kharab boolean jhoothi\s+jeet aur amar deta tha/.test(doc));
  assert.ok(/`won=1` jhoothi jeet/.test(doc));
  assert.ok(/sirf asal `true` sach hai/.test(doc));
  assert.ok(/normal hash pin barkarar hai/.test(doc));
  // Print cross-nested: parent ka namespace.
  assert.ok(/foreign\s+tatva ke andar svg\/math parent ka namespace leta hai/.test(doc));
  assert.ok(/nakli shield PASS ho jaata tha/.test(doc));
  // Docs sweep supersede note; shell cap unchanged, pin nahi badha.
  assert.ok(/Wave 47\/48 ke 6 docs supersede/.test(doc));
  assert.ok(/868\.2 KiB/.test(doc));
  assert.ok(/51\.8 KiB/.test(doc));
  assert.ok(/cap 920 KiB dono waves mein unchanged raha/.test(doc));
  assert.ok(/[Ee]xport pin is baar nahi badha/.test(doc));
  assert.ok(/pin 106 KiB dono waves mein wahi raha/.test(doc));
  assert.ok(/102\.1 KiB/.test(doc));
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
  assert.ok(doc.includes('307/100,000 PASS (Waves 1–49, 3 DEFERRED not counted)'));
});
