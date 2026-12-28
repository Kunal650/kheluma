// Wave 7 Task 85: rule delete/edit (NOVICE-AUDIT F11) — pure logic.
// Beech wala rule hatana, galat index, summary teeno bhasha, hostile data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  removeRule,
  replaceRule,
  ruleSummary,
  ruleDeleteLabels,
  ruleDeleteConfirmText,
  RULE_DELETE_LABELS,
} from '../src/rule-delete.js';
import { ruleSentence, validateRules } from '../src/rules.js';

const ruleA = () => ({ id: 'rule-1', when: { event: 'coinCollected', count: 3 }, then: { action: 'addLife', n: 1 } });
const ruleB = () => ({ id: 'rule-2', when: { event: 'keyCollected' }, then: { action: 'openDoor', doorId: 'door-1' } });
const ruleC = () => ({ id: 'rule-3', when: { event: 'gameStart' }, then: { action: 'showText', textHi: 'शाबाश!', textEn: 'Well done!' } });
const game3 = () => ({ name: 'test', rules: [ruleA(), ruleB(), ruleC()] });

// --- removeRule: beech wala, kinare wale, order ---

test('beech wala rule hat-ta hai, baaki order bana rehta hai', () => {
  const game = game3();
  const before = game.rules;
  const res = removeRule(game, 1);
  assert.equal(res.ok, true);
  assert.deepEqual(res.errors, []);
  assert.equal(res.removed.id, 'rule-2');
  assert.deepEqual(game.rules.map((r) => r.id), ['rule-1', 'rule-3']);
  // Purani array chhui nahi gayi (nayi array lagi hai).
  assert.equal(before.length, 3);
  assert.notEqual(game.rules, before);
  assert.equal(validateRules(game.rules).ok, true);
});

test('pehla aur aakhri rule bhi hat-ta hai; aakhri bacha rule hatane par khaali list', () => {
  const game = game3();
  assert.equal(removeRule(game, 0).removed.id, 'rule-1');
  assert.equal(removeRule(game, 1).removed.id, 'rule-3');
  assert.deepEqual(game.rules.map((r) => r.id), ['rule-2']);
  assert.equal(removeRule(game, 0).ok, true);
  assert.deepEqual(game.rules, []);
  // Khaali list par hatana galti hai, throw nahi.
  const res = removeRule(game, 0);
  assert.equal(res.ok, false);
  assert.equal(res.errors[0].code, 'INDEX_OUT_OF_RANGE');
});

test('toota/galat rule bhi hat sakta hai (validation delete ko nahi rokta)', () => {
  const game = { rules: [ruleA(), { id: 'bad', when: { event: 'nope' }, then: { action: 'winGame' } }, null] };
  assert.equal(removeRule(game, 1).ok, true);
  assert.equal(removeRule(game, 1).ok, true); // null wala
  assert.deepEqual(game.rules.map((r) => r.id), ['rule-1']);
});

// --- removeRule: galat index / galat game, kabhi throw nahi ---

test('galat index: game nahi badalta, error code milta hai', () => {
  for (const index of [-1, 3, 99, 1.5, NaN, Infinity, '1', null, undefined, {}, []]) {
    const game = game3();
    const res = removeRule(game, index);
    assert.equal(res.ok, false, `index=${String(index)}`);
    assert.equal(res.removed, undefined);
    assert.ok(res.errors.length >= 1);
    assert.match(res.errors[0].code, /BAD_INDEX|INDEX_OUT_OF_RANGE/);
    assert.deepEqual(game.rules.map((r) => r.id), ['rule-1', 'rule-2', 'rule-3']);
  }
});

test('galat game/rules: kabhi throw nahi', () => {
  for (const game of [null, undefined, 42, 'game', [], {}, { rules: null },
    { rules: 'nope' }, { rules: { length: 1 } }]) {
    const res = removeRule(game, 0);
    assert.equal(res.ok, false);
    assert.ok(res.errors[0].code);
  }
});

test('hostile: frozen game, throwing getter — throw nahi, game vaisa hi', () => {
  const frozen = Object.freeze(game3());
  const res = removeRule(frozen, 0);
  assert.equal(res.ok, false);
  assert.equal(frozen.rules.length, 3);

  const evil = {};
  Object.defineProperty(evil, 'rules', { get() { throw new Error('boom'); } });
  assert.equal(removeRule(evil, 0).ok, false);
  assert.equal(replaceRule(evil, 0, ruleA()).ok, false);
});

// --- ruleSummary: teeno bhasha, reuse, fallback ---

