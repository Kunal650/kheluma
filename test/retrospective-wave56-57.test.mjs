// Wave 56-57 retrospective (docs/RETROSPECTIVE-WAVE56-57.md).
// Run: node --test test/retrospective-wave56-57.test.mjs
//
// Docs only. These checks pin the per-wave summary, the honest
// 0/10 gate, deferred 104/106/107, the UNTESTED list (real phone,
// screen reader, speaker, QR scan, print, download/file-picker,
// clipboard), the real fixes (Wave 56: export CSS functional
// pseudo/comment/@layer 6 bug, sfx crash never-throw/32-note cap,
// share ank mile-jula numbering/keycap, input focus card chori/
// yank/QR Tab trap; Wave 57: export CSS khaali named layer
// precedence flip/uppercase at-rule, sfx voice suspended 220 live
// voice baadh, share numbering segment/chipki numbering, focus
// trap do-dialog stack/koi focusable nahi, docs sweep, shell
// total 869.0 KiB headroom 51.0 ghata cap nahi badhaya, export
// pin 106 KiB nahi badha largest 95,660), and pilot-serving next
// steps; they reject invented Captain650 sign-off
// (pending/awaited is the truth) and fake users/income/upload/
// outreach/sale claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/RETROSPECTIVE-WAVE56-57.md', import.meta.url);
const read = () => readFileSync(docUrl, 'utf8');

test('retrospective exists with descriptor, honest board, verified numbers', () => {
  assert.ok(existsSync(docUrl), 'docs/RETROSPECTIVE-WAVE56-57.md missing');
  const doc = read();
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
  assert.ok(doc.includes('Cost ₹0'));
  assert.ok(doc.includes('347/100,000'));
  assert.ok(doc.includes('337 → 347'));
  assert.ok(doc.includes('Tasks 341–350'));
  // Ledger rows: 350 rows, 347 PASS, 3 DEFERRED.
  assert.ok(doc.includes('350'));
  // Merge records: shuruaat 3026, Wave 56 ant 3086, Wave 57 ant 3129.
  assert.ok(doc.includes('3026'));
  assert.ok(doc.includes('3086'));
  assert.ok(doc.includes('3129'));
  // Maker, never play-and-earn; pricing unchanged, nothing for sale.
  assert.ok(/play-and-earn/.test(doc));
  assert.ok(/kuch bhi sale par nahi/.test(doc));
  assert.ok(doc.includes('₹199–499'));
  assert.ok(doc.includes('₹999'));
  assert.ok(/subscription nahi/.test(doc));
});

test('per-wave summary covers Waves 56-57 with 5 PASS each', () => {
  const doc = read();
  for (const row of [
    /\| 56 \|.*\| 341–345 \| 5 \|/,
    /\| 57 \|.*\| 346–350 \| 5 \|/,
  ]) {
    assert.ok(row.test(doc), `missing wave row matching ${row}`);
  }
  for (const name of [
    'export-css-wave56.test.mjs',
    'EXPORT-CSS-WAVE56.md',
    'sfx-crash-wave56.test.mjs',
    'SFX-CRASH-WAVE56.md',
    'share-ank-wave56.test.mjs',
    'SHARE-ANK-WAVE56.md',
    'input-focus-wave56.test.mjs',
    'INPUT-FOCUS-WAVE56.md',
    'RETROSPECTIVE-WAVE54-55.md',
    'export-css-layer-wave57.test.mjs',
    'EXPORT-CSS-LAYER-WAVE57.md',
    'sfx-voice-wave57.test.mjs',
    'SFX-VOICE-WAVE57.md',
    'share-numbering-wave57.test.mjs',
    'SHARE-NUMBERING-WAVE57.md',
    'focus-trap-wave57.test.mjs',
    'FOCUS-TRAP-WAVE57.md',
    'DOCS-STALE-SWEEP-WAVE57.md',
  ]) {
    assert.ok(doc.includes(name), `missing deliverable ${name}`);
  }
  assert.ok(doc.includes('337 → 342'));
  assert.ok(doc.includes('342 → 347'));
});

