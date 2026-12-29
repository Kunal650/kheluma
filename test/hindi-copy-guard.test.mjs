// Wave 29 Task 209 + Wave 30 Task 214: Hindi copy guard.
// Wave 29 ne 29 hardcoded modules ke tri labels jaanche the. Wave 30
// mein guard khud khojta hai: src/ ki HAR .js file import hoti hai
// (naya module/string apne aap dayre mein), tri/triTable ke saath
// labelHi/labelEn/labelHinglish wale object bhi, tutorialLevels()
// factory, exporter ka EXPORT_UI + runtime FALLBACK, aur app.js ke
// inline lang-ternary strings bhi. Nayi copy judne par ye checks
// apne aap laagu hote hain; apvaad sirf neeche wali allowlist hai,
// har apvaad ki wajah ke saath.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const LANGS = ['hi', 'en', 'hinglish'];
const DEVANAGARI = /[\u0900-\u097F]/;
const root = new URL('../', import.meta.url);
const readRoot = (file) => readFileSync(new URL(file, root), 'utf8');

// --- Apvaad (jaan-boojh kar; wajah docs/HINDI-COPY-GUARD-WAVE30.md) ---
// Hindi string mein Devanagari nahi: descriptor/board pehchan hai,
// anuvaad nahi; language-naam apni bhasha mein likhe jaate hain;
// save idle khaali hai (wahan kuch dikhana hi nahi); htmlLang code hai.
const HI_NO_DEVANAGARI_OK = new Set([
  'strings:STRINGS.descriptor', 'strings:STRINGS.board',
  'strings:STRINGS.langEn', 'strings:STRINGS.langHinglish',
  'landing:LANDING_STRINGS.subtitle', 'save-indicator:SAVE_TEXTS.idle',
  'exporter:EXPORT_UI.htmlLang',
]);
// en/hinglish mein Devanagari: langHi naam khud Devanagari hai;
// palette hint asal Hindi button "चीज़ रखो" quote karta hai.
const EN_DEVANAGARI_OK = new Set([
  'strings:STRINGS.langHi', 'palette-visibility:PALETTE_HINTS.hidden',
]);
const EMPTY_OK = new Set(['save-indicator:SAVE_TEXTS.idle']);
// Hindi string English/Hinglish ki copy ho sakti hai sirf in par
// (descriptor/board/language-naam/idle — upar wali wajah).
const IDENTICAL_OK = new Set([...HI_NO_DEVANAGARI_OK, 'strings:STRINGS.langHi']);
// en == hinglish sirf in chhote loanword labelon par (Platform,
// Checkpoint, Rating... dono mein ek jaise likhe jaate hain).
// Naya poora vaakya copy hoga to guard fail karega.
const EN_HINGLISH_IDENTICAL_OK = new Set([
  '⬇ JSON backup', '⬇ HTML backup', 'Platform', 'Checkpoint',
  'Rating', 'Phone model', 'Pilot scorecard', 'Share link', 'Zoom', 'Tile',
  'Haveli', // Wave 42: theme naam loanword, en/hinglish ek
  'Kheluma: make 2D games in your browser',
]);
// Hindi string mein chal sakne wale Latin shabd: takneeki/brand naam,
// descriptor/board ke shabd, gloss ke saath sikhaaya gaya expiry,
// Downloads folder ka asal naam, Space key ka naam.
const LATIN_OK = new Set([
  'JSON', 'HTML', 'QR', 'WhatsApp', 'Space', 'Kheluma', 'localStorage', 'MIT',
  'Downloads', 'expiry', 'make', 'games', 'in', 'your', 'browser',
  'Users', 'Revenue', 'Cost', 'Ledger', 'English', 'Hinglish',
  'Roman', 'Hindi',
]);
// Tutor-only Hindi label (milestone/gate) mein tutor jargon chalta
// hai; naya Latin shabd yahan bhi fail karega.
const HI_ONLY_LATIN_OK = new Set(['tile', 'playtest', 'Publish', 'share']);
// Hinglish gayab wale purane label samooh: palette naam
// Hindi-first hain (theme/size/music ko Wave 42 mein Hinglish
// label mila, isliye woh is lock se bahar hue),
// template board-sandesh aur validator note hi/en hain. Count lock
// hai: naya aisa label judega to ginati badlegi aur guard rokega,
// taaki hinglish dena ya jaan-boojh kar count badhana pade.
const MISSING_HINGLISH_LOCKS = new Map([
  ['editor:ENTITY_PALETTE', 13],
  ['templates:TEMPLATES', 16],
  ['validator:VALIDATOR_MODEL', 1],
  ['tutorial-levels:tutorialLevels()', 10],
]);
// Sirf-Hindi tutor label samooh (en/hinglish hai hi nahi), count lock.
const HI_ONLY_LOCKS = new Map([
  ['pilot-time-tracker:MILESTONES', 3],
  ['scorecard-tally:GATE_CRITERIA', 5],
]);
// Copy marker hai par export se entry nahi milti: thumbnail ka
// FALLBACK_THEME label renderer THEMES ki copy hai aur export nahi
// hota. Marker ginati lock hai — wahan nayi copy judegi to fail.
// Task 216 comment shrink mein thumbnail ke ek comment se labelHi
// mention gaya (asal copy/code same), isliye lock 25 -> 24.
// Wave 42 Task 272: labelHinglish passthrough juda (marker regex
// labelHi ko labelHinglish ke andar bhi ginta hai), lock 24 -> 40;
// asal theme copy renderer:THEMES se jaanchi jaati hai.
// Wave 46 Task 291: transfer mein textHi sirf field-naam hai (copy
// nahi, signboard stored safai), marker ginati 2 lock thi; Wave 47
// comment shrink mein ek comment-wala textHi zikr gaya, ginati 1.
const STATIC_COPY_LOCKS = new Map([['thumbnail', 40], ['transfer', 1]]);