test('summary teeno bhasha mein जब…तो… wali ek line hai', () => {
  const rule = ruleA();
  const hi = ruleSummary(rule, 'hi');
  assert.match(hi, /^जब सिक्का मिले/);
  assert.match(hi, /तो 1 जान मिले$/);
  assert.ok(!hi.includes('\n'));

  const en = ruleSummary(rule, 'en');
  assert.match(en, /^When a coin is collected/);
  // Wave 38 Task 254: 1 par ekvachan "life" (pehle "1 lives" tha).
  assert.match(en, /add 1 life$/);

  const hinglish = ruleSummary(rule, 'hinglish');
  assert.match(hinglish, /^Jab sikka mile/);
  assert.match(hinglish, /toh 1 jaan mile$/);

  // Default + unknown lang = Hindi (Hindi-first).
  assert.equal(ruleSummary(rule), hi);
  assert.equal(ruleSummary(rule, 'fr'), hi);
  assert.equal(ruleSummary(rule, null), hi);
});

test('summary rules.js ke ruleSentence ko reuse karta hai (duplicate nahi)', () => {
  for (const lang of ['hi', 'en', 'hinglish']) {
    assert.equal(ruleSummary(ruleB(), lang), ruleSentence(ruleB(), lang));
    assert.equal(ruleSummary(ruleC(), lang), ruleSentence(ruleC(), lang));
  }
  const src = readFileSync(new URL('../src/rule-delete.js', import.meta.url), 'utf8');
  assert.match(src, /from '\.\/rules\.js'/);
  assert.match(src, /ruleSentence\(rule, lang\)/);
});

test('summary: toota/hostile rule par khaali line nahi, fallback milta hai', () => {
  assert.equal(ruleSummary(null), 'नियम (समझ नहीं आया)');
  assert.equal(ruleSummary(undefined, 'en'), 'Rule (not understood)');
  assert.equal(ruleSummary('rule', 'hinglish'), 'Niyam (samajh nahi aaya)');
  assert.equal(
    ruleSummary({ id: 'rule-9', when: { event: 'nope' }, then: { action: 'winGame' } }),
    'नियम (समझ नहीं आया) (rule-9)',
  );
  // Hostile id fallback mein nahi ghusta.
  const evilId = { id: '<script>alert(1)</script>', when: {}, then: {} };
  assert.equal(ruleSummary(evilId), 'नियम (समझ नहीं आया)');
  // Hostile getter / toString bhi throw nahi karte.
  const evil = {};
  Object.defineProperty(evil, 'when', { get() { throw new Error('boom'); } });
  assert.equal(ruleSummary(evil), 'नियम (समझ नहीं आया)');
  const evilText = {
    id: 'rule-1',
    when: { event: 'gameStart' },
    then: { action: 'showText', textHi: { toString() { throw new Error('boom'); } } },
  };
  assert.equal(typeof ruleSummary(evilText), 'string');
  // Bahut lamba sandesh ek chhoti line mein kat jaata hai.
  const long = { id: 'r', when: { event: 'gameStart' }, then: { action: 'showText', textHi: 'अ'.repeat(5000) } };
  const summary = ruleSummary(long);
  assert.ok(summary.length <= 320);
  assert.ok(summary.endsWith('…'));
});

// --- Labels + confirm text ---

test('RULE_DELETE_LABELS: हटाओ, confirm, नियम हट गया — teeno bhasha', () => {
  assert.equal(RULE_DELETE_LABELS.hi.remove, 'हटाओ');
  assert.equal(RULE_DELETE_LABELS.hi.removed, 'नियम हट गया');
  assert.ok(RULE_DELETE_LABELS.hi.confirm.length > 0);
  for (const lang of ['hi', 'en', 'hinglish']) {
    for (const key of ['remove', 'removeAria', 'edit', 'editAria', 'confirm', 'removed', 'replaced', 'unknownRule']) {
      assert.equal(typeof RULE_DELETE_LABELS[lang][key], 'string', `${lang}.${key}`);
      assert.ok(RULE_DELETE_LABELS[lang][key].length > 0, `${lang}.${key}`);
    }
  }
  assert.equal(ruleDeleteLabels('en').remove, 'Remove');
  assert.equal(ruleDeleteLabels('hinglish').removed, 'Niyam hat gaya');
  assert.equal(ruleDeleteLabels('??').remove, 'हटाओ'); // unknown -> Hindi
});

test('confirm text mein sawaal + summary dono hain', () => {
  const text = ruleDeleteConfirmText(ruleB(), 'hi');
  assert.match(text, /^ये नियम हटाऊँ\?\nजब चाबी मिले तो दरवाज़ा खुले \(door-1\)$/);
  assert.match(ruleDeleteConfirmText(null, 'en'), /^Remove this rule\?\nRule \(not understood\)$/);
});

// --- replaceRule (edit) ---

