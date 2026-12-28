// Wave 37 Task 249: rules warning count ki Hindi copy kinare.
// Wave 35 mein copy (count+kaaran+action), Wave 36 mein count ki
// sachchai pin hui. Yahan sirf Hindi kinare: ekvachan/bahuvachan
// (1 नियम / 2 नियम), Devanagari ank vs Latin ank sangati, badi
// sankhya (100+), shunya, teeno bhasha (hi/en/hinglish) mein
// count sahi jagah, placeholder leak, lambi line chhoti screen.
// Jaanch mein asal copy bug nahi mila — vyakaran/ank/jagah sahi
// nikle, isliye koi copy nahi badli; ye test un kinaron ko pin
// karte hain taaki aage ki copy-badlaav inhe chup-chaap na tode.
// Real phone UNTESTED — Node unit + styles.css jaanch hai
// (doc: docs/RULES-WARNING-HINDI-WAVE37.md). Users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEmptyGame } from '../src/schema.js';
import { MAX_RULES } from '../src/rules.js';
import { importGameJSON } from '../src/transfer.js';
import {
  ERROR_MESSAGES, formatErrors, formatRulesImportNotice,
} from '../src/error-messages.js';
import { VALIDATOR_MESSAGES } from '../src/validator.js';

const LANGS = ['hi', 'en', 'hinglish'];
const DEVANAGARI = /[\u0900-\u097F]/;
const DEVANAGARI_DIGIT = /[\u0966-\u096F]/; // ०-९
const rule = (i) => ({
  id: `rule-${i}`,
  when: { event: 'keyCollected' },
  then: { action: 'addLife', n: 1 },
});
const rulesN = (n) => Array.from({ length: n }, (_, i) => rule(i + 1));
const gameWith = (rules) => {
  const g = createEmptyGame({ name: 'warning-hindi' });
  g.rules = rules;
  return g;
};
const imp = (g) => importGameJSON(JSON.stringify(g));
// Helper ko seedha counted warning: producer count sachchai
// Wave 36 mein pin hai, yahan copy ka roop jaanchna hai.
const counted = (count, lang) => formatRulesImportNotice(
  [{ code: 'INVALID_RULE_DROPPED', path: 'rules[0]', count }], lang);

// ------------------------------------------------ ekvachan/bahuvachan
test('ekvachan sirf 1 par: Hindi/Hinglish kriya+visheshan, English rule', () => {
  const hi = counted(1, 'hi');
  assert.match(hi, /^⚠️ 1 नियम नहीं आया — खराब, दोहरा या /);
  assert.match(hi, /का नियम छूट जाता है।/);
  assert.doesNotMatch(hi, /नहीं आए|दोहरे|छूट जाते हैं/,
    '1 par bahuvachan roop nahi');
  const hinglish = counted(1, 'hinglish');
  assert.match(hinglish, /^⚠️ 1 niyam nahi aaya — kharab, dohra ya /);
  assert.match(hinglish, /ka niyam chhoot jaata hai\./);
  assert.doesNotMatch(hinglish, /nahi aaye|dohre|chhoot jaate hain/);
  const en = counted(1, 'en');
  assert.match(en, /^⚠️ 1 rule did not come in — /);
  assert.doesNotMatch(en, /^⚠️ 1 rules /);
});

test('bahuvachan 2 se badi sankhya tak: ekvachan roop kahin nahi', () => {
  for (const count of [2, 3, 10, 11, 20, 21, 99, 100, 101, 1000]) {
    const hi = counted(count, 'hi');
    assert.match(hi, new RegExp(`^⚠️ ${count} नियम नहीं आए — खराब, दोहरे या `),
      `hi ${count}: ${hi}`);
    assert.match(hi, /के नियम छूट जाते हैं।/, `hi ${count} kriya`);
    assert.doesNotMatch(hi, /नहीं आया|दोहरा या|छूट जाता है/,
      `hi ${count} par ekvachan nahi`);
    const hinglish = counted(count, 'hinglish');
    assert.match(hinglish,
      new RegExp(`^⚠️ ${count} niyam nahi aaye — kharab, dohre ya `),
      `hinglish ${count}`);
    assert.doesNotMatch(hinglish, /nahi aaya|dohra ya|chhoot jaata hai/);
    assert.match(counted(count, 'en'),
      new RegExp(`^⚠️ ${count} rules did not come in — `), `en ${count}`);
  }
});

test('cap copy Hindi bahuvachan: 100 नियम ... सकते हैं, ekvachan nahi', () => {
  const hi = ERROR_MESSAGES.TOO_MANY_RULES.hi;
  assert.equal(hi,
    'एक गेम में ज़्यादा से ज़्यादा 100 नियम रह सकते हैं — कुछ नियम हटाओ, फिर नया नियम जोड़ो।');
  assert.doesNotMatch(hi, /सकता है/, '100 ke saath ekvachan kriya nahi');
  assert.deepEqual(VALIDATOR_MESSAGES.TOO_MANY_RULES,
    ERROR_MESSAGES.TOO_MANY_RULES, 'dohari table ek jaisi');
  for (const lang of LANGS) {
    assert.equal(formatErrors([{ code: 'TOO_MANY_RULES' }], lang),
      `⚠️ ${ERROR_MESSAGES.TOO_MANY_RULES[lang]}`, `${lang} status roop`);
  }
});

