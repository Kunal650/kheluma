// Wave 29 Task 209: Hindi copy guard — har tri/triTable label table
// (sirf strings.js nahi, saare src modules) teeno bhashaon mein poori
// aur ek-jaisi rahe: keys barabar, placeholder match, khaali string
// nahi, Hindi mein Devanagari, en/hinglish mein Devanagari nahi
// (allowlist ke saath), Hindi string mein bekaar Latin angrezi nahi,
// hinglish ki canonical spelling (me, mein nahi).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const MODULES = [
  'backup-reminder', 'draft-recovery', 'editor-keys', 'erase-entity',
  'error-messages', 'feedback', 'help-overlay', 'landing', 'new-game',
  'onboarding', 'palette-visibility', 'pan-mode', 'pilot-backup', 'pwa',
  'remix', 'rule-delete', 'save-indicator', 'share-card', 'share-notice',
  'share', 'signboard', 'storage', 'strings', 'tab-conflict', 'templates',
  'tutorial-progress', 'validator', 'win-share-prompt', 'zoom',
];
const LANGS = ['hi', 'en', 'hinglish'];
const DEVANAGARI = /[\u0900-\u097F]/;

// Jaan-boojh kar chhode gaye apvaad (docs/HINDI-COPY-AUDIT-WAVE29.md):
// descriptor/board/language-naam teeno bhashaon mein ek jaise hain;
// palette hint asal Hindi button ka naam quote karta hai; save idle
// khaali hai kyunki wahan kuch dikhana hi nahi hai.
const HI_NO_DEVANAGARI_OK = new Set([
  'STRINGS.descriptor', 'STRINGS.board', 'STRINGS.langEn',
  'STRINGS.langHinglish', 'LANDING_STRINGS.subtitle', 'SAVE_TEXTS.idle',
]);
const EN_DEVANAGARI_OK = new Set(['STRINGS.langHi', 'PALETTE_HINTS.hidden']);
const EMPTY_OK = new Set(['SAVE_TEXTS.idle']);
// Hindi string mein chal sakne wale Latin shabd: takneeki naam,
// descriptor/board ke shabd, aur gloss ke saath sikhaaya gaya expiry.
const LATIN_OK = new Set([
  'JSON', 'HTML', 'QR', 'WhatsApp', 'Space', 'Kheluma', 'localStorage',
  'expiry', 'make', 'games', 'your', 'browser', 'Users', 'Revenue',
  'Cost', 'Ledger', 'English', 'Hinglish', 'Roman', 'Hindi',
]);

const entries = []; // { where, hi, en, hinglish } — value string ya function
const tables = []; // { where, keys: { hi, en, hinglish } }

function walk(value, where, seen) {
  if (!value || typeof value !== 'object' || seen.has(value)) return;
  seen.add(value);
  const keys = Object.keys(value);
  if (keys.length > 0 && keys.every((k) => LANGS.includes(k)) && keys.includes('hi')) {
    if (typeof value.hi === 'string' || typeof value.hi === 'function') {
      entries.push({ where, ...value });
    } else {
      tables.push({
        where,
        keys: Object.fromEntries(LANGS.map((l) => [l, Object.keys(value[l] ?? {}).sort()])),
      });
      for (const key of Object.keys(value.hi ?? {})) {
        entries.push({
          where: `${where}.${key}`,
          hi: value.hi[key], en: value.en?.[key], hinglish: value.hinglish?.[key],
        });
      }
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, i) => walk(item, `${where}[${i}]`, seen));
    return;
  }
  for (const [key, item] of Object.entries(value)) walk(item, `${where}.${key}`, seen);
}

for (const name of MODULES) {
  const mod = await import(`../src/${name}.js`);
  const seen = new Set();
  for (const [key, value] of Object.entries(mod)) walk(value, key, seen);
}

const placeholders = (s) =>
  [...String(s).matchAll(/\{(\w+)\}|%[sd]/g)].map((m) => m[0]).sort();

test('guard coverage: saare label modules se 400+ tri entries mili', () => {
  assert.ok(entries.length >= 400, `entries ${entries.length}`);
  assert.ok(tables.length >= 20, `tables ${tables.length}`);
});

test('teeno bhashaon mein keys barabar, koi key gayab nahi', () => {
  for (const { where, keys } of tables) {
    assert.deepEqual(keys.en, keys.hi, `${where} en keys`);
    assert.deepEqual(keys.hinglish, keys.hi, `${where} hinglish keys`);
  }
  for (const entry of entries) {
    for (const lang of LANGS) {
      assert.ok(
        typeof entry[lang] === 'string' || typeof entry[lang] === 'function',
        `${entry.where}.${lang} missing`,
      );
    }
  }
});

test('koi khaali string nahi (idle apvaad ke saath)', () => {
  for (const entry of entries) {
    if (EMPTY_OK.has(entry.where)) continue;
    for (const lang of LANGS) {
      if (typeof entry[lang] === 'string') {
        assert.ok(entry[lang].trim().length > 0, `${entry.where}.${lang} empty`);
        assert.doesNotMatch(entry[lang], /undefined|TODO|Lorem/i, `${entry.where}.${lang}`);
      }
    }
  }
});

