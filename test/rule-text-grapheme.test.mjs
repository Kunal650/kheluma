// Task 281: rule text grapheme-safe kaat.
// Pichhli jaanch: showText ka 280-clamp (src/rules.js) aur
// ruleSummary ka 319-clamp (src/rule-delete.js) grapheme beech
// se kaat dete the — ZWJ family par latka ZWJ, flag aadha,
// skin-tone uda, conjunct par latka virama, combining nishan
// uda; summary mein lone surrogate tak bach jaata tha.
// Fix: rules.js ka truncateGraphemes (Intl.Segmenter 'hi',
// UTF-16 budget ke andar poora grapheme, code-point fallback).
// schema.js se import nahi — schema rules.js ko import karta
// hai (circular) aur uska budget code-point hai.
// Yahan har case exact-fit/one-over, dono clamp par, aur
// preview = stored. Real phone: UNTESTED (Node numbers only).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  MAX_RULE_TEXT_CHARS, truncateGraphemes, coerceRuleParams,
  createRuleDraft, setWhen, setThen, updateRuleDraftParams,
  ruleSentence, validateRules,
} from '../src/rules.js';
import { ruleSummary, ruleDeleteConfirmText } from '../src/rule-delete.js';

// [naam, grapheme] — har ek 1 grapheme, UTF-16 length > 1.
const CASES = [
  ['ZWJ family', '👨‍👩‍👧‍👦'],
  ['flag', '🇮🇳'],
  ['skin-tone', '👍🏽'],
  ['conjunct', 'क्ष'],
  ['combining', 'e\u0301'],
];

const showTextRule = (textHi) => ({
  id: 'r-1',
  when: { event: 'gameStart' },
  then: { action: 'showText', textHi },
});

function assertWholeTail(s, label) {
  assert.ok(!/[\uD800-\uDBFF]$/.test(s), `${label}: latka high surrogate`);
  assert.ok(!/[\u200C\u200D]$/.test(s), `${label}: latka ZWJ/ZWNJ`);
  assert.ok(!s.endsWith('\u094D'), `${label}: latka virama`);
}

test('281 case sach mein ek-ek grapheme hain (Segmenter hi)', () => {
  const segmenter = new Intl.Segmenter('hi', { granularity: 'grapheme' });
  for (const [name, g] of CASES) {
    assert.equal([...segmenter.segment(g)].length, 1, name);
    assert.ok(g.length > 1, `${name}: UTF-16 length ${g.length}`);
  }
  assert.equal(MAX_RULE_TEXT_CHARS, 280);
});

test('281 showText 280-clamp: exact-fit poora bache, one-over poora gire, preview = stored', () => {
  for (const [name, g] of CASES) {
    // Exact-fit, peeche aur text bhi hai: clamp chalta hai par
    // grapheme 280 ke andar poora fit hai, waisa hi stored.
    const padExact = 'a'.repeat(280 - g.length);
    const exactInput = `${padExact}${g}bbbb`;
    const exact = coerceRuleParams('then', 'showText', { textHi: exactInput });
    assert.equal(exact.ok, true, name);
    assert.equal(exact.params.textHi, padExact + g, `${name} exact-fit`);
    assert.equal(exact.params.textHi.length, 280, name);
    assert.deepEqual(exact.clamped,
      [{ name: 'textHi', from: exactInput.length, to: 280, reason: 'length' }],
      name);

    // Exact 280, peeche kuch nahi: clamp hi nahi, jaisa taisa.
    const plain = coerceRuleParams('then', 'showText',
      { textHi: padExact + g });
    assert.equal(plain.params.textHi, padExact + g, `${name} plain 280`);
    assert.deepEqual(plain.clamped, [], name);

    // One-over: grapheme 280 mein poora fit nahi, to poora
    // girta hai — aadha hissa (latka ZWJ/virama, aadha flag,
    // bina skin-tone/combining wala base) stored nahi hota.
    const padOver = 'a'.repeat(281 - g.length);
    const overInput = `${padOver}${g}bbbb`;
    const over = coerceRuleParams('then', 'showText', { textHi: overInput });
    assert.equal(over.ok, true, name);
    assert.equal(over.params.textHi, padOver, `${name} one-over`);
    assert.ok(over.params.textHi.length < 280, name);
    assert.ok(!over.params.textHi.includes(g), name);
    assertWholeTail(over.params.textHi, name);
    assert.equal(validateRules([showTextRule(over.params.textHi)]).ok,
      true, name);

    // Preview = stored: draft preview wahi sentence bole jo
    // stored rule ka hai, sandesh exact quote mein.
    for (const [input, stored] of [
      [exactInput, exact.params.textHi],
      [overInput, over.params.textHi],
    ]) {
      const draft = setThen(
        setWhen(createRuleDraft(), 'gameStart'), 'showText', {});
      const preview = updateRuleDraftParams(draft, 'then',
        { textHi: input, textEn: '' });
      assert.equal(preview.ok, true, name);
      assert.equal(preview.draft.then.textHi, stored, `${name} draft stored`);
      assert.equal(preview.sentence,
        ruleSentence(showTextRule(stored), 'hi'), `${name} preview = stored`);
      assert.ok(preview.sentence.includes(`"${stored}"`), name);
    }
  }

  // textEn par bhi wahi clamp (dono text param ek hi raasta).
  const family = CASES[0][1];
  const padOver = 'a'.repeat(281 - family.length);
  const en = coerceRuleParams('then', 'showText',
    { textEn: `${padOver}${family}bbbb` });
  assert.equal(en.ok, true);
  assert.equal(en.params.textEn, padOver);
});

