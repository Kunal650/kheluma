// Task 225: Wave 30-31 retrospective
// (docs/RETROSPECTIVE-WAVE30-31.md).
// Run: node --test test/retrospective-wave30-31.test.mjs
//
// Docs only. These checks pin the per-wave summary, the honest
// 0/10 gate, deferred 104/106/107, the UNTESTED list (real phone,
// screen reader, speaker, QR scan, print, download/file-picker),
// the real fixes (Wave 30: export shrink -37.7%, 3 canvas tile
// bugs, backup naam content-jaanch, Hindi guard 679 entries;
// Wave 31: shell headroom 61.2 KiB, 4 pinch/pan bugs, export
// play sim 6/6, phone checklist, docs sweep), and pilot-serving
// next steps; they reject invented Captain650 sign-off
// (pending/awaited is the truth), invented mid-wave merge
// numbers, and fake users/income/upload/outreach/sale claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const docUrl = new URL('../docs/RETROSPECTIVE-WAVE30-31.md', import.meta.url);
const read = () => readFileSync(docUrl, 'utf8');

test('retrospective exists with descriptor, honest board, verified numbers', () => {
  assert.ok(existsSync(docUrl), 'docs/RETROSPECTIVE-WAVE30-31.md missing');
  const doc = read();
  assert.ok(doc.includes('Kheluma: make 2D games in your browser'));
  assert.ok(doc.includes('Users 0'));
  assert.ok(doc.includes('Revenue ₹0'));
  assert.ok(doc.includes('Cost ₹0'));
  assert.ok(doc.includes('217/100,000'));
  assert.ok(doc.includes('207 → 217'));
  assert.ok(doc.includes('Tasks 211–220'));
  // Ledger rows: 220 rows, 217 PASS, 3 DEFERRED.
  assert.ok(doc.includes('220'));
  // Merge records: shuruaat 1600, ant 1680 + commit; beech ka
  // Wave 30 merge number uplabdh nahi — invent nahi kiya gaya.
  assert.ok(doc.includes('1600'));
  assert.ok(doc.includes('1680'));
  assert.ok(doc.includes('51b6f40'));
  assert.ok(/koi beech ka number\s+invent nahi kiya gaya/.test(doc));
  // Maker, never play-and-earn; pricing unchanged, nothing for sale.
  assert.ok(/play-and-earn/.test(doc));
  assert.ok(/kuch bhi sale par nahi/.test(doc));
  assert.ok(doc.includes('₹199–499'));
  assert.ok(doc.includes('₹999'));
  assert.ok(/subscription nahi/.test(doc));
});

test('per-wave summary covers Waves 30-31 with 5 PASS each', () => {
  const doc = read();
  for (const row of [
    /\| 30 \|.*\| 211–215 \| 5 \|/,
    /\| 31 \|.*\| 216–220 \| 5 \|/,
  ]) {
    assert.ok(row.test(doc), `missing wave row matching ${row}`);
  }
  for (const name of [
    'export-shrink.test.mjs',
    'EXPORT-RUNTIME-SHRINK-WAVE30.md',
    'canvas-tile-more.test.mjs',
    'CANVAS-TILE-TEST-WAVE30.md',
    'hindi-copy-guard.test.mjs',
    'HINDI-COPY-GUARD-WAVE30.md',
    'RETROSPECTIVE-WAVE28-29.md',
    'pinch-pan-more.test.mjs',
    'export-play-sim.test.mjs',
    'EXPORT-PLAY-SIM.md',
    'PILOT-DAY-PHONE-CHECKLIST-HINDI.md',
  ]) {
    assert.ok(doc.includes(name), `missing deliverable ${name}`);
  }
  assert.ok(doc.includes('207 → 212'));
  assert.ok(doc.includes('212 → 217'));
});

test('Wave 30 export shrink -37.7% closes the headroom flag, gate not raised', () => {
  const doc = read();
  assert.ok(/## Bug kahani/.test(doc));
  assert.ok(doc.includes('146,626 → 91,363'));
  assert.ok(doc.includes('−37.7%'));
  assert.ok(/headroom ~15 → ~69 KiB/.test(doc));
  assert.ok(/behaviour trace hi\/en\/hinglish\s+byte-identical/.test(doc));
  assert.ok(/Gate\s+badha kar aaram nahi liya gaya/.test(doc));
  assert.ok(/≤100 KiB ka pin/.test(doc));
});

test('Wave 30 canvas tile 3 bugs, backup naam content-jaanch, Hindi guard 679', () => {
  const doc = read();
  assert.ok(/3 asal bug mile aur fix\s+hue/.test(doc));
  assert.ok(/3px border mapping/.test(doc));
  assert.ok(/clampZoomToGame/.test(doc));
  assert.ok(/pinch center drift/.test(doc));
  // Backup naam ASCII barkarar; restore naam nahi, content dekhta hai.
  assert.ok(doc.includes('kheluma-pilot-backup-YYYY-MM-DD.json'));
  assert.ok(/restore naam nahi dekhta — content jaanch/.test(doc));
  assert.ok(/sahi-naam-galat-content reject/.test(doc));
  // Hindi guard auto-discovery + mutation proof.
  assert.ok(/679 entries/.test(doc));
  assert.ok(/39 modules/.test(doc));
  assert.ok(/3 mutation\s+proof/.test(doc));
});

test('Wave 31 shell headroom 61.2 KiB, cap not raised, code identical', () => {
  const doc = read();
  assert.ok(/899\.8 → 858\.8 KiB/.test(doc));
  assert.ok(/headroom 20\.2 → \*\*61\.2 KiB\*\*/.test(doc));
  assert.ok(/cap nahi badhaya gaya/.test(doc));
  assert.ok(/code lines identical verify/.test(doc));
  assert.ok(/headroom pin 20 → 50\s+KiB/.test(doc));
});

test('Wave 31 pinch/pan 4 bugs, export play sim 6/6, phone checklist taiyaar', () => {
  const doc = read();
  assert.ok(/4 asal bug mile aur fix\s+hue/.test(doc));
  assert.ok(/dead ungli/.test(doc));
  assert.ok(/startDist 0\/tiny par zoom kud/.test(doc));
  assert.ok(/NaN\/Infinity pointer/.test(doc));
  assert.ok(/snap-back/.test(doc));
  assert.ok(/\*\*6\/6 templates\*\*/.test(doc));
  assert.ok(/external requests 0/.test(doc));
  assert.ok(/bot ka\s+saboot hai, insaan ka nahi/.test(doc));
  assert.ok(/10 jaanchen PASS\/FAIL\/UNTESTED/.test(doc));
  assert.ok(/checklist taiyaar hai, jaanch hui nahi/.test(doc));
  // Docs sweep: stale pilot-pack ledger + guard html sweep.
  assert.ok(/ledger daava 117 → 212/.test(doc));
  assert.ok(/guard mein html\s+sweep \+ size pins/.test(doc));
});

test('deferred 104/106/107 stay deferred, 0 new deferred', () => {
  const doc = read();
  assert.ok(/Naye DEFERRED: 0/.test(doc));
  assert.ok(doc.includes('104 (multi-level)'));
  assert.ok(doc.includes('106 (power-up/double jump)'));
  assert.ok(doc.includes('107 (coin magnet/heart)'));
  assert.ok(/Ab bhi \*\*DEFERRED\*\*/.test(doc));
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
  assert.ok(doc.includes('217/100,000 PASS (Waves 1–31, 3 DEFERRED not counted)'));
});
