// Wave 35 Task 239: rules cap/import warning ki Hindi
// (Devanagari) + English + Hinglish copy jaanch.
// Wave 33-34 mein aaye warning: (1) editor cap par
// TOO_MANY_RULES, (2) import par rule chhootne ka notice.
// Mile copy bug (FIXED, neeche pin):
//   A. Notice kehta tha "बाकी गेम ठीक है" — jhooth ho sakta
//      tha, sanitiser naam saaf/anjaan key hataana jaisi aur
//      cheezein bhi gira sakta hai. Daava hata; notice ab sirf
//      rules ki baat karta hai.
//   B. Notice kitne rule chhoote ye nahi batata tha, duplicate
//      ko "खराब" kehta tha, aur kya karna hai ye gayab tha.
//      Ab transfer.js pehle rule-loss warning par sahi `count`
//      deta hai (warnings-baadh mein bhi), copy teenon kaaran
//      (kharab/dohra/seema) + action bolti hai, 1 par ekvachan.
//   C. Cap copy "बहुत ज़्यादा नियम हैं" cap par (=100) jhooth
//      tha aur seema number gayab tha. Ab teeno bhasha mein
//      100 likha hai, number MAX_RULES se bandha pin hai, aur
//      error-messages/validator dono table ek jaise hain.
//   D. rules hi list na ho to sankhya jaanna mumkin nahi —
//      wahan number invent nahi hota, alag imaandaar line hai.
// Real phone UNTESTED — fake-DOM boot sim + Node unit hai
// (doc: docs/RULES-WARNING-COPY-WAVE35.md). Users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEmptyGame, validateGame } from '../src/schema.js';
import { MAX_RULES } from '../src/rules.js';
import {
  importGameJSON, MAX_RULES as TRANSFER_MAX_RULES, MAX_SANITIZE_WARNINGS,
} from '../src/transfer.js';
import {
  ERROR_MESSAGES, formatErrors, formatRulesImportNotice,
} from '../src/error-messages.js';
import { VALIDATOR_MESSAGES } from '../src/validator.js';
import { boot } from '../src/app.js';

const LANGS = ['hi', 'en', 'hinglish'];
const DEVANAGARI = /[\u0900-\u097F]/;
const rule = (i) => ({
  id: `rule-${i}`,
  when: { event: 'keyCollected' },
  then: { action: 'addLife', n: 1 },
});
const rulesN = (n) => Array.from({ length: n }, (_, i) => rule(i + 1));
const gameWith = (rules) => {
  const g = createEmptyGame({ name: 'warning-copy' });
  g.rules = rules;
  return g;
};
const imp = (g) => importGameJSON(JSON.stringify(g));
const lossCount = (r) => r.warnings.find((w) =>
  Number.isSafeInteger(w.count))?.count;

// ---------------------------------------------------------- cap copy
test('cap copy teeno bhasha mein: seema number = MAX_RULES, action saaf', () => {
  assert.equal(MAX_RULES, 100, 'cap value pin (badle to copy bhi badlo)');
  assert.equal(TRANSFER_MAX_RULES, MAX_RULES, 'transfer/rules cap ek');
  const action = { hi: /हटाओ/, en: /remove/i, hinglish: /hatao/ };
  const what = { hi: /नियम/, en: /rules/, hinglish: /niyam/ };
  for (const lang of LANGS) {
    const text = ERROR_MESSAGES.TOO_MANY_RULES[lang];
    assert.deepEqual(text.match(/\d+/g), [String(MAX_RULES)],
      `${lang} copy mein sirf seema number: ${text}`);
    assert.match(text, action[lang], `${lang} action: ${text}`);
    assert.match(text, what[lang], `${lang} kya hatayein: ${text}`);
    assert.equal(formatErrors([{ code: 'TOO_MANY_RULES' }], lang),
      `⚠️ ${text}`, `${lang} status line roop`);
  }
  assert.match(ERROR_MESSAGES.TOO_MANY_RULES.hi, DEVANAGARI, 'hi Devanagari');
  for (const lang of ['en', 'hinglish']) {
    assert.doesNotMatch(ERROR_MESSAGES.TOO_MANY_RULES[lang], DEVANAGARI,
      `${lang} mein Devanagari nahi`);
  }
  const texts = LANGS.map((l) => ERROR_MESSAGES.TOO_MANY_RULES[l]);
  assert.equal(new Set(texts).size, 3, 'teeno copy alag');
  // Cap par jhootha purana daava gaya.
  assert.doesNotMatch(ERROR_MESSAGES.TOO_MANY_RULES.hi, /बहुत ज़्यादा नियम हैं/);
});

