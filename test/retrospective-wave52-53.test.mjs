// Wave 52-53 retrospective (docs/RETROSPECTIVE-WAVE52-53.md).
// Run: node --test test/retrospective-wave52-53.test.mjs
//
// Docs only. These checks pin the per-wave summary, the honest
// 0/10 gate, deferred 104/106/107, the UNTESTED list (real phone,
// screen reader, speaker, QR scan, print, download/file-picker,
// clipboard), the real fixes (Wave 52: export degraded chup +
// toota sfx stub + comment-only css zehreela cache, share budget
// percent-encoded/g-space doosra game chhupa, sim snapshot ek ka
// release doosre ka daba band, print basefont 5 chhed-parivaar;
// Wave 53: export degraded notice zehreela cache badSources heal,
// share encoded %0B/%0C/%A0 + tehra-encoded, input holder blur
// atka + do ungliyan + primitive throw, print p-band caption/
// table nakli shield, docs sweep supersede note, shell total
// 867.5 KiB headroom 52.5 cap unchanged, export pin 106 KiB nahi
// badha largest 104.8), and pilot-serving next steps; they reject
// invented Captain650 sign-off (pending/awaited is the truth) and
// fake users/income/upload/outreach/sale claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/RETROSPECTIVE-WAVE52-53.md', import.meta.url);
const read = () => readFileSync(docUrl, 'utf8');

test('retrospective exists with descriptor, honest board, verified numbers', () => {
  assert.ok(existsSync(docUrl), 'docs/RETROSPECTIVE-WAVE52-53.md missing');
  const doc = read();
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
  assert.ok(doc.includes('Cost ₹0'));
  assert.ok(doc.includes('327/100,000'));
  assert.ok(doc.includes('317 → 327'));
  assert.ok(doc.includes('Tasks 321–330'));
  // Ledger rows: 330 rows, 327 PASS, 3 DEFERRED.
  assert.ok(doc.includes('330'));
  // Merge records: shuruaat 2838, Wave 52 ant 2887, Wave 53 ant 2934.
  assert.ok(doc.includes('2838'));
  assert.ok(doc.includes('2887'));
  assert.ok(doc.includes('2934'));
  // Maker, never play-and-earn; pricing unchanged, nothing for sale.
  assert.ok(/play-and-earn/.test(doc));
  assert.ok(/kuch bhi sale par nahi/.test(doc));
  assert.ok(doc.includes('₹199–499'));
  assert.ok(doc.includes('₹999'));
  assert.ok(/subscription nahi/.test(doc));
});

test('per-wave summary covers Waves 52-53 with 5 PASS each', () => {
  const doc = read();
  for (const row of [
    /\| 52 \|.*\| 321–325 \| 5 \|/,
    /\| 53 \|.*\| 326–330 \| 5 \|/,
  ]) {
    assert.ok(row.test(doc), `missing wave row matching ${row}`);
  }
  for (const name of [
    'export-degraded-wave52.test.mjs',
    'EXPORT-DEGRADED-WAVE52.md',
    'share-budget-wave52.test.mjs',
    'SHARE-BUDGET-WAVE52.md',
    'sim-snapshot-wave52.test.mjs',
    'SIM-SNAPSHOT-WAVE52.md',
    'print-basefont-wave52.test.mjs',
    'PRINT-BASEFONT-WAVE52.md',
    'RETROSPECTIVE-WAVE50-51.md',
    'export-degraded-notice-wave53.test.mjs',
    'EXPORT-DEGRADED-NOTICE-WAVE53.md',
    'share-encoded-wave53.test.mjs',
    'SHARE-ENCODED-WAVE53.md',
    'input-holder-wave53.test.mjs',
    'INPUT-HOLDER-WAVE53.md',
    'print-p-band-wave53.test.mjs',
    'PRINT-P-BAND-WAVE53.md',
    'DOCS-STALE-SWEEP-WAVE53.md',
  ]) {
    assert.ok(doc.includes(name), `missing deliverable ${name}`);
  }
  assert.ok(doc.includes('317 → 322'));
  assert.ok(doc.includes('322 → 327'));
});

