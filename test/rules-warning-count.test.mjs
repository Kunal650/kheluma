// Wave 36 Task 244: rules warning ki sankhya (count) ke kinare.
// Wave 35 mein notice mein chhoote ki sankhya+kaaran+action aaya
// (docs/RULES-WARNING-COPY-WAVE35.md), Wave 33/34 mein import
// notice. Yahan sirf sankhya ki sachchai: 0/1/2/many chhoote,
// cap (100) paar, warnings-cap (100) bharne par count, teeno
// bhasha ekvachan/bahuvachan, sankhya kabhi invent/galat nahi.
// Jaanch: asal producer raasta (import/sanitize) sweep mein
// sahi nikla — count hamesha input-kept ke barabar. Ek kinara
// mila (FIXED, neeche pin): helper contradictory warnings par
// galat sankhya bol sakta tha — do alag count mein pehla
// jeet-ta tha, count record loss-warnings se kam ho to bhi
// bolta tha, aur rules-list-hi-nahi (sankhya jaanna mumkin
// nahi) par count ho to invent number aata tha. Ab aisi
// haalat mein number nahi, aam/imaandaar line aati hai.
// Real phone UNTESTED — Node unit hai
// (doc: docs/RULES-WARNING-COUNT-WAVE36.md). Users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyGame } from '../src/schema.js';
import { MAX_RULES } from '../src/rules.js';
import {
  importGameJSON, exportGameJSON, sanitizeGame, MAX_SANITIZE_WARNINGS,
} from '../src/transfer.js';
import { formatRulesImportNotice } from '../src/error-messages.js';

const LANGS = ['hi', 'en', 'hinglish'];
const rule = (i) => ({
  id: `rule-${i}`,
  when: { event: 'keyCollected' },
  then: { action: 'addLife', n: 1 },
});
const rulesN = (n, off = 1) =>
  Array.from({ length: n }, (_, i) => rule(i + off));
const gameWith = (rules) => {
  const g = createEmptyGame({ name: 'warning-count' });
  g.rules = rules;
  return g;
};
const imp = (g) => importGameJSON(JSON.stringify(g));
const lossOf = (warnings) => warnings.filter((w) =>
  w.code === 'INVALID_RULE_DROPPED' ||
  (w.code === 'TRUNCATED' && w.path === 'rules'));
const countOf = (warnings) =>
  warnings.find((w) => Number.isSafeInteger(w.count))?.count;

// Notice mein pehla number chhoote ki sankhya, dusra seema 100.
function assertNoticeCount(warnings, dropped, label) {
  assert.equal(countOf(warnings), dropped, `${label}: warning count`);
  for (const lang of LANGS) {
    const text = formatRulesImportNotice(warnings, lang);
    assert.deepEqual(text.match(/\d+/g), [String(dropped), String(MAX_RULES)],
      `${label} ${lang}: sirf count + seema number: ${text}`);
  }
}

const NOTICE_1 = {
  hi: '⚠️ 1 नियम नहीं आया — खराब, दोहरा या 100 की सीमा से बाहर का नियम छूट जाता है। नियमों की सूची देखकर ज़रूरी नियम फिर बनाओ।',
  en: '⚠️ 1 rule did not come in — broken, duplicate, or over-the-100-limit rules are left out. Check the rules list and make any rules you still need again.',
  hinglish: '⚠️ 1 niyam nahi aaya — kharab, dohra ya 100 ki seema se bahar ka niyam chhoot jaata hai. Niyamon ki list dekhkar zaroori niyam phir banao.',
};
const NOTICE_2 = {
  hi: '⚠️ 2 नियम नहीं आए — खराब, दोहरे या 100 की सीमा से बाहर के नियम छूट जाते हैं। नियमों की सूची देखकर ज़रूरी नियम फिर बनाओ।',
  en: '⚠️ 2 rules did not come in — broken, duplicate, or over-the-100-limit rules are left out. Check the rules list and make any rules you still need again.',
  hinglish: '⚠️ 2 niyam nahi aaye — kharab, dohre ya 100 ki seema se bahar ke niyam chhoot jaate hain. Niyamon ki list dekhkar zaroori niyam phir banao.',
};
const NOTICE_7 = {
  hi: '⚠️ 7 नियम नहीं आए — खराब, दोहरे या 100 की सीमा से बाहर के नियम छूट जाते हैं। नियमों की सूची देखकर ज़रूरी नियम फिर बनाओ।',
  en: '⚠️ 7 rules did not come in — broken, duplicate, or over-the-100-limit rules are left out. Check the rules list and make any rules you still need again.',
  hinglish: '⚠️ 7 niyam nahi aaye — kharab, dohre ya 100 ki seema se bahar ke niyam chhoot jaate hain. Niyamon ki list dekhkar zaroori niyam phir banao.',
};

