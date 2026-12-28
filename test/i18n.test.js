// Task 24: i18n — hi (default) + en + hinglish, identical key sets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STRINGS, LANGS, DEFAULT_LANG, t, isLang, normalizeLang, missingKeys, findMissingKeys, allKeys } from '../src/strings.js';

const DEVANAGARI = /[\u0900-\u097F]/;
const codes = LANGS.map((l) => l.code);

test('LANGS: hi default first, then en, then hinglish; labels present', () => {
  assert.deepEqual(codes, ['hi', 'en', 'hinglish']);
  assert.equal(DEFAULT_LANG, 'hi');
  for (const lang of LANGS) {
    assert.ok(lang.label.trim(), `${lang.code} label`);
    assert.ok(lang.englishName.trim(), `${lang.code} englishName`);
    assert.ok(STRINGS.hi[lang.labelKey], `${lang.code} labelKey in hi`);
  }
  assert.match(LANGS[0].label, DEVANAGARI);
});

test('identical key sets across hi/en/hinglish, no empty strings', () => {
  const reference = Object.keys(STRINGS.hi).sort();
  assert.ok(reference.length >= 80, `expected >=80 keys, got ${reference.length}`);
  for (const code of codes) {
    assert.deepEqual(Object.keys(STRINGS[code]).sort(), reference, `${code} keys`);
    for (const [key, value] of Object.entries(STRINGS[code])) {
      assert.equal(typeof value, 'string', `${code}.${key} type`);
      assert.ok(value.trim().length > 0, `${code}.${key} empty`);
    }
  }
  assert.deepEqual(allKeys(), reference);
});

test('all pre-existing Wave 1 keys preserved (app.js compatibility)', () => {
  const wave1 = ['title', 'descriptor', 'play', 'edit', 'undo', 'redo', 'paint', 'erase',
    'fill', 'entity', 'layer', 'background', 'solid', 'foreground', 'tileSolid',
    'tileOneWay', 'tileDecor', 'score', 'won', 'dead', 'help', 'board', 'validate',
    'levelOk', 'levelBad', 'ok', 'myProjects', 'saving', 'saved', 'saveFailed',
    'export', 'import', 'rules', 'ruleAdd', 'noRules', 'jab', 'toh'];
  for (const key of wave1) for (const code of codes) assert.ok(STRINGS[code][key], `${code}.${key}`);
  assert.equal(STRINGS.hi.play, '▶ खेलो');
  assert.equal(STRINGS.en.play, '▶ Play');
});

test('coordinator keys present in every language', () => {
  const needed = ['share', 'copyLink', 'copied', 'copyFailed', 'remix', 'exportHtml',
    'install', 'installApp', 'installed', 'templates', 'templateUse', 'tutorial',
    'tutorialStart', 'tutorialNext', 'tutorialDone', 'sound', 'mute', 'unmute',
    'soundOn', 'soundOff', 'play', 'edit', 'validator', 'save', 'projects',
    'language', 'langHi', 'langEn', 'langHinglish', 'board', 'landingTitle',
    'landingSubtitle', 'landingCta', 'landingFree', 'landingOffline',
    'landingNoAccount', 'pilotTitle', 'pilotBody', 'pilotCta', 'pilotNote'];
  for (const key of needed) for (const code of codes) assert.ok(STRINGS[code][key]?.trim(), `${code}.${key}`);
});

test('descriptor exact + honest board zeros in every language', () => {
  for (const code of codes) {
    assert.equal(STRINGS[code].descriptor, 'Kheluma: make 2D games in your browser');
    assert.match(STRINGS[code].board, /Users 0/);
    assert.match(STRINGS[code].board, /Revenue ₹0/);
    assert.match(STRINGS[code].board, /Cost ₹0/);
    assert.match(STRINGS[code].board, /Ledger 282\/100,000/);
  }
});

test('hi is Devanagari-first; hinglish is Roman Hindi; en is English', () => {
  // Hindi: Devanagari in the great majority of strings (descriptor/board/
  // language names are the deliberate exceptions).
  const hiValues = Object.entries(STRINGS.hi)
    .filter(([k]) => !['descriptor', 'board', 'langEn', 'langHinglish'].includes(k));
  const hiDev = hiValues.filter(([, v]) => DEVANAGARI.test(v));
  assert.ok(hiDev.length / hiValues.length > 0.9,
    `hi Devanagari ${hiDev.length}/${hiValues.length}`);
  for (const key of ['title', 'play', 'edit', 'share', 'install', 'landingTitle', 'pilotTitle']) {
    assert.match(STRINGS.hi[key], DEVANAGARI, `hi.${key}`);
  }
  // Hinglish: no Devanagari anywhere, recognisably Roman Hindi.
  for (const [key, value] of Object.entries(STRINGS.hinglish)) {
    assert.doesNotMatch(value, DEVANAGARI, `hinglish.${key} must be Roman`);
  }
  assert.match(STRINGS.hinglish.play, /Khelo/);
  assert.match(STRINGS.hinglish.edit, /Banao/);
  assert.match(STRINGS.hinglish.landingTitle, /banao.*khilao/);
  // English: no Devanagari except the native name of Hindi itself.
  for (const [key, value] of Object.entries(STRINGS.en)) {
    if (key !== 'langHi') assert.doesNotMatch(value, DEVANAGARI, `en.${key}`);
  }
  assert.match(STRINGS.en.langHi, DEVANAGARI);
});

test('t() lookup + fallback chain: lang -> hi -> key', () => {
  assert.equal(t('hi', 'play'), STRINGS.hi.play);
  assert.equal(t('en', 'play'), STRINGS.en.play);
  assert.equal(t('hinglish', 'play'), STRINGS.hinglish.play);
  assert.equal(t('xx', 'play'), STRINGS.hi.play, 'unknown lang falls back to hi');
  assert.equal(t(undefined, 'play'), STRINGS.hi.play);
  assert.equal(t(null, 'share'), STRINGS.hi.share);
  assert.equal(t('en', 'noSuchKey'), 'noSuchKey', 'unknown key echoes key');
  assert.equal(t('hinglish', 'noSuchKey'), 'noSuchKey');
});

test('isLang / normalizeLang', () => {
  for (const code of codes) { assert.equal(isLang(code), true); assert.equal(normalizeLang(code), code); }
  assert.equal(isLang('fr'), false);
  assert.equal(isLang(undefined), false);
  assert.equal(normalizeLang('fr'), 'hi');
  assert.equal(normalizeLang(undefined), 'hi');
});

test('missingKeys: real tables in sync; synthetic gaps detected', () => {
  assert.deepEqual(missingKeys(), { hi: [], en: [], hinglish: [] });
  assert.equal(findMissingKeys, missingKeys);
  const broken = {
    hi: { a: 'अ', b: 'ब' },
    en: { a: 'A' },                 // b missing
    hinglish: { a: 'A', b: '  ' },  // b empty counts as missing
  };
  assert.deepEqual(missingKeys(broken), { hi: [], en: ['b'], hinglish: ['b'] });
  assert.deepEqual(allKeys(broken), ['a', 'b']);
});