// ------------------------------------------------------- badi sankhya
test('badi sankhya asal import se: 101 aur 1000 chhoote, Hindi exact shuruaat', () => {
  // 201 sahi: 100 bache, 101 seema-bahar.
  const r101 = imp(gameWith(rulesN(MAX_RULES + 101)));
  assert.equal(r101.game.rules.length, MAX_RULES);
  assert.match(formatRulesImportNotice(r101.warnings, 'hi'),
    /^⚠️ 101 नियम नहीं आए — खराब, दोहरे या 100 की सीमा से बाहर के नियम छूट जाते हैं।/);
  // 1100 sahi: 1000 chhoote. Bina comma ke Latin ank — ghar ka
  // dhang hai (2000 चीज़ें wali cap copy bhi bina comma hai).
  const r1000 = imp(gameWith(rulesN(MAX_RULES + 1000)));
  assert.match(formatRulesImportNotice(r1000.warnings, 'hi'),
    /^⚠️ 1000 नियम नहीं आए — /);
  assert.doesNotMatch(formatRulesImportNotice(r1000.warnings, 'hi'), /1,000/);
  // 101 saare kharab: bache 0, count phir bhi poora 101.
  const rBad = imp(gameWith(Array.from({ length: 101 }, () => null)));
  assert.deepEqual(rBad.game.rules, []);
  assert.match(formatRulesImportNotice(rBad.warnings, 'hi'),
    /^⚠️ 101 नियम नहीं आए — /);
});

test('count=100: dono 100 alag sandarbh mein, uljhan nahi', () => {
  // Pehla 100 chhoote ki sankhya (नहीं आए ke saath), dusra seema
  // (सीमा se pehle). Exact poori line teeno bhasha mein pin hai.
  assert.equal(counted(100, 'hi'),
    '⚠️ 100 नियम नहीं आए — खराब, दोहरे या 100 की सीमा से बाहर के नियम छूट जाते हैं। नियमों की सूची देखकर ज़रूरी नियम फिर बनाओ।');
  assert.equal(counted(100, 'en'),
    '⚠️ 100 rules did not come in — broken, duplicate, or over-the-100-limit rules are left out. Check the rules list and make any rules you still need again.');
  assert.equal(counted(100, 'hinglish'),
    '⚠️ 100 niyam nahi aaye — kharab, dohre ya 100 ki seema se bahar ke niyam chhoot jaate hain. Niyamon ki list dekhkar zaroori niyam phir banao.');
});

// -------------------------------------------------------------- shunya
test('shunya: 0 chhoote par notice nahi, "0 नियम" kabhi nahi dikhta', () => {
  const clean = imp(gameWith(rulesN(2)));
  const exactCap = imp(gameWith(rulesN(MAX_RULES)));
  for (const r of [clean, exactCap]) {
    for (const lang of LANGS) {
      assert.equal(formatRulesImportNotice(r.warnings, lang), null,
        `${lang}: 0 chhoote = notice nahi`);
    }
  }
  // Bogus count=0 (loss warning hai par sankhya jaanna mumkin
  // nahi): aam line aati hai, 0 kabhi sankhya bankar nahi aata.
  for (const lang of LANGS) {
    const text = counted(0, lang);
    assert.doesNotMatch(text, /0 नियम|0 rule|0 niyam/, `${lang}: ${text}`);
    assert.deepEqual(text.match(/\d+/g), [String(MAX_RULES)],
      `${lang}: sirf seema number`);
  }
  assert.match(counted(0, 'hi'), /^⚠️ कुछ नियम नहीं आए — /,
    'aam line bahuvachan (कुछ ke saath sahi)');
});

// ---------------------------------------------------------- ank sangati
test('ank sangati: Hindi copy mein Latin ank hi, Devanagari ank kahin nahi', () => {
  // Ghar ka dhang: Hindi vaakya Devanagari mein, ank Latin
  // (4 से 256, 2000 चीज़ें, 100 नियम). Notice/cap bhi wahi —
  // ek line mein ३ aur 100 ka mel nahi hona chahiye.
  const hiTexts = [
    ...Object.values(ERROR_MESSAGES).map((m) => m.hi),
    counted(1, 'hi'), counted(3, 'hi'), counted(100, 'hi'),
    counted(0, 'hi'),
    formatRulesImportNotice(
      [{ code: 'INVALID_RULE_DROPPED', path: 'rules' }], 'hi'),
  ];
  for (const text of hiTexts) {
    assert.doesNotMatch(text, DEVANAGARI_DIGIT,
      `Devanagari ank mila: ${text}`);
  }
  // Ank wali Hindi copy mein ank Latin hi hain (jaanch khaali na ho).
  const withDigits = hiTexts.filter((t) => /\d/.test(t));
  assert.ok(withDigits.length >= 4, `ank wali Hindi copy: ${withDigits.length}`);
  for (const text of withDigits) assert.match(text, /[0-9]/);
  // English/Hinglish notice mein Devanagari (ank samet) bilkul nahi.
  for (const lang of ['en', 'hinglish']) {
    for (const count of [1, 2, 100]) {
      assert.doesNotMatch(counted(count, lang), DEVANAGARI, `${lang} ${count}`);
    }
  }
  assert.match(counted(3, 'hi'), DEVANAGARI, 'Hindi notice Devanagari mein');
});