// ------------------------------------------------------------------ 0
test('0 chhoote: khaali/exact-cap/no-key par notice null, count kahin nahi', () => {
  const noKey = createEmptyGame({ name: 'warning-count' });
  delete noKey.rules;
  const cases = [
    ['khaali list', gameWith([])],
    ['99 sahi', gameWith(rulesN(MAX_RULES - 1))],
    ['theek cap 100 sahi', gameWith(rulesN(MAX_RULES))],
    ['rules key hi nahi', noKey],
  ];
  for (const [label, g] of cases) {
    const r = imp(g);
    assert.equal(r.ok, true, label);
    assert.equal(lossOf(r.warnings).length, 0, `${label}: loss warning nahi`);
    assert.equal(countOf(r.warnings), undefined, `${label}: count invent nahi`);
    for (const lang of LANGS) {
      assert.equal(formatRulesImportNotice(r.warnings, lang), null,
        `${label} ${lang}: notice nahi`);
    }
  }
});

// ------------------------------------------------------------------ 1
test('1 chhoota har kaaran se: ekvachan exact teeno bhasha, count 1', () => {
  const cases = [
    ['kharab', [null, rule(1)], 1],
    ['duplicate', [rule(1), rule(1)], 1],
    ['cap paar 101 sahi', rulesN(MAX_RULES + 1), MAX_RULES],
    // Cap bharne ke baad kharab aaye to bhi chhoota sirf 1 hai.
    ['cap ke baad kharab', [...rulesN(MAX_RULES), null], MAX_RULES],
    ['99 sahi + kharab + 1 sahi = cap poora', [...rulesN(99), null, rule(100)], MAX_RULES],
  ];
  for (const [label, rules, kept] of cases) {
    const r = imp(gameWith(rules));
    assert.equal(r.ok, true, label);
    assert.equal(r.game.rules.length, kept, `${label}: bache`);
    assertNoticeCount(r.warnings, 1, label);
    for (const lang of LANGS) {
      assert.equal(formatRulesImportNotice(r.warnings, lang), NOTICE_1[lang],
        `${label} ${lang} ekvachan`);
    }
  }
});

// ------------------------------------------------------------------ 2
test('2 chhoote: bahuvachan exact teeno bhasha, count 2', () => {
  const r = imp(gameWith([null, 'junk', rule(1)]));
  assert.equal(r.game.rules.length, 1);
  assertNoticeCount(r.warnings, 2, '2 kharab');
  for (const lang of LANGS) {
    assert.equal(formatRulesImportNotice(r.warnings, lang), NOTICE_2[lang],
      `${lang} bahuvachan`);
  }
  // 2 doosre kaaranon se bhi bahuvachan hi: cap+2 aur kharab+duplicate.
  for (const [label, rules] of [
    ['cap+2', rulesN(MAX_RULES + 2)],
    ['kharab+duplicate', [null, rule(1), rule(1)]],
    ['1 kharab + cap+1', [null, ...rulesN(MAX_RULES + 1)]],
  ]) {
    const rr = imp(gameWith(rules));
    assertNoticeCount(rr.warnings, 2, label);
    for (const lang of LANGS) {
      assert.equal(formatRulesImportNotice(rr.warnings, lang), NOTICE_2[lang],
        `${label} ${lang}`);
    }
  }
});