test('replaceRule: beech wala badalta hai, id bana rehta hai, order wahi', () => {
  const game = game3();
  const res = replaceRule(game, 1, {
    when: { event: 'switchPressed', switchId: 'switch-1' },
    then: { action: 'addScore', n: 10 },
  });
  assert.equal(res.ok, true);
  assert.equal(res.replaced.id, 'rule-2');
  assert.equal(res.rule.id, 'rule-2'); // id na diya -> purana id
  assert.deepEqual(game.rules.map((r) => r.id), ['rule-1', 'rule-2', 'rule-3']);
  assert.equal(game.rules[1].then.action, 'addScore');
  assert.equal(validateRules(game.rules).ok, true);
  // Store hua rule caller ke object ki copy hai.
  const draft = { when: { event: 'gameStart' }, then: { action: 'winGame' } };
  replaceRule(game, 0, draft);
  draft.then.action = 'loseGame';
  assert.equal(game.rules[0].then.action, 'winGame');
});

test('replaceRule: naya id chalega, takraata id nahi', () => {
  const game = game3();
  assert.equal(replaceRule(game, 0, { ...ruleA(), id: 'mera-rule' }).ok, true);
  assert.equal(game.rules[0].id, 'mera-rule');
  const dup = replaceRule(game, 0, { ...ruleA(), id: 'rule-2' });
  assert.equal(dup.ok, false);
  assert.equal(dup.errors[0].code, 'DUPLICATE_ID');
  assert.equal(game.rules[0].id, 'mera-rule'); // galti par game nahi badla
});

test('replaceRule: galat naya rule validation se rukta hai, game nahi badalta', () => {
  const game = game3();
  const cases = [
    { when: { event: 'nope' }, then: { action: 'winGame' } }, // UNKNOWN_EVENT
    { when: { event: 'gameStart' }, then: { action: 'addScore', n: 99999 } }, // BAD_PARAM
    { when: { event: 'gameStart' }, then: { action: 'openDoor' } }, // MISSING_PARAM
    { when: { event: 'gameStart' }, then: { action: 'winGame' }, extra: 1 }, // UNKNOWN_KEY
    null, 'rule', 42, [],
  ];
  for (const bad of cases) {
    const res = replaceRule(game, 1, bad);
    assert.equal(res.ok, false, JSON.stringify(bad));
    assert.ok(res.errors.length >= 1);
    assert.deepEqual(game.rules.map((r) => r.id), ['rule-1', 'rule-2', 'rule-3']);
    assert.equal(game.rules[1].then.action, 'openDoor');
  }
  // Error path asal index dikhata hai.
  const res = replaceRule(game, 2, { when: { event: 'nope' }, then: { action: 'winGame' } });
  assert.equal(res.errors[0].path, 'rules[2].when.event');
});

test('replaceRule: hostile naya rule (__proto__/script) rukta hai', () => {
  const game = game3();
  const proto = JSON.parse('{"__proto__":{"polluted":true},"when":{"event":"gameStart"},"then":{"action":"winGame"}}');
  const res = replaceRule(game, 0, proto);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.code === 'FORBIDDEN_KEY'));
  assert.equal({}.polluted, undefined);

  const script = {
    when: { event: 'gameStart' },
    then: { action: 'showText', textHi: '<script>alert(1)</script>' },
  };
  assert.equal(replaceRule(game, 0, script).ok, false);
  assert.deepEqual(game.rules.map((r) => r.id), ['rule-1', 'rule-2', 'rule-3']);
});

test('replaceRule: baaki rules mein purani galti ho to bhi ek rule theek ho sakta hai', () => {
  const game = { rules: [{ id: 'bad', when: { event: 'nope' }, then: { action: 'winGame' } }, ruleB()] };
  const res = replaceRule(game, 1, { when: { event: 'gameStart' }, then: { action: 'winGame' } });
  assert.equal(res.ok, true);
  assert.equal(game.rules[1].id, 'rule-2');
});

test('replaceRule: galat index/game par throw nahi', () => {
  for (const index of [-1, 3, 0.5, '0', null]) {
    const game = game3();
    assert.equal(replaceRule(game, index, ruleA()).ok, false);
    assert.equal(game.rules.length, 3);
  }
  assert.equal(replaceRule(null, 0, ruleA()).ok, false);
  assert.equal(replaceRule(Object.freeze(game3()), 0, ruleA()).ok, false);
});

// --- Module safai: pure, no DOM ---

test('module pure hai: DOM/global nahi chhuta', () => {
  const src = readFileSync(new URL('../src/rule-delete.js', import.meta.url), 'utf8')
    .split('\n').filter((line) => !line.trimStart().startsWith('//')).join('\n');
  assert.doesNotMatch(src, /\b(document|window|localStorage|navigator|confirm|alert)\s*[.(]/);
  assert.doesNotMatch(src, /\beval\s*\(|new Function/);
});
