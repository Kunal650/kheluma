// Wave 7 Task 89: reserve outreach pack (docs/RESERVE-OUTREACH-PACK.md).
// Run: node --test test/wave7-reserve-pack.test.js
//
// Docs only — nothing sent. These tests pin the not-sent header, the
// reserve target list (from PILOT-OUTREACH.md, nothing invented), the
// identity standard (Muse-sent = transparent AI assistant, never
// first-person-as-Kunal; Kunal-sent marked separately), and the honest
// framing in every draft.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pack = readFileSync(
  new URL('../docs/RESERVE-OUTREACH-PACK.md', import.meta.url),
  'utf8',
);

test('pack has the not-sent header and honest board', () => {
  assert.ok(
    pack.includes(
      'YE DRAFTS HAIN — BHEJE NAHI GAYE, bhejna Kunal approval ke bina nahi.',
    ),
  );
  assert.ok(pack.includes('Kheluma: make 2D games in your browser'));
  assert.ok(pack.includes('Users 0'));
  assert.ok(pack.includes('Revenue ₹0'));
  assert.ok(pack.includes('Ledger 237/100,000'));
});

test('every reserve target from PILOT-OUTREACH.md is present', () => {
  for (const name of [
    'SkillNest',
    'Science with Shobha',
    'Code Club India',
    'codeclub.org',
    'website se sampark',
    'BYOG',
    '8–14 Jan 2027',
    'Global Game Jam 2027',
    '29–31 Jan 2027',
    'itch.io',
  ]) {
    assert.ok(pack.includes(name), `missing reserve target ${name}`);
  }
});

test('identity standard: Muse-sent transparent, Kunal-sent marked', () => {
  assert.ok(pack.includes('[Muse-sent]'));
  assert.ok(pack.includes('[Kunal-sent]'));
  assert.ok(/AI assistant/i.test(pack));
  assert.ok(/Captain650/.test(pack));
  assert.ok(/first-person-as-Kunal nahi/i.test(pack));
  // Two-key trigger before anything is sent.
  assert.ok(/two-key/i.test(pack));
  assert.ok(/Wave A\/B/.test(pack));
});

test('every draft rules out play-and-earn and keeps honest framing', () => {
  const mentions = pack.split('play-and-earn nahi').length - 1;
  // One per target draft (6) plus follow-up/checklist mentions.
  assert.ok(mentions >= 6, `only ${mentions} play-and-earn nahi mentions`);
  assert.ok(!/(tumhe|aapko|tumko) paise milenge/i.test(pack));
  assert.ok(!/prize milega/i.test(pack));
  assert.ok(/maker tool/i.test(pack));
  assert.ok(pack.includes('0 users'));
  assert.ok(pack.includes('₹0'));
});

test('safeguarding and opt-out wording present', () => {
  assert.ok(/30-minute/.test(pack));
  assert.ok(/supervised/i.test(pack));
  assert.ok(/guardian\/tutor/.test(pack));
  assert.ok(/opt-out/i.test(pack));
  assert.ok(/ek follow-up max/i.test(pack));
  assert.ok(/No second follow-up/i.test(pack));
});

test('each target has a personalise blank to fill before sending', () => {
  const blanks = pack.split('[PERSONALISE:').length - 1;
  assert.ok(blanks >= 6, `only ${blanks} personalise blanks`);
});