// --------------------------------------------------------------- many
test('many (7) teeno kaaran milakar: exact notice teeno bhasha', () => {
  // 3 kharab + 2 duplicate + 102 alag sahi (100 bache, 2 cap-bahar) = 7.
  const rules = [null, 'junk', {}, rule(1), rule(1), rule(1), ...rulesN(101, 2)];
  const r = imp(gameWith(rules));
  assert.equal(r.ok, true);
  assert.equal(r.game.rules.length, MAX_RULES);
  assertNoticeCount(r.warnings, 7, '7 mile-jule');
  for (const lang of LANGS) {
    assert.equal(formatRulesImportNotice(r.warnings, lang), NOTICE_7[lang],
      `${lang} 7 wala notice`);
  }
});

test('cap paar kinare: 101/102/200/201/1100 sahi par count = paar wale', () => {
  for (const total of [101, 102, 200, 201, 1100]) {
    const r = imp(gameWith(rulesN(total)));
    const dropped = total - MAX_RULES;
    assert.equal(r.game.rules.length, MAX_RULES, `${total}: cap tak bache`);
    // dropped=100 par dono number 100 hain — phir bhi sahi kram mein.
    assertNoticeCount(r.warnings, dropped, `${total} sahi`);
    assert.match(formatRulesImportNotice(r.warnings, 'en'),
      new RegExp(`^⚠️ ${dropped} rules? did not come in`),
      `${total}: ekvachan sirf dropped=1 par`);
  }
});

test('saare kharab: count = saare, bache 0; bada count bhi sach', () => {
  const r = imp(gameWith(Array.from({ length: 300 }, () => null)));
  assert.equal(r.ok, true);
  assert.deepEqual(r.game.rules, []);
  assertNoticeCount(r.warnings, 300, '300 kharab');
  assert.ok(r.warnings.length <= MAX_SANITIZE_WARNINGS + 3,
    `warnings bounded: ${r.warnings.length}`);
});

// ------------------------------------------------- sweep: count sachchai
test('sweep: mile-jule kram mein count hamesha input-bache ke barabar', () => {
  // Seeded LCG — har run wahi cases, flaky nahi.
  let seed = 24436;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let iter = 0; iter < 240; iter++) {
    const valid = Math.floor(rnd() * 130);
    const invalid = Math.floor(rnd() * 40);
    const dup = valid > 0 ? Math.floor(rnd() * 20) : 0;
    const rules = [
      ...Array.from({ length: invalid }, () => null),
      ...rulesN(valid),
      ...Array.from({ length: dup }, () => rule(1)),
    ];
    // Fisher-Yates shuffle — kram badalne se count nahi badalna chahiye.
    for (let i = rules.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [rules[i], rules[j]] = [rules[j], rules[i]];
    }
    const { game, warnings } = sanitizeGame(gameWith(rules));
    const dropped = rules.length - game.rules.length;
    const label = `iter ${iter} valid=${valid} invalid=${invalid} dup=${dup}`;
    if (dropped === 0) {
      assert.equal(countOf(warnings), undefined, `${label}: count nahi`);
      assert.equal(formatRulesImportNotice(warnings, 'hi'), null, label);
    } else {
      assertNoticeCount(warnings, dropped, label);
      const en = formatRulesImportNotice(warnings, 'en');
      assert.match(en, dropped === 1 ? /^⚠️ 1 rule did not/ : /^⚠️ \d+ rules did not/,
        `${label}: ekvachan sirf 1 par: ${en}`);
    }
    assert.ok(warnings.length <= MAX_SANITIZE_WARNINGS + 3,
      `${label}: warnings bounded ${warnings.length}`);
  }
});