test('validator aur error-messages ki cap copy ek jaisi (drift nahi)', () => {
  assert.deepEqual(VALIDATOR_MESSAGES.TOO_MANY_RULES,
    ERROR_MESSAGES.TOO_MANY_RULES);
});

test('cap copy sach: 100 ok, 101 par wahi code jiska message dikhta hai', () => {
  assert.equal(validateGame(gameWith(rulesN(MAX_RULES))).ok, true);
  const over = validateGame(gameWith(rulesN(MAX_RULES + 1)));
  assert.deepEqual(over.errors.map((e) => e.code), ['TOO_MANY_RULES']);
});

// ------------------------------------------------------- notice copy
const NOTICE_3 = {
  hi: '⚠️ 3 नियम नहीं आए — खराब, दोहरे या 100 की सीमा से बाहर के नियम छूट जाते हैं। नियमों की सूची देखकर ज़रूरी नियम फिर बनाओ।',
  en: '⚠️ 3 rules did not come in — broken, duplicate, or over-the-100-limit rules are left out. Check the rules list and make any rules you still need again.',
  hinglish: '⚠️ 3 niyam nahi aaye — kharab, dohre ya 100 ki seema se bahar ke niyam chhoot jaate hain. Niyamon ki list dekhkar zaroori niyam phir banao.',
};
const NOTICE_1 = {
  hi: '⚠️ 1 नियम नहीं आया — खराब, दोहरा या 100 की सीमा से बाहर का नियम छूट जाता है। नियमों की सूची देखकर ज़रूरी नियम फिर बनाओ।',
  en: '⚠️ 1 rule did not come in — broken, duplicate, or over-the-100-limit rules are left out. Check the rules list and make any rules you still need again.',
  hinglish: '⚠️ 1 niyam nahi aaya — kharab, dohra ya 100 ki seema se bahar ka niyam chhoot jaata hai. Niyamon ki list dekhkar zaroori niyam phir banao.',
};

test('notice: 3 chhoote (kharab+dohra) exact teeno bhasha, count sahi', () => {
  // 2 kharab + 1 duplicate id + 2 sahi = 3 chhoote, 2 bache.
  const r = imp(gameWith([null, { id: 'x' }, rule(1), rule(1), rule(2)]));
  assert.equal(r.ok, true);
  assert.equal(r.game.rules.length, 2);
  assert.equal(lossCount(r), 3, 'warning count = asal chhoote');
  for (const lang of LANGS) {
    assert.equal(formatRulesImportNotice(r.warnings, lang), NOTICE_3[lang],
      `${lang} notice`);
  }
});

test('notice: 1 chhoota to ekvachan teeno bhasha mein', () => {
  const r = imp(gameWith([null, rule(1)]));
  assert.equal(lossCount(r), 1);
  for (const lang of LANGS) {
    assert.equal(formatRulesImportNotice(r.warnings, lang), NOTICE_1[lang],
      `${lang} ekvachan`);
  }
});

test('notice: cap se zyada — count = seema ke bahar wale, 100 bache', () => {
  const r = imp(gameWith(rulesN(MAX_RULES + 5)));
  assert.equal(r.game.rules.length, MAX_RULES);
  assert.equal(lossCount(r), 5);
  const trunc = r.warnings.find((w) =>
    w.code === 'TRUNCATED' && w.path === 'rules');
  assert.match(trunc.message, /truncated to 100; 5 rule\(s\) left out/,
    'andar ka warning message bhi count sach bole');
  for (const lang of LANGS) {
    const text = formatRulesImportNotice(r.warnings, lang);
    assert.deepEqual(text.match(/\d+/g), ['5', String(MAX_RULES)],
      `${lang} notice mein sirf count + seema number: ${text}`);
  }
});

