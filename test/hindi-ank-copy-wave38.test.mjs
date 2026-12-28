// Wave 38 Task 254: poori app ki ank/sankhya wali Hindi copy.
// Wave 37 ne rules warning count pin kiya tha; yahan dayra poori
// app hai: Devanagari ank (०-९) vs Latin ank (0-9) sangati,
// ekvachan/bahuvachan har count wali string mein, badi sankhya
// format (1000/1,000), pratishat, samay (minute/second), aur
// score/coin/lives HUD.
//
// Asal bug mila aur fix hua (src/rules.js): count=1 par rule
// vaakya "1 enemies are stomped / add 1 points / add 1 lives /
// below 1 seconds" aur Hindi "1 दुश्मन दबे हों / 1 अंक मिलें /
// सिक्के 1 … हों" bolta tha, aur addLife mein 2+ par "जान मिले"
// ekvachan reh jaata tha. Baaki jagah (HUD, samay, share lambai,
// cap copy) sahi nikli aur yahan pin hai.
//
// Real phone UNTESTED — Node unit + source sweep hai
// (doc: docs/HINDI-ANK-COPY-WAVE38.md). Users 0, revenue ₹0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { STRINGS } from '../src/strings.js';
import { ERROR_MESSAGES } from '../src/error-messages.js';
import { VALIDATOR_MESSAGES } from '../src/validator.js';
import { FEEDBACK_LABELS } from '../src/feedback.js';
import { ruleSentence } from '../src/rules.js';
import { hudText } from '../src/sim.js';
import { formatSavedTime } from '../src/save-indicator.js';
import { shareLinkLengthWarning } from '../src/share.js';
import { ONBOARDING_LABELS } from '../src/onboarding.js';
import { TUTORIAL_PROGRESS_LABELS } from '../src/tutorial-progress.js';
import { evaluateGate } from '../src/scorecard-tally.js';

const LANGS = ['hi', 'en', 'hinglish'];
const DEVANAGARI_DIGIT = /[\u0966-\u096F]/; // ०-९
const root = new URL('../', import.meta.url);
const digitsOf = (text) => String(text).match(/\d+(?:\.\d+)?/g) ?? [];

// ------------------------------------------------ ank sangati
test('Devanagari ank (०-९) poori app mein kahin nahi — ank hamesha Latin', () => {
  const files = readdirSync(new URL('src/', root))
    .filter((f) => f.endsWith('.js'))
    .map((f) => `src/${f}`);
  files.push('index.html');
  assert.ok(files.length > 40, 'sweep asal mein poori app par chala');
  for (const file of files) {
    const text = readFileSync(new URL(file, root), 'utf8');
    assert.doesNotMatch(text, DEVANAGARI_DIGIT,
      `${file} mein Devanagari ank — ghar ka dhang Latin ank hai`);
  }
});

test('teeno bhasha mein har copy ki sankhya ek jaisee (koi bhasha alag number nahi bolti)', () => {
  // lang -> key -> string wali table (STRINGS, FEEDBACK_LABELS)
  for (const [name, table] of [['STRINGS', STRINGS], ['FEEDBACK_LABELS', FEEDBACK_LABELS]]) {
    for (const key of Object.keys(table.hi)) {
      const per = LANGS.map((l) => digitsOf(table[l][key]).join(','));
      assert.equal(new Set(per).size, 1,
        `${name}.${key}: hi/en/hinglish sankhya alag — ${per.join(' | ')}`);
    }
  }
  // key -> {hi,en,hinglish} wali table (error/validator)
  for (const [name, table] of [
    ['ERROR_MESSAGES', ERROR_MESSAGES],
    ['VALIDATOR_MESSAGES', VALIDATOR_MESSAGES],
  ]) {
    for (const [key, value] of Object.entries(table)) {
      const per = LANGS.map((l) => digitsOf(value[l]).join(','));
      assert.equal(new Set(per).size, 1,
        `${name}.${key}: hi/en/hinglish sankhya alag — ${per.join(' | ')}`);
    }
  }
});

