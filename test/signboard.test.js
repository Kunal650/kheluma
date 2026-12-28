// Task 14 tests: signboard text, dialogue-lite, safe HTML.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  signboardText,
  createTextCard,
  createDialogue,
  currentCard,
  advanceDialogue,
  isDialogueActive,
  signboardCardHTML,
  escapeHTML,
  MAX_SIGNBOARD_CHARS,
} from '../src/signboard.js';

const board = (props, id = 'signboard-1') => ({ id, type: 'signboard', x: 3, y: 12, props });

test('signboardText picks Hindi by default and English on request', () => {
  const entity = board({ textHi: 'कूदकर सिक्के लो!', textEn: 'Jump and grab the coins!' });
  assert.equal(signboardText(entity), 'कूदकर सिक्के लो!');
  assert.equal(signboardText(entity, 'hi'), 'कूदकर सिक्के लो!');
  assert.equal(signboardText(entity, 'en'), 'Jump and grab the coins!');
});

test('signboardText falls back hi -> en -> text -> empty', () => {
  assert.equal(signboardText(board({ textEn: 'Only English' }), 'hi'), 'Only English');
  assert.equal(signboardText(board({ textHi: 'सिर्फ़ हिंदी' }), 'en'), 'सिर्फ़ हिंदी');
  assert.equal(signboardText(board({ text: 'आगे बढ़ो' }), 'hi'), 'आगे बढ़ो');
  assert.equal(signboardText(board({ text: 'आगे बढ़ो' }), 'en'), 'आगे बढ़ो');
  assert.equal(signboardText(board({}), 'hi'), '');
  assert.equal(signboardText(board({ textHi: '   ', textEn: 'Fallback' }), 'hi'), 'Fallback');
  assert.equal(signboardText(null), '');
  assert.equal(signboardText({ id: 'x', type: 'signboard' }), '');
  assert.equal(signboardText(board({ textHi: 42, textEn: 'Safe' }), 'hi'), 'Safe');
});

test('signboardText caps length and strips control characters', () => {
  const long = board({ textHi: 'अ'.repeat(500) });
  assert.equal(signboardText(long).length, MAX_SIGNBOARD_CHARS);
  const dirty = board({ textHi: 'आगे\u0000 बढ़ो\u0007!\u001B[31m' });
  assert.equal(signboardText(dirty), 'आगे बढ़ो![31m');
  const multiline = board({ textHi: 'पहली लाइन\r\nदूसरी लाइन' });
  assert.equal(signboardText(multiline), 'पहली लाइन\nदूसरी लाइन');
});

test('createTextCard returns id/text/lang, null when empty', () => {
  const card = createTextCard(board({ textHi: 'चलो!', textEn: 'Go!' }), 'en');
  assert.deepEqual(card, { id: 'signboard-1', text: 'Go!', lang: 'en' });
  // Fallback reports the language the text is actually in.
  assert.deepEqual(createTextCard(board({ textEn: 'Only English' }), 'hi'), {
    id: 'signboard-1',
    text: 'Only English',
    lang: 'en',
  });
  assert.equal(createTextCard(board({})), null);
  assert.equal(createTextCard(null), null);
});

test('dialogue advances card by card and dismiss reports done', () => {
  const cards = [
    createTextCard(board({ textHi: 'एक' }, 'b1')),
    createTextCard(board({ textHi: 'दो' }, 'b2')),
  ];
  let dialogue = createDialogue(cards);
  assert.equal(isDialogueActive(dialogue), true);
  assert.equal(currentCard(dialogue).text, 'एक');

  let step = advanceDialogue(dialogue);
  assert.equal(step.done, false);
  dialogue = step.dialogue;
  assert.equal(currentCard(dialogue).text, 'दो');

  step = advanceDialogue(dialogue);
  assert.equal(step.done, true);
  assert.equal(currentCard(step.dialogue), null);
  assert.equal(isDialogueActive(step.dialogue), false);

  // Advancing past the end stays done; inputs are never mutated.
  assert.equal(advanceDialogue(step.dialogue).done, true);
  assert.equal(dialogue.index, 1);
});

test('empty dialogue is done immediately, null cards are dropped', () => {
  assert.equal(createDialogue([]).done, true);
  assert.equal(createDialogue([null, createTextCard(board({}))]).done, true);
  assert.equal(createDialogue(null).done, true);
  const one = createDialogue([null, createTextCard(board({ textHi: 'चलो' }))]);
  assert.equal(one.cards.length, 1);
  assert.equal(advanceDialogue(one).done, true);
});

test('signboardCardHTML renders dialog role, Hindi dismiss label, line breaks', () => {
  const html = signboardCardHTML(createTextCard(board({ textHi: 'पहली\nदूसरी' })), 'hi');
  assert.match(html, /role="dialog"/);
  assert.match(html, /aria-label="बोर्ड का संदेश"/);
  assert.match(html, /ठीक है/);
  assert.match(html, /पहली<br>दूसरी/);
  assert.match(html, /data-signboard-id="signboard-1"/);
  assert.match(html, /lang="hi"/);
});

test('signboardCardHTML English dismiss label is OK', () => {
  const html = signboardCardHTML(createTextCard(board({ textEn: 'Go!' }), 'en'), 'en');
  assert.match(html, />OK</);
  assert.match(html, /aria-label="Signboard message"/);
  assert.equal(signboardCardHTML(null), '');
  assert.equal(signboardCardHTML({ id: 'x', text: '  ', lang: 'hi' }), '');
});

test('XSS payload in board text renders inert', () => {
  const payload = '<script>alert(1)</script><img src=x onerror="alert(2)">';
  const html = signboardCardHTML(createTextCard(board({ textHi: payload })), 'hi');
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('<img'));
  assert.ok(!html.includes('onerror="'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('&quot;'));
});

test('escapeHTML escapes all five special characters', () => {
  assert.equal(escapeHTML(`&<>"'`), '&amp;&lt;&gt;&quot;&#39;');
  assert.equal(escapeHTML(null), '');
});

test('signboard.js contains no dynamic code execution calls', () => {
  const source = readFileSync(new URL('../src/signboard.js', import.meta.url), 'utf8');
  assert.ok(!source.includes('eval('));
  assert.ok(!source.includes('Function('));
});