// ----------------------------------------------------- count sahi jagah
test('count sahi jagah teeno bhasha: pehle count, phir seema sandarbh ke saath', () => {
  const head = {
    hi: (c) => new RegExp(`^⚠️ ${c} नियम नहीं आ`),
    en: (c) => new RegExp(`^⚠️ ${c} rules? did not come in`),
    hinglish: (c) => new RegExp(`^⚠️ ${c} niyam nahi aa`),
  };
  const limit = {
    hi: / 100 की सीमा से बाहर /,
    en: / over-the-100-limit /,
    hinglish: / 100 ki seema se bahar /,
  };
  for (const count of [1, 2, 7, 100, 101, 1000]) {
    for (const lang of LANGS) {
      const text = counted(count, lang);
      assert.match(text, head[lang](count),
        `${lang} ${count}: count shuruaat mein, shabd se chipka nahi: ${text}`);
      assert.match(text, limit[lang], `${lang} ${count}: seema sandarbh`);
      assert.deepEqual(text.match(/\d+/g), [String(count), String(MAX_RULES)],
        `${lang} ${count}: sirf do number, sahi kram mein`);
      assert.ok(text.indexOf(String(count)) < text.indexOf('100', 4) ||
        count === 100, `${lang} ${count}: count seema se pehle`);
    }
  }
});

// ------------------------------------------------------ placeholder leak
test('placeholder leak nahi: koi {count}/%s/undefined/NaN nahi bachta', () => {
  const variants = [];
  for (const lang of LANGS) {
    variants.push(
      counted(1, lang), counted(2, lang), counted(100, lang),
      counted(0, lang), // aam line
      formatRulesImportNotice(
        [{ code: 'INVALID_RULE_DROPPED', path: 'rules' }], lang),
      ERROR_MESSAGES.TOO_MANY_RULES[lang],
      formatErrors([{ code: 'TOO_MANY_RULES' }], lang),
    );
  }
  for (const text of variants) {
    assert.equal(typeof text, 'string');
    assert.doesNotMatch(text, /[{}%$]|undefined|NaN|\[object|\bcount\b|\bnull\b/,
      `placeholder leak: ${text}`);
    assert.doesNotMatch(text, /  | $/, `dohri/aakhri space: ${text}`);
    assert.match(text, /[।.]$/, `vaakya poora band: ${text}`);
  }
});

// ------------------------------------------------- lambi line, chhoti screen
test('lambi line chhoti screen par: lambai bandhi, shabd chhote, wrap hota hai', () => {
  const seg = new Intl.Segmenter('hi', { granularity: 'grapheme' });
  const graphemes = (s) => [...seg.segment(s)].length;
  // Asal import mein count 6 ank se aage nahi jaata (512KB file
  // seema); 100000 par bhi line bandhi rehti hai.
  for (const count of [1, 2, 100, 100000]) {
    for (const lang of LANGS) {
      const text = counted(count, lang);
      assert.ok(graphemes(text) <= 160,
        `${lang} ${count}: ${graphemes(text)} grapheme`);
      const longest = Math.max(...text.split(' ').map(graphemes));
      assert.ok(longest <= 20,
        `${lang} ${count}: sabse lamba shabd ${longest} grapheme (320px par wrap)`);
    }
  }
  // Status line kat-ti nahi: #status par nowrap/ellipsis/height
  // clip nahi, overflow-wrap hai — lambi Hindi line agli line
  // par jaati hai, gayab nahi hoti. (Real phone UNTESTED.)
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(css, /#status[^{]*\{[^}]*overflow-wrap:\s*break-word/,
    '#status wrap hota hai');
  const statusRules = [...css.matchAll(/#status[^{]*\{([^}]*)\}/g)]
    .map((m) => m[1]).join(';');
  assert.doesNotMatch(statusRules,
    /white-space:\s*nowrap|text-overflow|overflow:\s*hidden|max-height/,
    '#status line kaat-ta nahi');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<p id="status"[^>]*>/, 'status block <p> hai');
});

// ---------------------------------------------------------- anjaan bhasha
test('anjaan/khaali bhasha = Hindi, ekvachan-bahuvachan dono sahi', () => {
  for (const lang of ['xx', '', null, undefined, 42]) {
    assert.equal(counted(1, lang), counted(1, 'hi'), `lang=${lang} ekvachan`);
    assert.equal(counted(2, lang), counted(2, 'hi'), `lang=${lang} bahuvachan`);
  }
});