const entries = []; // { where, hi, en, hinglish } string ya function
const tables = []; // { where, keys: { hi, en, hinglish } }
const contributing = new Set();

function pushEntry(where, value) {
  entries.push({ where, hi: value.hi, en: value.en, hinglish: value.hinglish });
  contributing.add(where.split(':')[0]);
}

function walk(value, where, seen) {
  if (!value || typeof value !== 'object' || seen.has(value)) return;
  seen.add(value);
  const keys = Object.keys(value);
  // labelHi/labelEn/labelHinglish jaise field-triple (rules, touch,
  // editor palette, validator message...). Sirf *Hi ho to hi-only.
  for (const key of keys) {
    const m = key.match(/^(.+?)Hi$/);
    if (!m || typeof value[key] !== 'string') continue;
    const base = m[1];
    if (`${base}En` in value || `${base}Hinglish` in value) {
      pushEntry(`${where}.${base}`, {
        hi: value[`${base}Hi`], en: value[`${base}En`],
        hinglish: value[`${base}Hinglish`],
      });
    } else {
      pushEntry(`${where}.${base}`, { hi: value[key] });
    }
  }
  if (keys.length > 0 && keys.every((k) => LANGS.includes(k)) && keys.includes('hi')) {
    if (typeof value.hi === 'string' || typeof value.hi === 'function') {
      pushEntry(where, value);
    } else {
      tables.push({
        where,
        keys: Object.fromEntries(
          LANGS.map((l) => [l, Object.keys(value[l] ?? {}).sort()])),
      });
      const allKeys = new Set(LANGS.flatMap((l) => Object.keys(value[l] ?? {})));
      for (const key of allKeys) {
        pushEntry(`${where}.${key}`, {
          hi: value.hi?.[key], en: value.en?.[key],
          hinglish: value.hinglish?.[key],
        });
      }
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, i) => walk(item, `${where}[${i}]`, seen));
    return;
  }
  for (const [key, item] of Object.entries(value)) {
    walk(item, `${where}.${key}`, seen);
  }
}

// (5) Auto-discovery: src/ ki har .js file, koi hardcoded list nahi.
const srcFiles = readdirSync(new URL('src/', root))
  .filter((f) => f.endsWith('.js')).sort();
const seen = new Set();
for (const file of srcFiles) {
  const mod = await import(new URL(`src/${file}`, root));
  const name = file.replace(/\.js$/, '');
  for (const [key, value] of Object.entries(mod)) {
    walk(value, `${name}:${key}`, seen);
  }
}
// Factory ke peeche chhupi copy: tutorial levels.
{
  const { tutorialLevels } = await import(new URL('src/tutorial-levels.js', root));
  walk(tutorialLevels(), 'tutorial-levels:tutorialLevels()', seen);
}
// Exporter runtime FALLBACK (stringified bootstrap ke andar hai,
// export nahi ho sakta): source se literal nikaal kar jaancho.
// Literal na mile to extraction fail = guard fail, chup nahi rahega.
{
  const src = readRoot('src/exporter.js');
  const m = src.match(/var FALLBACK = (\{[\s\S]*?\n {2}\});/);
  assert.ok(m, 'exporter FALLBACK literal mila nahi');
  // Apne hi repo ka plain object literal hai, koi bahari input nahi.
  const fallback = Function(`return (${m[1]})`)();
  walk(fallback, 'exporter:FALLBACK', seen);
}
// app.js ke inline lang-ternary strings (tri table mein nahi hain).
{
  const src = readRoot('src/app.js');
  const re = /lang === 'en' \? '([^']*)'\s*: lang === 'hinglish' \? '([^']*)'\s*: '([^']*)'/g;
  let i = 0;
  for (const m of src.matchAll(re)) {
    pushEntry(`app:inline[${i++}]`, { en: m[1], hinglish: m[2], hi: m[3] });
  }
  assert.ok(i >= 2, `app inline ternary strings ${i}`);
}