test('placeholder {name} teeno bhashaon mein match', () => {
  for (const entry of entries) {
    if (typeof entry.hi !== 'string') continue;
    assert.deepEqual(placeholders(entry.en), placeholders(entry.hi), `${entry.where} en`);
    assert.deepEqual(placeholders(entry.hinglish), placeholders(entry.hi), `${entry.where} hinglish`);
  }
});

test('function labels: arity barabar, sample teeno mein dikhe, bhasha sahi', () => {
  const fns = entries.filter((e) => typeof e.hi === 'function');
  assert.ok(fns.length >= 5, `function labels ${fns.length}`);
  for (const entry of fns) {
    for (const lang of LANGS) {
      assert.equal(typeof entry[lang], 'function', `${entry.where}.${lang} type`);
      assert.equal(entry[lang].length, entry.hi.length, `${entry.where}.${lang} arity`);
      const out = entry[lang]('ZZZNAME', 7);
      assert.equal(typeof out, 'string', `${entry.where}.${lang} output`);
      assert.ok(out.includes('ZZZNAME') || out.includes('7'), `${entry.where}.${lang} sample: ${out}`);
      if (lang === 'hi') assert.match(out, DEVANAGARI, `${entry.where}.hi`);
      else assert.doesNotMatch(out, DEVANAGARI, `${entry.where}.${lang}: ${out}`);
    }
  }
});

test('Hindi strings mein Devanagari (allowlist ke saath)', () => {
  for (const entry of entries) {
    if (typeof entry.hi !== 'string' || HI_NO_DEVANAGARI_OK.has(entry.where)) continue;
    assert.match(entry.hi, DEVANAGARI, `${entry.where}.hi: ${entry.hi}`);
  }
});

test('en/hinglish mein Devanagari nahi (allowlist ke saath)', () => {
  for (const entry of entries) {
    for (const lang of ['en', 'hinglish']) {
      if (typeof entry[lang] !== 'string' || EN_DEVANAGARI_OK.has(entry.where)) continue;
      assert.doesNotMatch(entry[lang], DEVANAGARI, `${entry.where}.${lang}: ${entry[lang]}`);
    }
  }
});

test('Hindi string mein bekaar Latin angrezi nahi (aadha anuvaad guard)', () => {
  for (const entry of entries) {
    if (typeof entry.hi !== 'string') continue;
    for (const word of entry.hi.match(/[A-Za-z]{3,}/g) ?? []) {
      assert.ok(LATIN_OK.has(word), `${entry.where}.hi Latin "${word}": ${entry.hi}`);
    }
  }
});

test('hinglish canonical spelling: me (mein nahi), purani galtiyan wapas nahi', () => {
  for (const entry of entries) {
    if (typeof entry.hinglish !== 'string') continue;
    assert.doesNotMatch(
      entry.hinglish,
      /\b(mein|Beach|pura|Dusra|aasaan|asaan|mitaao|hataao|chalaao|darwaaza|kathin)\b/i,
      `${entry.where}.hinglish: ${entry.hinglish}`,
    );
  }
});

test('Wave 29 fixes lock: fbPhone en, backup Hindi, Baad me ek jaisa', async () => {
  const { STRINGS } = await import('../src/strings.js');
  assert.equal(STRINGS.en.fbPhone, 'Phone model (optional)');
  const { BACKUP_LABELS } = await import('../src/pilot-backup.js');
  assert.match(BACKUP_LABELS.hi.title, /बैकअप/);
  assert.doesNotMatch(BACKUP_LABELS.hi.nothingToBackup, /browser|pilot|data|page/);
  const { BACKUP_REMINDER_LABELS } = await import('../src/backup-reminder.js');
  assert.equal(BACKUP_REMINDER_LABELS.hi.json, '⬇ JSON बैकअप');
  assert.equal(BACKUP_REMINDER_LABELS.hinglish.later, 'Baad me');
});

test('HTML/pilot docs mein purane button-naam nahi (पटरी/टेम्पलेट/साझा करो/हिंदी/ख़ाली)', () => {
  const root = new URL('../', import.meta.url);
  const files = [
    ...readdirSync(root).filter((f) => f.endsWith('.html')),
    'docs/PILOT-HANDOUT.md', 'docs/CREATOR-GUIDE.md',
    'docs/PILOT-INVITE-PRINT-TEST-HINDI.md', 'docs/OFFLINE-INSTALL-HINDI.md',
    'docs/PHONE-CHECK-HINDI.md',
  ];
  for (const file of files) {
    const text = readFileSync(new URL(file, root), 'utf8');
    assert.doesNotMatch(text, /पटरी|टेम्पलेट|साझा करो|हिंदी|ख़ाली/, file);
  }
});