test('badi sankhya bina comma (2000/100000) — sirf board ka 100,000 apvaad', () => {
  // Board coordinator ki sach-report hai, is task mein nahi chhui;
  // uska "Ledger N/100,000" roop hi ekmatra comma wali sankhya hai.
  assert.match(STRINGS.hi.board, /Ledger \d+\/100,000/);
  const tables = [STRINGS, FEEDBACK_LABELS];
  for (const table of tables) {
    for (const lang of LANGS) {
      for (const [key, value] of Object.entries(table[lang])) {
        if (key === 'board') continue;
        assert.doesNotMatch(value, /\d,\d{3}/,
          `${lang}.${key} mein comma wali sankhya: ${value}`);
      }
    }
  }
  for (const table of [ERROR_MESSAGES, VALIDATOR_MESSAGES]) {
    for (const [key, value] of Object.entries(table)) {
      for (const lang of LANGS) {
        assert.doesNotMatch(value[lang], /\d,\d{3}/,
          `${key}.${lang} mein comma wali sankhya: ${value[lang]}`);
      }
    }
  }
  // Cap copy asal number ke saath, bina comma, teeno bhasha.
  assert.match(ERROR_MESSAGES.TOO_MANY_ENTITIES.hi, /2000 चीज़ें/);
  assert.match(ERROR_MESSAGES.TOO_MANY_ENTITIES.en, /2000 things/);
  assert.match(ERROR_MESSAGES.TOO_MANY_RULES.hi, /100 नियम/);
  assert.match(ERROR_MESSAGES.BAD_SIZE.hi, /4 से 256/);
});

// ------------------------------------------------ rules ekvachan/bahuvachan
const rule = (when, then) => ({ id: 'r', when, then });

test('rule vaakya count=1: ekvachan teeno bhasha (Wave 38 fix)', () => {
  const enemy = rule({ event: 'enemyStomped', count: 1 }, { action: 'addScore', n: 1 });
  assert.equal(ruleSentence(enemy, 'hi'),
    'जब दुश्मन दबे, अगर कुल 1 दुश्मन दबा हो, तो 1 अंक मिले');
  assert.equal(ruleSentence(enemy, 'en'),
    'When an enemy is stomped, if 1 enemy is stomped in total, add 1 point');
  assert.equal(ruleSentence(enemy, 'hinglish'),
    'Jab dushman dabe, agar kul 1 dushman daba ho, toh 1 ank mile');

  const timer = rule({ event: 'timerBelow', seconds: 1 }, { action: 'addLife', n: 1 });
  assert.equal(ruleSentence(timer, 'hi'),
    'जब समय 1 सेकंड से कम बचे तो 1 जान मिले');
  assert.equal(ruleSentence(timer, 'en'),
    'When time left drops below 1 second, add 1 life');
  assert.equal(ruleSentence(timer, 'hinglish'),
    'Jab samay 1 second se kam bache toh 1 jaan mile');

  const coin = rule({ event: 'coinCollected', count: 1 }, { action: 'addLife', n: 1 });
  assert.equal(ruleSentence(coin, 'hi'),
    'जब सिक्का मिले, अगर सिक्का 1 या ज़्यादा हो, तो 1 जान मिले');
  assert.equal(ruleSentence(coin, 'hinglish'),
    'Jab sikka mile, agar sikka 1 ya zyada ho, toh 1 jaan mile');
  // English mein "coins reach 1" samanya bahuvachan sahi hai.
  assert.match(ruleSentence(coin, 'en'), /if coins reach 1 or more, add 1 life/);
});