const placeholders = (s) =>
  [...String(s).matchAll(/\{(\w+)\}|%[sd]/g)].map((m) => m[0]).sort();
const normalize = (s) => String(s).toLowerCase()
  .replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim();
const isHiOnly = (e) => e.en === undefined && e.hinglish === undefined;

test('guard coverage: src auto-discovery, 660+ entries, har module dayre mein', () => {
  assert.ok(srcFiles.length >= 48, `src files ${srcFiles.length}`);
  assert.ok(entries.length >= 660, `entries ${entries.length}`);
  assert.ok(tables.length >= 23, `tables ${tables.length}`);
  assert.ok(contributing.size >= 35, `contributing ${[...contributing].join(',')}`);
  // Copy marker wala har src module ya entry de, ya static lock mein ho.
  const marker = /tri\(|triTable\(|labelHi|messageHi|textHi|phraseHi|nameHi|EXPORT_UI|FALLBACK/g;
  for (const file of srcFiles) {
    const name = file.replace(/\.js$/, '');
    const count = (readRoot(`src/${file}`).match(marker) ?? []).length;
    if (count === 0 || contributing.has(name)) continue;
    assert.equal(count, STATIC_COPY_LOCKS.get(name),
      `${name}: copy marker ${count}, entry 0 — nayi copy guard ke bahar hai`);
  }
});

test('teeno bhashaon mein keys barabar, koi key gayab nahi', () => {
  for (const { where, keys } of tables) {
    assert.deepEqual(keys.en, keys.hi, `${where} en keys`);
    assert.deepEqual(keys.hinglish, keys.hi, `${where} hinglish keys`);
  }
  const missingHinglish = new Map();
  const hiOnly = new Map();
  for (const entry of entries) {
    assert.ok(typeof entry.hi === 'string' || typeof entry.hi === 'function',
      `${entry.where}.hi missing`);
    if (isHiOnly(entry)) {
      const prefix = [...HI_ONLY_LOCKS.keys()].find((p) => entry.where.startsWith(p));
      assert.ok(prefix, `${entry.where}: sirf-Hindi label, allowlist mein nahi`);
      hiOnly.set(prefix, (hiOnly.get(prefix) ?? 0) + 1);
      continue;
    }
    assert.ok(typeof entry.en === 'string' || typeof entry.en === 'function',
      `${entry.where}.en missing`);
    if (entry.hinglish === undefined) {
      const prefix = [...MISSING_HINGLISH_LOCKS.keys()]
        .find((p) => entry.where.startsWith(p));
      assert.ok(prefix, `${entry.where}: hinglish gayab, allowlist mein nahi`);
      missingHinglish.set(prefix, (missingHinglish.get(prefix) ?? 0) + 1);
    } else {
      assert.ok(typeof entry.hinglish === 'string'
        || typeof entry.hinglish === 'function', `${entry.where}.hinglish type`);
    }
  }
  assert.deepEqual(missingHinglish, MISSING_HINGLISH_LOCKS, 'missing-hinglish count lock');
  assert.deepEqual(hiOnly, HI_ONLY_LOCKS, 'hi-only count lock');
});

test('koi khaali/TODO/double-space string nahi (idle/suffix apvaad)', () => {
  for (const entry of entries) {
    for (const lang of LANGS) {
      const s = entry[lang];
      if (typeof s !== 'string') continue;
      if (!EMPTY_OK.has(entry.where)) {
        assert.ok(s.trim().length > 0, `${entry.where}.${lang} empty`);
      }
      assert.doesNotMatch(s, /undefined|TODO|Lorem/i, `${entry.where}.${lang}`);
      assert.doesNotMatch(s, / {2}/, `${entry.where}.${lang} double space: ${s}`);
      if (entry.where !== 'remix:REMIX_SUFFIX') {
        assert.equal(s, s.trim(), `${entry.where}.${lang} kinare space: ${JSON.stringify(s)}`);
      }
      const words = s.split(/\s+/);
      for (let i = 1; i < words.length; i++) {
        assert.ok(!(words[i] && words[i] === words[i - 1]
          && !/^[0-9·—-]+$/.test(words[i])),
        `${entry.where}.${lang} dohra shabd: ${s}`);
      }
    }
  }
});

test('placeholder {name} teeno bhashaon mein same set, braces band', () => {
  for (const entry of entries) {
    if (typeof entry.hi !== 'string') continue;
    for (const lang of LANGS) {
      const s = entry[lang];
      if (typeof s !== 'string') continue;
      assert.equal((s.match(/\{/g) ?? []).length, (s.match(/\}/g) ?? []).length,
        `${entry.where}.${lang} braces: ${s}`);
      assert.doesNotMatch(s, /\{\s|\s\}|\{\}/, `${entry.where}.${lang}: ${s}`);
    }
    if (typeof entry.en === 'string') {
      assert.deepEqual(placeholders(entry.en), placeholders(entry.hi),
        `${entry.where} en placeholder`);
    }
    if (typeof entry.hinglish === 'string') {
      assert.deepEqual(placeholders(entry.hinglish), placeholders(entry.hi),
        `${entry.where} hinglish placeholder`);
    }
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
      assert.ok(out.includes('ZZZNAME') || out.includes('7'),
        `${entry.where}.${lang} sample: ${out}`);
      if (lang === 'hi') assert.match(out, DEVANAGARI, `${entry.where}.hi`);
      else assert.doesNotMatch(out, DEVANAGARI, `${entry.where}.${lang}: ${out}`);
    }
  }
});

test('(1) har Hindi string mein Devanagari (brand/number/code apvaad)', () => {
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

test('(3) Hindi string English/Hinglish ki copy nahi (allowlist chhodkar)', () => {
  for (const entry of entries) {
    if (typeof entry.hi !== 'string' || IDENTICAL_OK.has(entry.where)) continue;
    const hi = normalize(entry.hi);
    if (!hi) continue;
    for (const lang of ['en', 'hinglish']) {
      if (typeof entry[lang] !== 'string') continue;
      assert.notEqual(normalize(entry[lang]), hi,
        `${entry.where}: hi ${lang} ki copy hai: ${entry.hi}`);
    }
  }
});

test('en string hinglish ki copy nahi (loanword label apvaad)', () => {
  for (const entry of entries) {
    if (typeof entry.en !== 'string' || typeof entry.hinglish !== 'string') continue;
    if (IDENTICAL_OK.has(entry.where)) continue;
    if (entry.en === entry.hinglish) {
      assert.ok(EN_HINGLISH_IDENTICAL_OK.has(entry.en),
        `${entry.where}: en==hinglish copy: ${entry.en}`);
    }
  }
});

test('Hindi string mein bekaar Latin angrezi nahi (aadha anuvaad guard)', () => {
  for (const entry of entries) {
    if (typeof entry.hi !== 'string' || HI_NO_DEVANAGARI_OK.has(entry.where)) continue;
    const allowed = isHiOnly(entry)
      ? new Set([...LATIN_OK, ...HI_ONLY_LATIN_OK]) : LATIN_OK;
    const stripped = entry.hi.replace(/\{(\w+)\}/g, '').replace(/2D/g, '');
    for (const word of stripped.match(/[A-Za-z]+/g) ?? []) {
      assert.ok(allowed.has(word), `${entry.where}.hi Latin "${word}": ${entry.hi}`);
    }
  }
});

test('English string mein Hinglish shabd nahi (aadha anuvaad ulta)', () => {
  const marker = /\b(chaaho|karo|nahi|hai|bhi|toh|phir|abhi|chahiye|banao|khelo|dabao|rakho|wala|wali|mein)\b/i;
  for (const entry of entries) {
    if (typeof entry.en !== 'string') continue;
    assert.doesNotMatch(entry.en, marker, `${entry.where}.en: ${entry.en}`);
  }
});

test('hinglish canonical spelling: me (mein nahi), purani galtiyan wapas nahi', () => {
  for (const entry of entries) {
    if (typeof entry.hinglish !== 'string') continue;
    assert.doesNotMatch(
      entry.hinglish,
      /\b(mein|nahin|chaahiye|dabaao|banaao|rakhoo|jyada|Beach|pura|Dusra|aasaan|asaan|mitaao|hataao|chalaao|darwaaza|kathin)\b/i,
      `${entry.where}.hinglish: ${entry.hinglish}`,
    );
  }
});

test('Wave 29/30 fixes lock: fbPhone, backup Hindi, static label asal string', async () => {
  const { STRINGS } = await import(new URL('src/strings.js', root));
  assert.equal(STRINGS.en.fbPhone, 'Phone model (optional)');
  const { BACKUP_LABELS } = await import(new URL('src/pilot-backup.js', root));
  assert.match(BACKUP_LABELS.hi.title, /बैकअप/);
  assert.doesNotMatch(BACKUP_LABELS.hi.nothingToBackup, /browser|pilot|data|page/);
  assert.match(BACKUP_LABELS.hi.restoreNameHint, /हिन्दी/);
  assert.doesNotMatch(BACKUP_LABELS.hi.restoreNameHint, /हिंदी/);
  const { BACKUP_REMINDER_LABELS } = await import(
    new URL('src/backup-reminder.js', root));
  assert.equal(BACKUP_REMINDER_LABELS.hi.json, '⬇ JSON बैकअप');
  assert.equal(BACKUP_REMINDER_LABELS.hinglish.later, 'Baad me');
  // (4) HTML static fallback text asal Hindi label se barabar ho,
  // taaki JS band ho ya pehli paint ho to bhi wahi naam dikhe.
  const index = readRoot('index.html');
  const grab = (html, re, what) => {
    const m = html.match(re);
    assert.ok(m, `${what} mila nahi`);
    return m[1];
  };
  assert.equal(
    grab(index, /id="fb-phone-label">([^<]*)</, 'fb-phone-label'),
    STRINGS.hi.fbPhone);
  assert.equal(
    grab(index, /id="feedback-copy"[^>]*>([^<]*)</, 'feedback-copy'),
    STRINGS.hi.feedbackCopy);
  const pilotBackup = readRoot('pilot-backup.html');
  assert.equal(
    grab(pilotBackup, /id="download-btn"[^>]*>([^<]*)</, 'download-btn'),
    BACKUP_LABELS.hi.download);
  assert.equal(
    grab(pilotBackup, /id="restore-btn"[^>]*>([^<]*)</, 'restore-btn'),
    BACKUP_LABELS.hi.restore);
});

test('(4) docs ke button-naam asal Hindi strings se match karein', () => {
  // User docs jin buttonon ko dabane ko kehte hain, unke naam asal
  // UI string mein poore shabd ke roop mein hone chahiye. Button ka
  // naam badla to ye fail karega aur docs bhi badalne padenge.
  const claims = [
    'तैयार गेम', 'शेयर करो', 'चीज़ रखो', 'प्लेटफ़ॉर्म', 'ऐप लगाओ',
    'नियम जोड़ो', 'रीमिक्स करो', 'नया गेम', 'लेवल जाँचो', 'चीज़ें',
    'ईंट', 'सिक्का', 'चाबी', 'दरवाज़ा', 'मंज़िल', 'बटन', 'बोर्ड',
    'वापस', 'फिर से', 'हिन्दी',
  ];
  const docFiles = [
    'docs/PILOT-HANDOUT.md', 'docs/CREATOR-GUIDE.md',
    'docs/OFFLINE-INSTALL-HINDI.md', 'docs/PHONE-CHECK-HINDI.md',
    'pilot-pack.html', 'sample-pack.html', 'index.html',
  ];
  const docText = docFiles.map(readRoot).join('\n');
  const hiNorm = entries
    .filter((e) => typeof e.hi === 'string')
    .map((e) => ` ${normalize(e.hi)} `);
  for (const claim of claims) {
    assert.ok(docText.includes(claim), `docs mein "${claim}" ka daava gayab`);
    const needle = ` ${normalize(claim)} `;
    assert.ok(hiNorm.some((s) => s.includes(needle)),
      `"${claim}" kisi asal Hindi string mein nahi hai`);
  }
});

test('HTML/user docs mein purane button-naam nahi (पटरी/टेम्पलेट/साझा करो/हिंदी/ख़ाली)', () => {
  const files = [
    ...readdirSync(root).filter((f) => f.endsWith('.html')),
    'docs/PILOT-HANDOUT.md', 'docs/CREATOR-GUIDE.md',
    'docs/PILOT-INVITE-PRINT-TEST-HINDI.md', 'docs/OFFLINE-INSTALL-HINDI.md',
    'docs/PHONE-CHECK-HINDI.md', 'docs/CREATOR-GUIDE-VIDEO-SCRIPT.md',
    'docs/ITCH-PAGE-DRAFT.md', 'docs/PAID-PACK-SPEC.md',
    'assets/sample-pack/README.md',
  ];
  for (const file of files) {
    assert.doesNotMatch(readRoot(file), /पटरी|टेम्पलेट|साझा करो|हिंदी|ख़ाली/, file);
  }
});