test('notice: kharab pehle + cap baad mein — count dono jodkar', () => {
  // 2 kharab, phir 102 sahi: 100 bache, 2 seema-bahar = kul 4.
  const r = imp(gameWith([null, 'junk', ...rulesN(MAX_RULES + 2)]));
  assert.equal(r.game.rules.length, MAX_RULES);
  assert.equal(lossCount(r), 4);
  assert.match(formatRulesImportNotice(r.warnings, 'hi'), /^⚠️ 4 नियम नहीं आए/);
});

test('notice: warnings-baadh mein bhi count sahi, report bounded', () => {
  const flooded = gameWith(rulesN(MAX_RULES + 5));
  for (let i = 0; i < 150; i++) flooded[`junk${i}`] = i;
  const r = imp(flooded);
  assert.equal(r.game.rules.length, MAX_RULES);
  assert.ok(r.warnings.length <= MAX_SANITIZE_WARNINGS + 3,
    `warnings bounded: ${r.warnings.length}`);
  assert.equal(lossCount(r), 5, 'baadh ke baad bhi asal count');
  assert.match(formatRulesImportNotice(r.warnings, 'hinglish'),
    /^⚠️ 5 niyam nahi aaye/);
});

test('notice: rules list hi nahi — sankhya invent nahi, imaandaar line', () => {
  const expected = {
    hi: '⚠️ नियम नहीं आए — फ़ाइल के नियम पढ़े नहीं जा सके। नियमों की सूची देखकर ज़रूरी नियम फिर बनाओ।',
    en: '⚠️ The rules did not come in — the rules in the file could not be read. Check the rules list and make any rules you still need again.',
    hinglish: '⚠️ Niyam nahi aaye — file ke niyam padhe nahi ja sake. Niyamon ki list dekhkar zaroori niyam phir banao.',
  };
  for (const bad of ['junk', { a: rule(1) }, null, 42]) {
    const r = imp(gameWith(bad));
    assert.equal(r.ok, true, JSON.stringify(bad));
    assert.equal(lossCount(r), undefined, 'count invent nahi');
    for (const lang of LANGS) {
      assert.equal(formatRulesImportNotice(r.warnings, lang), expected[lang],
        `${lang} non-array notice`);
      assert.doesNotMatch(expected[lang], /\d/, 'koi number nahi');
    }
  }
});

test('notice: saaf import / doosre warning par null, hostile input par throw nahi', () => {
  const clean = imp(gameWith(rulesN(2)));
  assert.deepEqual(clean.warnings, []);
  for (const lang of LANGS) {
    assert.equal(formatRulesImportNotice(clean.warnings, lang), null);
  }
  assert.equal(formatRulesImportNotice(
    [{ code: 'STRIPPED_KEY', path: 'junk' }], 'hi'), null,
  'rules se alag warning par notice nahi');
  for (const bad of [null, undefined, 'x', 42, [null, 'x', {}]]) {
    assert.equal(formatRulesImportNotice(bad, 'hi'), null, JSON.stringify(bad));
  }
  // Bogus count par number invent nahi — aam line, sirf seema number.
  for (const count of [0, -1, 1.5, '3', NaN]) {
    const text = formatRulesImportNotice(
      [{ code: 'INVALID_RULE_DROPPED', path: 'rules[0]', count }], 'en');
    assert.match(text, /^⚠️ Some rules did not come in/);
    assert.deepEqual(text.match(/\d+/g), [String(MAX_RULES)]);
  }
  // Anjaan lang = Hindi (baaki copy jaisa).
  const r = imp(gameWith([null, rule(1)]));
  assert.equal(formatRulesImportNotice(r.warnings, 'xx'), NOTICE_1.hi);
  assert.equal(formatRulesImportNotice(r.warnings), NOTICE_1.hi);
});