test('rule vaakya count>1: bahuvachan, purana roop waise ka waisa', () => {
  const coin = rule({ event: 'coinCollected', count: 5 }, { action: 'addScore', n: 50 });
  assert.equal(ruleSentence(coin, 'hi'),
    'जब सिक्का मिले, अगर सिक्के 5 या ज़्यादा हों, तो 50 अंक मिलें');
  assert.equal(ruleSentence(coin, 'en'),
    'When a coin is collected, if coins reach 5 or more, add 50 points');

  // addLife 2+ par kriya bahuvachan (pehle "जान मिले" reh jaata tha).
  for (const n of [2, 5]) {
    const life = rule({ event: 'keyCollected' }, { action: 'addLife', n });
    assert.match(ruleSentence(life, 'hi'), new RegExp(`तो ${n} जान मिलें$`));
    assert.match(ruleSentence(life, 'hinglish'), new RegExp(`toh ${n} jaan milen$`));
    assert.match(ruleSentence(life, 'en'), new RegExp(`add ${n} lives$`));
  }
  const enemy = rule({ event: 'enemyStomped', count: 3 }, { action: 'winGame' });
  assert.match(ruleSentence(enemy, 'hi'), /अगर कुल 3 दुश्मन दबे हों/);
  assert.match(ruleSentence(enemy, 'en'), /if 3 enemies are stomped in total/);
  const timer = rule({ event: 'timerBelow', seconds: 10 }, { action: 'loseGame' });
  assert.match(ruleSentence(timer, 'hi'), /समय 10 सेकंड से कम बचे/);
  assert.match(ruleSentence(timer, 'en'), /below 10 seconds/);
});

test('rule vaakya badi sankhya: 100000/1000 bina comma, Latin ank', () => {
  const big = rule({ event: 'scoreAtLeast', n: 100000 }, { action: 'addScore', n: 1000 });
  for (const lang of LANGS) {
    const s = ruleSentence(big, lang);
    assert.match(s, /100000/);
    assert.match(s, /1000/);
    assert.doesNotMatch(s, /\d,\d{3}/, `${lang} mein comma: ${s}`);
    assert.doesNotMatch(s, DEVANAGARI_DIGIT);
  }
});

// ------------------------------------------------ HUD score/coin/lives/samaya
test('HUD label:value roop — 0/1/badi sankhya, ank Latin, comma nahi', () => {
  const state = (score, lives, timeLeft) => ({
    score, lives, timeLeft, game: { settings: {} },
  });
  // Label (सिक्के/Coins) naam hai, count-vaakya nahi — 1 par bhi wahi.
  assert.equal(hudText(state(1, 1, 1)), 'सिक्के: 1 · ❤️ 1 · ⏱ 1');
  assert.equal(hudText(state(0, 0, 0)), 'सिक्के: 0 · ❤️ 0 · ⏱ 0');
  assert.equal(hudText(state(100000, 99, 3600)),
    'सिक्के: 100000 · ❤️ 99 · ⏱ 3600');
  // Samay second mein, upar ki ore poora (59.2 -> 60), unit nishaan se.
  assert.equal(hudText(state(2, 3, 59.2)), 'सिक्के: 2 · ❤️ 3 · ⏱ 60');
  assert.doesNotMatch(hudText(state(100000, 1, 1)), DEVANAGARI_DIGIT);
});

// ------------------------------------------------ samay minute/second
test('save samay: 1/59 minute teeno bhasha, aparivartit shabd sahi', () => {
  const now = 1_000_000_000_000;
  assert.equal(formatSavedTime(now - 60_000, 'hi', now), '1 मिनट पहले');
  assert.equal(formatSavedTime(now - 59 * 60_000, 'hi', now), '59 मिनट पहले');
  assert.equal(formatSavedTime(now - 60_000, 'en', now), '1 min ago');
  assert.equal(formatSavedTime(now - 59 * 60_000, 'en', now), '59 min ago');
  assert.equal(formatSavedTime(now - 60_000, 'hinglish', now), '1 minute pehle');
  assert.equal(formatSavedTime(now - 59 * 60_000, 'hinglish', now), '59 minute pehle');
  // 60 second se kam: sankhya hi nahi, "abhi-abhi" — 0 minute kabhi nahi.
  assert.equal(formatSavedTime(now - 30_000, 'hi', now), 'अभी-अभी');
  assert.equal(formatSavedTime(now - 30_000, 'en', now), 'just now');
});

