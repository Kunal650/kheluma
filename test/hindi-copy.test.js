// Task 62: Hindi copy audit — natural, beginner-simple Hindi/Hinglish.
// Locks the terms chosen in the audit so one thing never gets two names:
// गेम (not प्रोजेक्ट), प्लेटफ़ॉर्म (not पटरी), लेवल जाँच (not वैलिडेटर),
// तैयार गेम (not टेम्पलेट), शेयर करो, आसान रंग-पहचान.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STRINGS } from '../src/strings.js';

const DEVANAGARI = /[ऀ-ॿ]/;
const BOARD = 'Users 0 · Revenue ₹0 · Cost ₹0 · Ledger 187/100,000';

test('no string in any language is empty or placeholder text', () => {
  for (const [lang, table] of Object.entries(STRINGS)) {
    for (const [key, value] of Object.entries(table)) {
      assert.equal(typeof value, 'string', `${lang}.${key} type`);
      assert.ok(value.trim().length > 0, `${lang}.${key} empty`);
      assert.doesNotMatch(value, /undefined|TODO|Lorem/i, `${lang}.${key} placeholder`);
    }
  }
});

test('board string unchanged in every language', () => {
  for (const lang of Object.keys(STRINGS)) {
    assert.equal(STRINGS[lang].board, BOARD, `${lang}.board`);
  }
});

test('Hindi strings are Devanagari (descriptor/board/language names excepted)', () => {
  const excepted = new Set(['descriptor', 'board', 'langEn', 'langHinglish']);
  for (const [key, value] of Object.entries(STRINGS.hi)) {
    if (!excepted.has(key)) assert.match(value, DEVANAGARI, `hi.${key}`);
  }
  for (const [key, value] of Object.entries(STRINGS.hinglish)) {
    assert.doesNotMatch(value, DEVANAGARI, `hinglish.${key} must stay Roman`);
  }
});

test('locked term: a saved thing is always गेम / game, never प्रोजेक्ट/project', () => {
  assert.equal(STRINGS.hi.myProjects, 'मेरे गेम');
  assert.equal(STRINGS.hi.projects, STRINGS.hi.myProjects);
  assert.equal(STRINGS.hinglish.projects, STRINGS.hinglish.myProjects);
  assert.equal(STRINGS.en.projects, STRINGS.en.myProjects);
  for (const value of Object.values(STRINGS.hi)) assert.doesNotMatch(value, /प्रोजेक्ट/);
  for (const value of Object.values(STRINGS.hinglish)) assert.doesNotMatch(value, /project/i);
});

test('locked terms: प्लेटफ़ॉर्म, लेवल जाँच, तैयार गेम, शेयर, आसान रंग-पहचान', () => {
  assert.equal(STRINGS.hi.tileOneWay, 'प्लेटफ़ॉर्म');
  assert.equal(STRINGS.hinglish.tileOneWay, 'Platform');
  assert.equal(STRINGS.hi.validator, 'लेवल जाँच');
  assert.equal(STRINGS.hinglish.validator, 'Level jaanch');
  assert.match(STRINGS.hi.templates, /तैयार गेम/);
  assert.match(STRINGS.hi.templateUse, /तैयार गेम/);
  assert.match(STRINGS.hinglish.templateUse, /taiyaar game/);
  assert.match(STRINGS.hi.share, /शेयर करो/);
  assert.match(STRINGS.hinglish.share, /Share karo/);
  for (const key of ['cbSafe', 'cbSafeOn', 'cbSafeOff']) {
    assert.match(STRINGS.hi[key], /आसान रंग-पहचान/, `hi.${key}`);
    assert.match(STRINGS.hinglish[key], /Aasan rang-pehchan/, `hinglish.${key}`);
  }
  // The rejected second names must not creep back anywhere in hi/hinglish.
  for (const value of Object.values(STRINGS.hi)) {
    assert.doesNotMatch(value, /पटरी|वैलिडेटर|टेम्पलेट|साझा/);
  }
  for (const value of Object.values(STRINGS.hinglish)) {
    assert.doesNotMatch(value, /\bPatri\b|\(validator\)|\(template\)/i);
  }
});

test('beginner Hindi: no heavy jargon a school student must decode', () => {
  // कैनवस/एडिटर/एक्सेसिबिलिटी/ट्यूटोरियल/उपयोगकर्ता/संस्करण were replaced
  // with गेम पर / गेम बनाना / सबके लिए सुविधा / आसान गाइड / यूज़र / वर्शन.
  for (const [key, value] of Object.entries(STRINGS.hi)) {
    assert.doesNotMatch(
      value,
      /कैनवस|एडिटर|एक्सेसिबिलिटी|ट्यूटोरियल|उपयोगकर्ता|संस्करण/,
      `hi.${key} jargon: ${value}`,
    );
  }
  assert.match(STRINGS.hi.help, /गेम पर टैप/);
  assert.match(STRINGS.hinglish.help, /game par tap/);
  assert.equal(STRINGS.hi.accessibility, 'सबके लिए सुविधा');
  assert.equal(STRINGS.hinglish.accessibility, 'Sabke liye suvidha');
});

test('layer names say which layer (पीछे वाली / आगे वाली), not just a direction', () => {
  assert.equal(STRINGS.hi.background, 'पीछे वाली');
  assert.equal(STRINGS.hi.foreground, 'आगे वाली');
  assert.equal(STRINGS.hinglish.background, 'Peeche wali');
  assert.equal(STRINGS.hinglish.foreground, 'Aage wali');
});

// Task 135: second spellcheck pass — the locked terms and correct
// spellings must hold in EVERY src file, not only strings.js (पटरी,
// प्रोजेक्ट, साझा, कैनवस, अंजान etc. had crept back in elsewhere).
import { readdirSync, readFileSync } from 'node:fs';

test('Task 135: no banned Hindi term/spelling anywhere in src/', () => {
  const banned = /पटरी|प्रोजेक्ट|साझा|कैनवस|एडिटर|संस्करण|ट्यूटोरियल|अंजान|ख़ाली|पहरेदार|स्टार्ट|स्विच|उंगली|हिंदी|कठिन|टेम्पलेट|वैलिडेटर|उपयोगकर्ता|एक्सेसिबिलिटी|चलती प्लेटफ़ॉर्म/;
  for (const file of readdirSync(new URL('../src/', import.meta.url))) {
    if (!file.endsWith('.js')) continue;
    const text = readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(text, banned, `src/${file} banned Hindi term`);
  }
});

test('Task 135: hinglish canonical spellings in strings.js', () => {
  assert.equal(STRINGS.hinglish.difficultyMedium, 'Beech wala');
  assert.equal(STRINGS.hi.difficultyMedium, 'बीच वाला');
  for (const value of Object.values(STRINGS.hinglish)) {
    assert.doesNotMatch(value, /\b(Beach|pura|Dusra|aasaan|asaan|mitaao|hataao|chalaao|darwaaza|kathin|mein)\b/i, value);
  }
});
