// Wave 7 Task 90: pilot reply playbook (docs/PILOT-REPLY-PLAYBOOK.md).
// Run: node --test test/wave7-reply-playbook.test.js
//
// Drafts only — nothing is sent from this file. These light checks pin
// the reply-type headings, the identity standard (Muse-sent replies
// identify as an AI assistant, never first-person-as-Kunal), and the
// honest board, and reject fake claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const playbook = readFileSync(
  new URL('../docs/PILOT-REPLY-PLAYBOOK.md', import.meta.url),
  'utf8',
);

test('playbook exists with descriptor, honest board, drafts-only header', () => {
  assert.ok(playbook.includes('Kheluma: make 2D games in your browser'));
  assert.ok(playbook.includes('Users 0'));
  assert.ok(playbook.includes('Revenue ₹0'));
  assert.ok(playbook.includes('327/100,000'));
  // Drafts only: sending waits for an actual reply.
  assert.ok(/sirf drafts hain/i.test(playbook));
  assert.ok(/kuch bhejna nahi/i.test(playbook));
  assert.ok(/replies awaited/i.test(playbook));
});

test('all seven reply kinds have headings', () => {
  const headings = [
    /^## 1\. Haan, session karte hain/m,
    /^## 2\. Na \/ mana/m,
    /^## 3\. Sawaal/m,
    /^## 4\. Baad mein \/ abhi busy/m,
    /^## 5\. Opt-out/m,
    /^## 6\. Mod permission/m,
    /^## 7\. Spam\/scam/m,
  ];
  for (const pattern of headings) {
    assert.ok(pattern.test(playbook), `missing heading matching ${pattern}`);
  }
});

test('question drafts cover price, kids safety, phone, and time', () => {
  assert.ok(/^### 3a\. Keemat/m.test(playbook));
  assert.ok(/^### 3b\. Bachchon ke liye safe/m.test(playbook));
  assert.ok(/^### 3c\. Phone chahiye/m.test(playbook));
  assert.ok(/^### 3d\. Samay kitna/m.test(playbook));
  // Pilot is free; kids never pay; no payment ask in the pilot.
  assert.ok(/pilot bilkul free hai/i.test(playbook));
  assert.ok(/kids kabhi payer nahi/i.test(playbook));
  assert.ok(/guardian/i.test(playbook));
});

test('identity standard: AI-assistant line, never first-person-as-Kunal', () => {
  assert.ok(playbook.includes('Main Muse hoon'));
  assert.ok(/AI assistant \(boss\/co-boss team: Muse \+ Captain650\)/.test(playbook));
  assert.ok(/kabhi first-person-as-Kunal nahi/i.test(playbook));
  // Kunal's own drafts are marked separately from Muse-sent drafts.
  assert.ok(playbook.includes('[Muse-sent]'));
  assert.ok(playbook.includes('[Kunal-sent]'));
  // Every reply is reported to Captain650; one owner per community.
  assert.ok(/har reply Captain650 ko report/i.test(playbook));
  assert.ok(/one owner per community/i.test(playbook));
});

test('no-follow-up rules: mana, opt-out, mod-na, one light follow-up', () => {
  assert.ok(/koi follow-up nahi/i.test(playbook));
  assert.ok(/turant band/i.test(playbook));
  assert.ok(/7 din baad sirf ek baar/i.test(playbook));
  assert.ok(/na matlab na/i.test(playbook));
});

test('spam/scam: recognise and ignore, never reply or click', () => {
  assert.ok(/jawab mat do, link mat kholo/i.test(playbook));
  assert.ok(/OTP/.test(playbook));
});

test('session scheduling checklist is complete', () => {
  assert.ok(/^## Session scheduling checklist/m.test(playbook));
  assert.ok(/samay pakka/i.test(playbook));
  assert.ok(/guardian\/tutor maujoodgi/i.test(playbook));
  assert.ok(/real-phone check pehle session mein/i.test(playbook));
  assert.ok(/scorecard poora bharo/i.test(playbook));
  assert.ok(playbook.includes('docs/PILOT-RUNBOOK.md'));
  assert.ok(playbook.includes('docs/PILOT-SCORECARD.md'));
  assert.ok(/10 creators confirmed ho jaayein to recruiting band/i.test(playbook));
});

test('no fake claims: play-and-earn ruled out, counts stay zero', () => {
  assert.ok(playbook.includes('play-and-earn bilkul nahi'));
  assert.ok(!/guarantee/i.test(playbook));
  assert.ok(!/(tumhe|aapko|tumko) paise milenge/i.test(playbook));
  assert.ok(!/prize milega/i.test(playbook));
  for (const match of playbook.matchAll(/users?\s*[:\-]?\s*([0-9][0-9,]*)/gi)) {
    assert.equal(match[1].replaceAll(',', ''), '0', `fake user count: ${match[0]}`);
  }
  for (const match of playbook.matchAll(/revenue\s*[:\-]?\s*₹\s*([0-9][0-9,]*)/gi)) {
    assert.equal(match[1].replaceAll(',', ''), '0', `fake revenue: ${match[0]}`);
  }
});