// ------------------------------------------------------ warnings-baadh
test('warnings-cap kinare (98/99/100/101/150 junk) par bhi count sahi', () => {
  const kinds = [
    ['1 kharab', [null, rule(1)], 1],
    ['2 kharab', [null, null, rule(1)], 2],
    ['cap+1', rulesN(MAX_RULES + 1), 1],
    ['cap+5', rulesN(MAX_RULES + 5), 5],
    ['kharab+cap', [null, ...rulesN(MAX_RULES + 2)], 3],
    ['saaf', rulesN(2), 0],
    ['theek cap', rulesN(MAX_RULES), 0],
  ];
  for (const flood of [98, 99, 100, 101, 150]) {
    for (const [label, rules, dropped] of kinds) {
      const g = gameWith(rules);
      for (let i = 0; i < flood; i++) g[`junk${i}`] = i;
      const r = imp(g);
      assert.equal(r.ok, true, `flood=${flood} ${label}`);
      assert.ok(r.warnings.length <= MAX_SANITIZE_WARNINGS + 3,
        `flood=${flood} ${label}: bounded ${r.warnings.length}`);
      if (dropped === 0) {
        assert.equal(formatRulesImportNotice(r.warnings, 'hi'), null,
          `flood=${flood} ${label}: baadh mein jhootha notice nahi`);
        assert.equal(countOf(r.warnings), undefined,
          `flood=${flood} ${label}: count invent nahi`);
      } else {
        assertNoticeCount(r.warnings, dropped, `flood=${flood} ${label}`);
      }
      if (flood > MAX_SANITIZE_WARNINGS) {
        assert.ok(r.warnings.some((w) => w.code === 'WARNINGS_TRUNCATED'),
          `flood=${flood} ${label}: truncation marker sach bole`);
      }
    }
  }
});

test('kharab rule khud warnings-cap bhar dein to bhi count poora', () => {
  // 150 kharab (warnings cap unhi se bharta hai) + 105 sahi:
  // 100 bache, chhoote 150 + 5 = 155.
  const rules = [...Array.from({ length: 150 }, () => null), ...rulesN(105)];
  const r = imp(gameWith(rules));
  assert.equal(r.game.rules.length, MAX_RULES);
  assertNoticeCount(r.warnings, 155, '150 kharab + cap+5');
  assert.ok(r.warnings.length <= MAX_SANITIZE_WARNINGS + 3,
    `bounded: ${r.warnings.length}`);
});

test('baadh doosre raaston se: entities ke junk key, rule ke andar hostile', () => {
  // Entities pehle sanitize hote hain — unke 150 junk-key warning
  // ke baad bhi rule count sahi (kharab 1 + cap-bahar 2 = 3).
  const g = gameWith([null, ...rulesN(MAX_RULES + 2)]);
  g.entities = Array.from({ length: 150 }, (_, i) =>
    ({ id: `e${i}`, type: 'coin', x: 1, y: 1, junk: i }));
  const s = sanitizeGame(g);
  assert.equal(s.game.rules.length, MAX_RULES);
  assertNoticeCount(s.warnings, 3, 'entity baadh');
  assert.ok(s.warnings.length <= MAX_SANITIZE_WARNINGS + 3,
    `bounded: ${s.warnings.length}`);

  // Pehle rule ke andar 150 hostile key — woh rule kharab, phir
  // 1 kharab + 1 duplicate = kul 3 chhoote, 1 bacha.
  const evil = { ...rule(1), extra: {} };
  for (let i = 0; i < 150; i++) evil.extra[`k${i}`] = { constructor: 1 };
  const r = imp(gameWith([evil, null, rule(2), rule(2)]));
  assert.deepEqual(r.game.rules.map((x) => x.id), ['rule-2']);
  assertNoticeCount(r.warnings, 3, 'rule-andar baadh');
});