test('281 ruleSummary 319-clamp: exact-fit poora bache, one-over poora gire', () => {
  const sample = ruleSentence(showTextRule('X'), 'hi');
  const prefix = sample.slice(0, sample.indexOf('X'));
  assert.ok(prefix.endsWith('"'), prefix);

  for (const [name, g] of CASES) {
    // Exact-fit: grapheme 319 wale budget ke bilkul kinare par
    // poora fit, summary 320 ki (319 + …), grapheme … se pehle.
    const padExact = 'a'.repeat(319 - prefix.length - g.length);
    const exact = ruleSummary(
      showTextRule(`${padExact}${g}${'b'.repeat(20)}`), 'hi');
    assert.equal(exact, `${prefix}${padExact}${g}…`, `${name} exact-fit`);
    assert.equal(exact.length, 320, name);

    // One-over: ek 'a' zyada, grapheme budget se bahar — poora
    // girta hai, aadha/lone-surrogate kuch nahi bachta.
    const padOver = `${padExact}a`;
    const over = ruleSummary(
      showTextRule(`${padOver}${g}${'b'.repeat(20)}`), 'hi');
    assert.equal(over, `${prefix}${padOver}…`, `${name} one-over`);
    assert.ok(over.length < 320, name);
    assert.ok(!over.includes(g), name);
    assertWholeTail(over.slice(0, -1), name);

    // Poori line bilkul 320: kaat hi nahi, … nahi, grapheme
    // band quote ke saath poora.
    const padFull = 'a'.repeat(320 - prefix.length - g.length - 1);
    const full = ruleSummary(showTextRule(`${padFull}${g}`), 'hi');
    assert.equal(full, `${prefix}${padFull}${g}"`, `${name} full 320`);
    assert.equal(full.length, 320, name);
    assert.ok(!full.endsWith('…'), name);
  }

  // Confirm text bhi wahi grapheme-safe summary dikhaye.
  const family = CASES[0][1];
  const padOver = 'a'.repeat(320 - prefix.length - family.length);
  const rule = showTextRule(`${padOver}${family}${'b'.repeat(20)}`);
  assert.equal(ruleDeleteConfirmText(rule, 'hi'),
    `ये नियम हटाऊँ?\n${ruleSummary(rule, 'hi')}`);
  assert.ok(!ruleDeleteConfirmText(rule, 'hi').includes(family));
});

test('281 truncateGraphemes: chhota budget, fallback code-point, circular nahi', () => {
  for (const [name, g] of CASES) {
    // Budget grapheme ke barabar: poora bache.
    assert.equal(truncateGraphemes(`${g}xy`, g.length), g, name);
    assert.equal(truncateGraphemes(`ab${g}xy`, 2 + g.length), `ab${g}`, name);
    // Ek unit kam: poora grapheme gire, aadha kabhi nahi.
    assert.equal(truncateGraphemes(`${g}xy`, g.length - 1), '', name);
    assert.equal(truncateGraphemes(`ab${g}xy`, 1 + g.length), 'ab', name);
  }
  assert.equal(truncateGraphemes('abc', 10), 'abc');
  assert.equal(truncateGraphemes('abc', 0), '');
  assert.equal(truncateGraphemes(null, 10), '');
  assert.equal(truncateGraphemes(42, 10), '');

  // Intl.Segmenter na ho to code-point fallback: surrogate
  // pair beech se nahi tootta, budget UTF-16 hi rehta hai.
  const realSegmenter = Intl.Segmenter;
  try {
    Intl.Segmenter = undefined;
    assert.equal(truncateGraphemes('a😀b', 2), 'a');
    assert.equal(truncateGraphemes('a😀b', 3), 'a😀');
    const padOver = 'a'.repeat(279);
    const clamped = coerceRuleParams('then', 'showText',
      { textHi: `${padOver}😀bbbb` });
    assert.equal(clamped.params.textHi, padOver);
    assertWholeTail(clamped.params.textHi, 'fallback');
  } finally {
    Intl.Segmenter = realSegmenter;
  }
  // Segmenter wapas aate hi grapheme raasta phir chalta hai.
  assert.equal(truncateGraphemes('🇮🇳x', 3), '');

  // Helper rules.js mein hai; schema se import nahi (circular
  // hota), rule-delete wahi helper rules.js se leta hai.
  const rulesSrc = readFileSync(
    new URL('../src/rules.js', import.meta.url), 'utf8');
  assert.ok(!/^\s*import[^;]*from '\.\/schema\.js'/m.test(rulesSrc),
    'rules.js schema import nahi karta');
  assert.match(rulesSrc, /new Intl\.Segmenter\('hi', \{ granularity: 'grapheme' \}\)/);
  const deleteSrc = readFileSync(
    new URL('../src/rule-delete.js', import.meta.url), 'utf8');
  assert.match(deleteSrc, /truncateGraphemes[^;]*from '\.\/rules\.js'/);
});