test('Wave 52 export degraded chup, share budget doosra game chhupa', () => {
  const doc = read();
  assert.ok(/## Bug kahani/.test(doc));
  assert.ok(/degraded export chup\s+tha, fix hua/.test(doc));
  assert.ok(/comment-only css\s+cache mein zehreela/.test(doc));
  assert.ok(/degraded notice teeno bhasha mein sach bolta/.test(doc));
  assert.ok(/Percent-encoded `g1` aur g-space roop/.test(doc));
  assert.ok(/kata\/badla link 9th candidate par bhi kabhi\s+nahi khulta/.test(doc));
  assert.ok(/Real phone aur real\s+screen reader UNTESTED hai/.test(doc));
});

test('Wave 52 sim snapshot release, print basefont chhed-parivaar', () => {
  const doc = read();
  // Sim snapshot: ek ka release doosre ka daba band, hash wahi.
  assert.ok(/ek ka release doosre\s+ka daba band kar deta tha/.test(doc));
  assert.ok(/saajha holder registry hai/.test(doc));
  assert.ok(/hash\s+`32c708e1` barkarar hai/.test(doc));
  // Print basefont: 5 chhed-parivaar, leak koi nahi.
  assert.ok(/paanch\s+chhed-parivaar synthetic saabit hue aur band hue/.test(doc));
  assert.ok(/asal page leak\s+koi nahi mila/.test(doc));
  assert.ok(/fix invent\s+nahi kiya gaya/.test(doc));
  assert.ok(/asal\s+print UNTESTED hai/.test(doc));
});

test('Wave 53 export zehreela cache heal, share encoded roop', () => {
  const doc = read();
  assert.ok(/zehreela\s+cache self-heal rokta tha/.test(doc));
  assert.ok(/badSources se culprit ka cache khaali/.test(doc));
  assert.ok(/notice ki\s+bhasha, heal, stale aur aria-live/.test(doc));
  // Share encoded: %0B/%0C/%A0, tehra-encoded, CRC pin.
  assert.ok(/%0B\/%0C\/%A0 wale roop ginati se bahar/.test(doc));
  assert.ok(/tehra-encoded link par wajah nahi milti thi/.test(doc));
  assert.ok(/kata\/badla link kabhi nahi khulta — CRC pin\s+barkarar hai/.test(doc));
});

test('Wave 53 input holder atka daba, print p-band, size sach', () => {
  const doc = read();
  // Input holder: blur atka, do ungliyan, primitive throw, hash.
  assert.ok(/daba atka rehta tha/.test(doc));
  assert.ok(/Ek button par do\s+ungliyan/.test(doc));
  assert.ok(/`setInputHeld` primitive state par\s+throw karta tha/.test(doc));
  assert.ok(/normal hash\s+`32c708e1` barkarar hai/.test(doc));
  // Print p-band: caption/table nakli shield.
  assert.ok(/caption\/table kinare\s+nakli shield asal maan lete the/.test(doc));
  assert.ok(/table-ke-andar-table, select-in-table aur plaintext/.test(doc));
  // Docs sweep supersede note; shell cap unchanged, pin nahi badha.
  assert.ok(/Wave 51\/52 ke nau docs supersede/.test(doc));
  assert.ok(/867\.5 KiB/.test(doc));
  assert.ok(/52\.5 KiB/.test(doc));
  assert.ok(/cap 920 KiB\s+dono waves mein unchanged raha/.test(doc));
  assert.ok(/[Ee]xport pin is baar bhi nahi badha/.test(doc));
  assert.ok(/pin 106 KiB dono waves\s+mein wahi raha/.test(doc));
  assert.ok(/104\.8 KiB/.test(doc));
  assert.ok(/1,203 B/.test(doc));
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
  assert.ok(doc.includes('327/100,000 PASS (Waves 1–53, 3 DEFERRED not counted)'));
});