// ------------------------------------------- FIXED: galat sankhya nahi
test('FIXED: contradictory count par number nahi, aam line aati hai', () => {
  const generic = {
    hi: /^⚠️ कुछ नियम नहीं आए/,
    en: /^⚠️ Some rules did not come in/,
    hinglish: /^⚠️ Kuch niyam nahi aaye/,
  };
  const cases = [
    ['do alag count', [
      { code: 'INVALID_RULE_DROPPED', path: 'rules[0]', count: 2 },
      { code: 'TRUNCATED', path: 'rules', count: 5 },
    ]],
    // count=1 par do loss warning record hain — sankhya provably galat.
    ['count loss-warnings se kam', [
      { code: 'INVALID_RULE_DROPPED', path: 'rules[0]', count: 1 },
      { code: 'TRUNCATED', path: 'rules' },
    ]],
    ['galat path wala count', [
      { code: 'INVALID_RULE_DROPPED', path: 'settings', count: 3 },
    ]],
    ['path hi nahi', [{ code: 'INVALID_RULE_DROPPED', count: 3 }]],
  ];
  for (const [label, warnings] of cases) {
    for (const lang of LANGS) {
      const text = formatRulesImportNotice(warnings, lang);
      assert.match(text, generic[lang], `${label} ${lang}: aam line: ${text}`);
      assert.deepEqual(text.match(/\d+/g), [String(MAX_RULES)],
        `${label} ${lang}: sirf seema number, count invent nahi`);
    }
  }
  // Ek hi count do jagah ek jaisa ho to woh virodh nahi — chalega.
  const agree = formatRulesImportNotice([
    { code: 'INVALID_RULE_DROPPED', path: 'rules[0]', count: 5 },
    { code: 'TRUNCATED', path: 'rules', count: 5 },
  ], 'en');
  assert.match(agree, /^⚠️ 5 rules did not come in/);
});

test('FIXED: rules list hi nahi + count ho to bhi invent number nahi', () => {
  const expected = {
    hi: '⚠️ नियम नहीं आए — फ़ाइल के नियम पढ़े नहीं जा सके। नियमों की सूची देखकर ज़रूरी नियम फिर बनाओ।',
    en: '⚠️ The rules did not come in — the rules in the file could not be read. Check the rules list and make any rules you still need again.',
    hinglish: '⚠️ Niyam nahi aaye — file ke niyam padhe nahi ja sake. Niyamon ki list dekhkar zaroori niyam phir banao.',
  };
  const warnings = [{ code: 'INVALID_RULE_DROPPED', path: 'rules', count: 7 }];
  for (const lang of LANGS) {
    assert.equal(formatRulesImportNotice(warnings, lang), expected[lang],
      `${lang}: imaandaar line, 7 invent nahi`);
  }
});

test('hostile warnings par throw nahi, galat count par aam line', () => {
  for (const count of [0, -1, 1.5, '3', NaN, Infinity, -0]) {
    const text = formatRulesImportNotice(
      [{ code: 'INVALID_RULE_DROPPED', path: 'rules[0]', count }], 'en');
    assert.match(text, /^⚠️ Some rules did not come in/, `count=${count}`);
    assert.deepEqual(text.match(/\d+/g), [String(MAX_RULES)]);
  }
  // Doosri jagah ka TRUNCATED rule-loss nahi hai — count ho tab bhi null.
  assert.equal(formatRulesImportNotice(
    [{ code: 'TRUNCATED', path: 'rules[0]', count: 3 }], 'en'), null);
  assert.equal(formatRulesImportNotice(
    [{ code: 'INVALID_RULE_DROPPED', path: Symbol('x'), count: 3 }], 'en')
    .startsWith('⚠️ Some rules'), true, 'Symbol path par throw nahi');
});

// ------------------------------------------------------------ round-trip
test('round-trip: chhoote ke baad export/import par count 0, notice null', () => {
  const r1 = imp(gameWith([null, rule(1), rule(1), ...rulesN(150, 2)]));
  assert.equal(r1.game.rules.length, MAX_RULES);
  // 1 kharab + 1 duplicate + 51 cap-bahar (151 alag sahi) = 53.
  assertNoticeCount(r1.warnings, 53, 'pehla import');
  const exported = exportGameJSON(r1.game);
  assert.equal(exported.ok, true);
  const r2 = importGameJSON(exported.text);
  assert.equal(r2.ok, true);
  assert.equal(countOf(r2.warnings), undefined, 'saaf file par count nahi');
  for (const lang of LANGS) {
    assert.equal(formatRulesImportNotice(r2.warnings, lang), null,
      `${lang}: dobara notice nahi`);
  }
});
