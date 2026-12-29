// Wave 45 Task 286: signboard clamp grapheme-safe.
// Wave 44 Task 281 mein showText/ruleSummary clamp grapheme-safe
// hue (rules.js truncateGraphemes), signboard scope bahar raha.
// Signboard ke do clamp the: cleanSignboardText 280 (display)
// seedha slice — lone surrogate/latka ZWJ/virama, aadha flag,
// skin-tone/combining uda; sanitizeSignboardText 120 (likhna)
// slice + sirf latka high surrogate hatata tha, baaki aadha
// grapheme bach jaata tha. validateSignboardText ka truncated
// bhi jhooth bolta tha jab poora bada grapheme girne se text
// 119 se chhota reh jaaye.
// Fix: signboard.js ke andar wahi grapheme kaat (rules.js se
// import circular hota — rules escapeHTML yahin se leta hai).
// Poora grapheme UTF-16 budget mein fit ho tabhi bache.
// Real phone: UNTESTED (Node numbers only).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  MAX_SIGNBOARD_CHARS,
  MAX_SIGNBOARD_TEXT_CHARS,
  cleanSignboardText,
  sanitizeSignboardText,
  validateSignboardText,
  setSignboardText,
  getSignboardText,
  signboardText,
  createTextCard,
  signboardCardHTML,
} from '../src/signboard.js';

// [naam, grapheme] — har ek 1 grapheme, UTF-16 length > 1.
const CASES = [
  ['ZWJ family', '👨‍👩‍👧‍👦'],
  ['flag', '🇮🇳'],
  ['skin-tone', '👍🏽'],
  ['conjunct', 'क्ष'],
  ['combining', 'e\u0301'],
];

const board = (props) => ({ id: 'signboard-1', type: 'signboard', x: 3, y: 12, props });

function assertWholeTail(s, label) {
  assert.ok(!/[\uD800-\uDBFF]$/.test(s), `${label}: latka high surrogate`);
  assert.ok(!/[\u200C\u200D]$/.test(s), `${label}: latka ZWJ/ZWNJ`);
  assert.ok(!s.endsWith('\u094D'), `${label}: latka virama`);
}

test('286 case sach mein ek-ek grapheme hain, cap 280/120 wahi', () => {
  const segmenter = new Intl.Segmenter('hi', { granularity: 'grapheme' });
  for (const [name, g] of CASES) {
    assert.equal([...segmenter.segment(g)].length, 1, name);
    assert.ok(g.length > 1, `${name}: UTF-16 length ${g.length}`);
  }
  assert.equal(MAX_SIGNBOARD_CHARS, 280);
  assert.equal(MAX_SIGNBOARD_TEXT_CHARS, 120);
});

test('286 display 280-clamp: exact-fit poora bache, one-over poora gire', () => {
  for (const [name, g] of CASES) {
    const padExact = 'a'.repeat(280 - g.length);
    assert.equal(cleanSignboardText(`${padExact}${g}bbbb`), padExact + g,
      `${name} exact-fit`);
    assert.equal(cleanSignboardText(padExact + g), padExact + g,
      `${name} plain 280`);

    const padOver = 'a'.repeat(281 - g.length);
    const over = cleanSignboardText(`${padOver}${g}bbbb`);
    assert.equal(over, padOver, `${name} one-over`);
    assert.ok(over.length < 280, name);
    assert.ok(!over.includes(g), name);
    assertWholeTail(over, name);

    // Card raasta bhi wahi: signboardText/createTextCard/HTML
    // mein aadha grapheme kabhi nahi dikhe.
    const entity = board({ textHi: `${padOver}${g}bbbb` });
    assert.equal(signboardText(entity), padOver, `${name} signboardText`);
    assert.equal(createTextCard(entity).text, padOver, `${name} card`);
    const html = signboardCardHTML(
      { id: 'b1', text: `${padOver}${g}bbbb`, lang: 'hi' }, 'hi');
    assert.ok(html.includes(`>${padOver}<`), `${name} HTML poora kata`);
    assert.ok(!html.includes(g), `${name} HTML aadha nahi`);
  }
});