test('jhootha daava gaya: "baaki game theek hai" kahin nahi', () => {
  const r = imp(gameWith([null, ...rulesN(MAX_RULES + 2)]));
  for (const lang of LANGS) {
    const text = formatRulesImportNotice(r.warnings, lang);
    assert.doesNotMatch(text, /बाकी गेम ठीक है|rest of the game is fine|baaki game theek hai/);
    assert.match(text, /फिर बनाओ|make any rules you still need again|phir banao/,
      `${lang} action maujood`);
  }
  assert.match(formatRulesImportNotice(r.warnings, 'hi'), DEVANAGARI);
  for (const lang of ['en', 'hinglish']) {
    assert.doesNotMatch(formatRulesImportNotice(r.warnings, lang), DEVANAGARI,
      `${lang} mein Devanagari nahi`);
  }
  // Source mein bhi purani line nahi bachi (comment mein itihaas
  // ke taur par "बाकी गेम ठीक है" ka zikr hai, woh copy nahi).
  const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /rest of the game is fine|baaki game theek hai/);
});

// ------------------------------------------------------------ UI boot
class El {
  constructor(id = '') {
    this.id = id; this.listeners = {}; this.children = []; this.style = {};
    this.dataset = {}; this.hidden = false; this.value = '';
    this.textContent = ''; this.innerHTML = ''; this.width = 1024; this.height = 448;
    this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
  }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  removeEventListener(t, f) {
    const a = this.listeners[t] ?? []; const i = a.indexOf(f);
    if (i >= 0) a.splice(i, 1);
  }
  setAttribute() {} getAttribute() { return null; }
  appendChild(c) { this.children.push(c); return c; }
  append(...c) { this.children.push(...c); }
  querySelectorAll() { return []; } querySelector() { return null; }
  getContext() {
    return new Proxy({}, { get: (o, k) => (k === 'canvas' ? this : () => {}), set: () => true });
  }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1024, height: 448 }; }
  setPointerCapture() {} focus() {} click() { this.fire('click', {}); }
  fire(t, ev) { for (const f of [...(this.listeners[t] ?? [])]) f(ev); }
}
function bootFake({ lang } = {}) {
  const els = new Map();
  const m = new Map(lang ? [['kheluma-lang', lang]] : []);
  const storage = {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
  const view = new El('view');
  Object.assign(view, {
    localStorage: storage,
    location: { hash: '', href: 'http://x/' }, navigator: {},
    prompt: () => null, confirm: () => true,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    requestAnimationFrame: () => 0,
  });
  const doc = new El('doc');
  Object.assign(doc, {
    defaultView: view, documentElement: new El('html'), body: new El('body'),
    getElementById(id) { if (!els.has(id)) els.set(id, new El(id)); return els.get(id); },
    createElement() { return new El(); },
    querySelectorAll: () => [], querySelector: () => null,
  });
  const realRaf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 0;
  try {
    const app = boot(doc);
    els.get('rule-when').value = 'keyCollected';
    els.get('rule-then').value = 'addLife';
    els.get('rule-then-params').querySelectorAll =
      () => [{ dataset: { ruleParam: 'n' }, value: '1' }];
    return { app, els };
  } finally {
    globalThis.requestAnimationFrame = realRaf;
  }
}
const settle = (ms = 40) => new Promise((r) => setTimeout(r, ms));
async function importViaUi(els, game) {
  const text = JSON.stringify(game);
  const input = els.get('import-file');
  input.files = [{ size: text.length, text: async () => text }];
  input.fire('change', {});
  await settle();
}

test('UI: import notice status mein count ke saath teeno bhasha mein', async () => {
  for (const lang of LANGS) {
    const { app, els } = bootFake({ lang });
    await settle();
    await importViaUi(els, gameWith([null, { id: 'x' }, rule(1), rule(1), rule(2)]));
    assert.equal(app.editor.game.rules.length, 2, lang);
    assert.equal(els.get('status').textContent, NOTICE_3[lang],
      `${lang} status notice`);
    // Saaf import par notice gayab.
    await importViaUi(els, gameWith(rulesN(2)));
    assert.notEqual(els.get('status').textContent, NOTICE_3[lang],
      `${lang} saaf = notice nahi`);
  }
});