test('Wave 56 export CSS editor rule, sfx crash throw/leak', () => {
  const doc = read();
  assert.ok(/## Bug kahani/.test(doc));
  assert.ok(/editor rule export mein\s+bacha tha, comment compound tod raha tha/.test(doc));
  assert.ok(/byte-identical 2,523 B/.test(doc));
  assert.ok(/mute\/stop throw karte\s+the, beech-note throw drone leak karta tha/.test(doc));
  assert.ok(/never-throw API/.test(doc));
  assert.ok(/32-note voice cap/.test(doc));
  assert.ok(/asal speaker par awaaz bhi\s+UNTESTED hai/.test(doc));
});

test('Wave 56 share ank mile-jula, input focus chori/yank', () => {
  const doc = read();
  assert.ok(/mile-jula numbering sahi\s+link todta tha/.test(doc));
  assert.ok(/Devanagari keycap aur combining viram/.test(doc));
  assert.ok(/kata\/badla link kabhi nahi khulta — CRC pin\s+barkarar hai/.test(doc));
  // Input focus: card chori/yank, saajha token, ARIA dabba, QR Tab.
  assert.ok(/card focus churaata aur\s+kheechta tha/.test(doc));
  assert.ok(/Space\/Enter ek saajha token tha/.test(doc));
  assert.ok(/QR dialog mein Tab bahar chala\s+jaata tha/.test(doc));
  assert.ok(/normal hash barkarar hai/.test(doc));
  assert.ok(/Real phone\s+aur real screen reader UNTESTED hai/.test(doc));
});

test('Wave 57 khaali named layer flip, sfx voice baadh', () => {
  const doc = read();
  assert.ok(/khaali named layer\s+girne se precedence flip ho jaata tha/.test(doc));
  assert.ok(/uppercase\s+at-rule \(`@LAYER`\/`@MEDIA`\) prune\/dedup se bahar the/.test(doc));
  assert.ok(/`@layer a\{\}` bankar apni jagah rehta hai/.test(doc));
  // SFX voice: suspended dhun, 220 live voice, 60 seema.
  assert.ok(/suspended dhun par music\s+voice baadh thi/.test(doc));
  assert.ok(/220 live voice/.test(doc));
  assert.ok(/60 voice ki\s+baadh-seema hai; dhun band nahi hoti/.test(doc));
});

test('Wave 57 share numbering, focus trap, size sach', () => {
  const doc = read();
  assert.ok(/dot-ke-baad\s+numbering segment sahi link todta tha/.test(doc));
  assert.ok(/bina-space chipki numbering bare marker gina nahi\s+jaata tha/.test(doc));
  assert.ok(/kata\/badla link kabhi nahi khulta —\s+CRC pin barkarar hai/.test(doc));
  // Focus trap: do dialog, koi focusable nahi, gaya opener.
  assert.ok(/ek Escape do dialog band\s+kar deta tha/.test(doc));
  assert.ok(/koi focusable na\s+ho to overlay khud focus leta hai/.test(doc));
  assert.ok(/gaya opener focus\s+nahi kheechta/.test(doc));
  // Docs sweep; shell headroom ghata, cap/pin nahi badha.
  assert.ok(/869\.0 KiB/.test(doc));
  assert.ok(/51\.0 KiB/.test(doc));
  assert.ok(/headroom ghata/.test(doc));
  assert.ok(/cap nahi badhaya/.test(doc));
  assert.ok(/[Ee]xport pin is baar bhi nahi badha/.test(doc));
  assert.ok(/pin 106 KiB dono waves\s+mein wahi raha/.test(doc));
  assert.ok(/95,660 B/.test(doc));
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
  assert.ok(/video kahin upload nahi/.test(doc));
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
  assert.ok(doc.includes('347/100,000 PASS (Waves 1–57, 3 DEFERRED not counted)'));
});