test('286 likhne wala 120-clamp: exact-fit poora bache, one-over poora gire, stored = sanitize', () => {
  for (const [name, g] of CASES) {
    const padExact = 'a'.repeat(120 - g.length);
    assert.equal(sanitizeSignboardText(`${padExact}${g}bbbb`), padExact + g,
      `${name} exact-fit`);
    assert.equal(sanitizeSignboardText(padExact + g), padExact + g,
      `${name} plain 120`);

    const padOver = 'a'.repeat(121 - g.length);
    const over = sanitizeSignboardText(`${padOver}${g}bbbb`);
    assert.equal(over, padOver, `${name} one-over`);
    assert.ok(over.length < 120, name);
    assert.ok(!over.includes(g), name);
    assertWholeTail(over, name);

    // Stored board par bhi wahi kata roop, padhne par waisa hi.
    const entity = board({});
    const res = setSignboardText(entity, `${padOver}${g}bbbb`);
    assert.deepEqual(res, { ok: true, text: padOver, truncated: true, cleaned: false, errors: [] }, name); // Task 299 shape
    assert.equal(entity.props.text, padOver, `${name} stored`);
    assert.equal(getSignboardText(entity), padOver, `${name} read-back`);
    assert.equal(createTextCard(entity).text, padOver, `${name} card`);
  }

  // Sadharan emoji (surrogate pair) bhi poora gire/bache.
  assert.equal(sanitizeSignboardText(`${'क'.repeat(118)}🎮🎮`),
    `${'क'.repeat(118)}🎮`);
  assert.equal(sanitizeSignboardText(`${'क'.repeat(119)}🎮🎮`),
    'क'.repeat(119));
  assert.equal(cleanSignboardText(`${'a'.repeat(279)}🎮bbbb`),
    'a'.repeat(279));
});

test('286 validate truncated sach bole jab bada grapheme poora gire', () => {
  for (const [name, g] of CASES) {
    const padOver = 'a'.repeat(121 - g.length);
    const v = validateSignboardText(`${padOver}${g}bbbb`);
    assert.equal(v.ok, true, name);
    assert.equal(v.text, padOver, name);
    // Family (11 unit) girne par text 110 ka rehta hai — purana
    // "text >= 119" wala hisaab truncated=false jhooth bolta tha.
    assert.equal(v.truncated, true, `${name} truncated`);
  }
  // Exact 120 kata nahi; <> hatne ke baad 120 ke andar bhi nahi.
  assert.equal(validateSignboardText('a'.repeat(120)).truncated, false);
  assert.equal(validateSignboardText(`<${'a'.repeat(120)}>`).truncated, false);
  assert.equal(validateSignboardText('a'.repeat(121)).truncated, true);
  assert.equal(validateSignboardText('  चलो! ').truncated, false);
});

test('286 kinare: trim/newline ke saath bhi grapheme na toote', () => {
  const family = CASES[0][1];
  // Display: newline bacha rahe, uske baad wala grapheme
  // budget se bahar ho to poora gire, latka kuch nahi.
  const pad = 'a'.repeat(280 - 1 - family.length + 1);
  assert.equal(cleanSignboardText(`${pad}\n${family}bbbb`), pad);
  // Likhna: zyada space ek ho, phir clamp grapheme-safe.
  const padOver = 'a'.repeat(121 - family.length);
  assert.equal(sanitizeSignboardText(`  ${padOver}   ${family}bbbb  `),
    padOver);
  // Ek hi grapheme budget se bada ho to poora gire, aadha nahi:
  // 'a' + 130 combining nishan = 1 grapheme, 131 unit > 120.
  const giant = `a${'\u0301'.repeat(130)}`;
  assert.equal(sanitizeSignboardText(giant), '');
  assert.equal(cleanSignboardText(giant), giant); // 280 mein fit hai
  // Chhota text jaisa taisa (clamp chalta hi nahi).
  assert.equal(cleanSignboardText(`चलो ${family} 🇮🇳`), `चलो ${family} 🇮🇳`);
  assert.equal(sanitizeSignboardText(`चलो ${family}`), `चलो ${family}`);
});

test('286 Segmenter na ho to code-point fallback, circular import nahi', () => {
  const realSegmenter = Intl.Segmenter;
  try {
    Intl.Segmenter = undefined;
    // Surrogate pair beech se nahi tootta, budget UTF-16 hi.
    assert.equal(cleanSignboardText(`${'a'.repeat(279)}😀bbbb`),
      'a'.repeat(279));
    assert.equal(cleanSignboardText(`${'a'.repeat(278)}😀bbbb`),
      `${'a'.repeat(278)}😀`);
    assert.equal(sanitizeSignboardText(`${'a'.repeat(119)}😀bbbb`),
      'a'.repeat(119));
    assert.equal(sanitizeSignboardText(`${'a'.repeat(118)}😀bbbb`),
      `${'a'.repeat(118)}😀`);
    assertWholeTail(sanitizeSignboardText(`${'a'.repeat(119)}😀bbbb`),
      'fallback');
  } finally {
    Intl.Segmenter = realSegmenter;
  }
  // Segmenter wapas aate hi grapheme raasta phir chalta hai.
  assert.equal(sanitizeSignboardText(`${'a'.repeat(118)}🇮🇳bbbb`),
    'a'.repeat(118));

  // Helper signboard.js ke andar hai; rules.js se import nahi
  // (rules escapeHTML yahin se leta hai — circular hota).
  const src = readFileSync(new URL('../src/signboard.js', import.meta.url), 'utf8');
  assert.ok(!/^\s*import[^;]*from '\.\/rules\.js'/m.test(src),
    'signboard.js rules import nahi karta');
  assert.match(src, /new Intl\.Segmenter\('hi', \{ granularity: 'grapheme' \}\)/);
});