// ------------------------------------------------ share lambai count
test('share lambai warning: asal chars, bina comma, bahuvachan sahi jagah', () => {
  const long = shareLinkLengthWarning('x'.repeat(10_000));
  assert.equal(long.level, 'long');
  assert.match(long.hi, /\(10000 अक्षर\)/);
  assert.match(long.en, /\(10000 chars\)/);
  assert.match(long.hinglish, /\(10000 akshar\)/);
  const qr = shareLinkLengthWarning('x'.repeat(3_000));
  assert.equal(qr.level, 'qr');
  assert.match(qr.hi, /\(3000 अक्षर\)/);
  for (const w of [long, qr]) {
    for (const lang of LANGS) {
      assert.doesNotMatch(w[lang], /\d,\d{3}|[\u0966-\u096F]/);
    }
  }
});

// ------------------------------------------------ kadam/pragati count
test('kadam aur guide pragati: count sahi jagah teeno bhasha', () => {
  assert.equal(ONBOARDING_LABELS.hi.stepOf(1, 6), 'कदम 1 / 6');
  assert.equal(ONBOARDING_LABELS.en.stepOf(1, 6), 'Step 1 of 6');
  assert.equal(ONBOARDING_LABELS.hinglish.stepOf(6, 6), 'Kadam 6 / 6');
  assert.match(TUTORIAL_PROGRESS_LABELS.hi.progress(0, 3), /0\/3 पूरे हुए/);
  assert.match(TUTORIAL_PROGRESS_LABELS.hi.progress(3, 3), /3\/3 पूरे हुए/);
  assert.match(TUTORIAL_PROGRESS_LABELS.en.progress(1, 3), /1\/3 completed/);
  assert.match(TUTORIAL_PROGRESS_LABELS.hinglish.progress(1, 3), /1\/3 poora hua/); // Wave 39: ekvachan
});

// ------------------------------------------------ pratishat
test('pratishat sirf bar ke liye hai — user copy mein % wala daava nahi', () => {
  // Scorecard percent bar-width hai (100 par cap), asal count
  // kabhi cap nahi hota — sankhya invent/cap karke nahi dikhti.
  const over = evaluateGate({ tried: 25, published: 7, shared: 3, returned: 2, paid: 1 });
  const tried = over.criteria.find((c) => c.key === 'tried');
  assert.equal(tried.actual, 25);
  assert.equal(tried.percent, 100);
  const half = evaluateGate({ tried: 5 });
  assert.equal(half.criteria.find((c) => c.key === 'tried').percent, 50);
  // Khelne/banane wali copy mein pratishat ka koi number-daava nahi.
  for (const table of [STRINGS, FEEDBACK_LABELS]) {
    for (const lang of LANGS) {
      for (const [key, value] of Object.entries(table[lang])) {
        assert.doesNotMatch(value, /\d\s*%|प्रतिशत|percent/i,
          `${lang}.${key} mein pratishat daava: ${value}`);
      }
    }
  }
});

// ------------------------------------------------ placeholder leak
test('count wali asal stringon mein placeholder/NaN/undefined leak nahi', () => {
  const samples = [
    ruleSentence(rule({ event: 'enemyStomped', count: 1 }, { action: 'addScore', n: 1 }), 'hi'),
    ruleSentence(rule({ event: 'timerBelow', seconds: 1 }, { action: 'addLife', n: 2 }), 'en'),
    hudText({ score: 1, lives: 1, timeLeft: 1, game: { settings: {} } }),
    shareLinkLengthWarning('x'.repeat(10_000)).hi,
    ONBOARDING_LABELS.hi.stepOf(1, 6),
    TUTORIAL_PROGRESS_LABELS.hi.progress(1, 3),
  ];
  for (const s of samples) {
    assert.doesNotMatch(s, /\{count\}|\{n\}|\{seconds\}|%s|undefined|NaN|\[object/);
    assert.doesNotMatch(s, / {2}/, `dohri space: ${s}`);
  }
});
