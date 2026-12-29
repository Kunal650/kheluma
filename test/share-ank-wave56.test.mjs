// Wave 56 Task 343: share ank aur — mile-jule ank
// (Devanagari+Latin ek hi link), ank ke saath zero-width/
// ZWJ/keycap/combining viram, ank separator (comma/
// underscore/space), ank ulta kram RTL chipka, ank ke baad
// danda/viram, purane ank roop, mathematical ank,
// superscript/subscript ank, ank wala game naam link ke
// saath. Probe mein asal bug mile: (1) mile-jula numbering
// chipka (१2 / 2१) leading/separator/trailing mein sahi
// link todta tha. (2) Devanagari keycap marker (g१️⃣.)
// aur payload ke beech ASCII ank keycap ginati se bahar/
// corrupt tha; ank par combining viram (g१्., g1ँ.) bhi.
// (3) Dot ke baad comma/danda/superscript/purana-ank
// numbering chipka sahi link todta tha, bare roop chup
// editor landing tha, isShareHash jhooth bolta tha.
// (4) Underscore ank-separator (1_1, grouped) corrupt
// girta tha — underscore payload ka apna akshar bhi hai,
// isliye sirf extra candidate, CRC faisla karta hai.
// Kata/badla kisi roop mein kabhi nahi khulta (CRC pin),
// do-link faisla CRC se. Sach: real phone/screen-reader
// UNTESTED, asal chat app paste UNTESTED, users 0, ₹0,
// pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  encodeShareLink, decodeShareHash, sharePasteMarkerCount,
  hasSharePasteMarker, isShareHash,
} from '../src/share.js';
import { parseLandingHash } from '../src/landing.js';
import { formatErrors } from '../src/error-messages.js';

const shareSrc = readFileSync(new URL('../src/share.js', import.meta.url), 'utf8');

function makeGame(name, width = 28) {
  const w = width, h = 8;
  const solid = new Array(w * h).fill(0);
  for (let x = 0; x < w; x++) solid[(h - 1) * w + x] = 1;
  return {
    version: 1, name, tileSize: 32, width: w, height: h,
    layers: {
      background: new Array(w * h).fill(0), solid,
      foreground: new Array(w * h).fill(0),
    },
    entities: [
      { id: 'start-1', type: 'start', x: 1, y: h - 2 },
      { id: 'goal-1', type: 'goal', x: w - 2, y: h - 2 },
    ],
    settings: { lives: 3, timeLimitSec: 90, theme: 'haveli', music: 'pahad-dhun', musicVolume: 0.6 },
    rules: [],
  };
}
const BASE = 'https://kunal650.github.io/kheluma/';
const url = encodeShareLink(makeGame('Paste Wala'), BASE).url;
const url2 = encodeShareLink(makeGame('Doosra Khel'), BASE).url;
const body = new URL(url).hash.slice(6);
const b2 = new URL(url2).hash.slice(6);
const kata = url.slice(0, -12);
const badlaBody = (b) =>
  b.slice(0, -3) + (b.at(-3) === 'A' ? 'B' : 'A') + b.slice(-2);
const DEV = '०१२३४५६७८९';
const mapd = (b, t) => b.replace(/[0-9]/g, (c) => [...t][+c]);

function khule(input, label, name = 'Paste Wala') {
  const d = decodeShareHash(input);
  assert.equal(d.ok, true, `${label}: decode ${d.errors[0]?.code}`);
  assert.equal(d.game.name, name, label);
  const p = parseLandingHash(input, { lang: 'hi' });
  assert.equal(p.mode, 'play', `${label}: landing ${p.errors[0]?.code}`);
  assert.equal(p.game.name, name, label);
}
function duplicate(input, label) {
  const d = decodeShareHash(input);
  assert.equal(d.ok, false, `${label}: decode khul gaya`);
  assert.equal(d.errors[0].code, 'LANDING_DUPLICATE_GAME', label);
  const p = parseLandingHash(input, { lang: 'hi' });
  assert.equal(p.mode, 'invalid', `${label}: landing chup edit nahi`);
  assert.equal(p.errors[0].code, 'LANDING_DUPLICATE_GAME', label);
  assert.match(formatErrors(p.errors, 'hi'),
    /दो गेम या बहुत सारी चिपकी चीज़ें/, `${label}: Hindi wajah sach`);
}
function naKhule(input, label) {
  assert.equal(decodeShareHash(input).ok, false, `${label}: decode`);
  assert.equal(parseLandingHash(input, { lang: 'hi' }).mode, 'invalid',
    `${label}: landing wajah ke saath invalid, chup edit nahi`);
}
// Ek parat roop: akele khule, gina jaaye, doosra game na
// chhupe, kata/badla kabhi na khule (CRC pin).
function ekParat(label, form) {
  khule(form(b2), `${label} akele khule`, 'Doosra Khel');
  assert.equal(sharePasteMarkerCount(form(b2)), 1, `${label} count 1`);
  assert.equal(hasSharePasteMarker(form(b2)), true, `${label} has`);
  assert.equal(isShareHash(form(b2)), true, `${label} isShareHash`);
  duplicate(`${url} ${form(b2)}`, `sahi + ${label} doosra chhupa nahi`);
  duplicate(`${form(b2)} ${url}`, `${label} doosra + sahi chhupa nahi`);
  khule(`${url} ${form(body)}`, `sahi + ${label} wahi khule`);
  khule(`${kata} ${form(body)}`, `kata + ${label} sahi khule`);
  khule(`${url} ${form(b2.slice(0, -12))}`, `sahi + ${label} kata khule`);
  naKhule(form(b2.slice(0, -12)), `${label} kata akele`);
  naKhule(form(badlaBody(b2)), `${label} badla akele`);
}
function halka(label, form) {
  khule(form(b2), `${label} akele khule`, 'Doosra Khel');
  assert.equal(sharePasteMarkerCount(form(b2)), 1, `${label} count 1`);
  assert.equal(hasSharePasteMarker(form(b2)), true, `${label} has`);
  assert.equal(isShareHash(form(b2)), true, `${label} isShareHash`);
  duplicate(`${url} ${form(b2)}`, `sahi + ${label} doosra chhupa nahi`);
  naKhule(form(b2.slice(0, -12)), `${label} kata akele`);
}

test('mile-jule ank: Devanagari+Latin ek hi link mein', () => {
  ekParat('marker-dev-payload-latin', (b) => `#g=g१.${b}`);
  ekParat('marker-latin-payload-dev', (b) => `#g=g1.${mapd(b, DEV)}`);
  ekParat('payload-aadha-dev-aadha-latin',
    (b) => `#g=g१.${mapd(b.slice(0, 20), DEV)}${b.slice(20)}`);
  ekParat('payload-baari-baari-dev-latin',
    (b) => `#g=g१.${b.replace(/[0-9]/g,
      (c, i) => (i % 2 ? DEV[+c] : c))}`);
  // Bug fix: mile-jula numbering chipka, dono kram.
  ekParat('leading-numbering-१2', (b) => `#g=g1.१2${b}`);
  ekParat('leading-numbering-2१', (b) => `#g=g1.2१${b}`);
  ekParat('leading-numbering-१२3', (b) => `#g=g1.१२3${b}`);
  ekParat('leading-numbering-१-space-2', (b) => `#g=g1.१ 2 ${b}`);
  ekParat('leading-numbering-१-comma-2', (b) => `#g=g1.१,2${b}`);
  ekParat('leading-numbering-१-underscore-2', (b) => `#g=g1.१_2${b}`);
  ekParat('separator-numbering-१2-beech',
    (b) => `#g=g1.${b.slice(0, 20)}१2${b.slice(20)}`);
  ekParat('separator-numbering-2१-beech',
    (b) => `#g=g1.${b.slice(0, 20)}2१${b.slice(20)}`);
  khule(`१2 ${url}`, 'mile-jula numbering pehle');
  khule(`${url}१2`, 'trailing numbering १2 chipka');
  khule(`${url}2१`, 'trailing numbering 2१ chipka');
  khule(`Level १2 khelo ${url}`, 'naam mein mile-jule ank');
});

test('bug fix: ank ke saath ZWJ/ZWNJ/keycap/combining viram', () => {
  for (const [name, zw] of [['zwj', '\u200d'], ['zwnj', '\u200c'],
      ['zwsp', '\u200b'], ['cgj', '\u034f'], ['vs16', '\ufe0f']]) {
    halka(`${name}-g-ank-beech`, (b) => `#g=g${zw}१.${b}`);
    halka(`${name}-ank-dot-beech`, (b) => `#g=g१${zw}.${b}`);
    halka(`${name}-dot-payload-beech`, (b) => `#g=g१.${zw}${b}`);
    halka(`${name}-payload-beech`,
      (b) => `#g=g1.${b.slice(0, 20)}${zw}${b.slice(20)}`);
  }
  khule(`👨‍👩‍👧 खेल १२ ${url}`, 'emoji ZWJ parivaar pehle');
  khule(`क्‍ष १२ ${url}`, 'halant-ZWJ shabd + ank pehle');
  // Keycap: Devanagari marker, payload ank, leading numbering.
  ekParat('keycap-dev-marker', (b) => `#g=g१\ufe0f\u20e3.${b}`);
  ekParat('keycap-dev-marker-bina-vs', (b) => `#g=g१\u20e3.${b}`);
  ekParat('keycap-ascii-marker-bina-vs', (b) => `#g=g1\u20e3.${b}`);
  ekParat('keycap-payload-ascii-ank',
    (b) => `#g=g1.${b.replace(/[0-9]/, (c) => `${c}\ufe0f\u20e3`)}`);
  ekParat('keycap-payload-dev-ank',
    (b) => `#g=g1.${b.replace(/[0-9]/, (c) => `${DEV[+c]}\ufe0f\u20e3`)}`);
  ekParat('keycap-leading-dev-numbering',
    (b) => `#g=g1.१\ufe0f\u20e3${b}`);
  khule(`#g=g1.1\ufe0f\u20e3${body}`, 'keycap leading ascii numbering');
  khule(`१\ufe0f\u20e3 pehla ${url}`, 'keycap dev naam pehle');
  khule(`${url}१\ufe0f\u20e3`, 'keycap dev chipka trailing');
  // Combining viram/chihn ank par (virama, chandrabindu...).
  for (const [name, mark] of [['virama', '\u094d'],
      ['chandrabindu', '\u0901'], ['anusvara', '\u0902'],
      ['nukta', '\u093c'], ['acute', '\u0301'],
      ['enclosing-circle', '\u20dd'], ['arabic-sign', '\u0610']]) {
    halka(`combining-${name}-dev-marker`,
      (b) => `#g=g१${mark}.${b}`);
    halka(`combining-${name}-ascii-marker`,
      (b) => `#g=g1${mark}.${b}`);
    halka(`combining-${name}-payload-beech`,
      (b) => `#g=g1.${b.slice(0, 20)}${mark}${b.slice(20)}`);
  }
});

test('ank separator: comma/underscore/space', () => {
  ekParat('comma-payload-har-8',
    (b) => `#g=g1.${b.replace(/(.{8})/g, '$1,')}`);
  ekParat('comma-space-payload-groups',
    (b) => `#g=g1.${b.replace(/(.{8})/g, '$1, ')}`);
  ekParat('space-payload-har-8',
    (b) => `#g=g1.${b.replace(/(.{8})/g, '$1 ')}`);
  ekParat('comma-ank-jodi-beech',
    (b) => `#g=g1.${b.slice(0, 28)},${b.slice(28)}`);
  ekParat('space-ank-jodi-beech',
    (b) => `#g=g1.${b.slice(0, 28)} ${b.slice(28)}`);
  // Bug fix: underscore separator — payload ka apna akshar
  // bhi hai, candidate roop CRC se chune jaate hain.
  ekParat('underscore-ank-jodi-beech',
    (b) => `#g=g1.${b.slice(0, 28)}_${b.slice(28)}`);
  ekParat('underscore-payload-beech-ek',
    (b) => `#g=g1.${b.slice(0, 20)}_${b.slice(20)}`);
  ekParat('underscore-grouped-har-4',
    (b) => `#g=g1.${b.replace(/(.{4})/g, '$1_')}`);
  ekParat('underscore-grouped-har-8',
    (b) => `#g=g1.${b.replace(/(.{8})/g, '$1_')}`);
  ekParat('underscore-dev-ank-jodi',
    (b) => `#g=g1.${b.replace(/[0-9][0-9]/,
      (m) => `${DEV[m[0]]}_${DEV[m[1]]}`)}`);
  // Dot ke baad separator chipka.
  ekParat('comma-dot-ke-baad', (b) => `#g=g1.,${b}`);
  ekParat('underscore-dot-ke-baad', (b) => `#g=g1._${b}`);
  ekParat('danda-dot-ke-baad', (b) => `#g=g1.।${b}`);
  khule(`१,२३४ खेल ${url}`, 'Bharatiya number comma pehle');
  khule(`१, ${url}`, 'soochi १, link');
  khule(`mera_khel_१२ ${url}`, 'underscore naam pehle');
  khule(`${url},१२३`, 'comma trailing ank');
  duplicate(`1, ${url} 2, ${url2}`, 'soochi do link duplicate');
});

test('ank ulta kram: RTL text chipka link', () => {
  ekParat('rlo-wrap', (b) => `\u202e#g=g1.${b}\u202c`);
  ekParat('rle-wrap', (b) => `\u202b#g=g1.${b}\u202c`);
  ekParat('urdu-ank-chipka-dono-taraf',
    (b) => `کھیلو۱۲۳#g=g1.${b}۴۵۶`);
  halka('urdu-ank-ulta-dikhne-wala',
    (b) => `۳۲۱ کھیلو #g=g1.${b}`);
  halka('rtl-isolate-ank', (b) => `\u2067۱۲۳\u2069 #g=g1.${b}`);
  halka('hebrew-ank-chipka', (b) => `משחק123#g=g1.${b}`);
  halka('arabic-percent-ank', (b) => `٪١٢٣ #g=g1.${b}`);
  duplicate(`کھیلو ${url} کھیلو ${url2}`, 'RTL do link duplicate');
  // Ulta likha marker/payload jaankari gayi — kabhi nahi.
  naKhule(`#g=.१g${body}`, 'ulta marker .१g seema');
  naKhule(`#g=g1.${[...body].reverse().join('')}`,
    'ulta payload seema CRC');
  assert.equal(parseLandingHash([...url].reverse().join(''),
    { lang: 'hi' }).mode, 'edit', 'poora ulta link editor seema');
  assert.equal(parseLandingHash(`.1g${body}`, { lang: 'hi' }).mode,
    'edit', 'ulta bare marker editor seema');
});

test('ank ke baad danda/viram', () => {
  halka('ank-danda-pehle', (b) => `लेवल ५। खेलो #g=g1.${b}`);
  halka('ank-danda-chipka', (b) => `५।#g=g1.${b}`);
  ekParat('danda-dot-ke-baad-ank-marker', (b) => `#g=g१.।${b}`);
  ekParat('double-danda-dot-ke-baad', (b) => `#g=g1.॥${b}`);
  ekParat('danda-payload-beech',
    (b) => `#g=g1.${b.slice(0, 20)}।${b.slice(20)}`);
  khule(`${url}।१२३`, 'link danda ank trailing');
  khule(`खेल १२। ${url}। बताओ ३।`, 'ank-danda vaakya dono taraf');
  khule(`khelog1.।${body}`, 'bare danda dot-ke-baad khule');
  assert.equal(isShareHash(`khelog1.।${body}`), true,
    'bare danda isShareHash sach');
  // Danda dot ki jagah Wave 54/55 seema hi hai.
  naKhule(`#g=g१।.${body}`, 'ank-danda-dot seema');
  khule(`${url} #g=g१।.${b2}`, 'sahi + ank-danda-dot kata-jaisa');
});

test('purane ank roop + superscript/subscript', () => {
  const oldForms = {
    roman: 'Ⅰ', romanSmall: 'ⅰ', chinese: '一', ethiopic: '፩',
    greek: 'α', circled: '①', paren: '⑴', fullstop: '⒈',
    negativeCircled: '❶', doubleCircled: '⓵',
    superscript: '¹', subscript: '₁', fraction: '½',
  };
  for (const [name, ch] of Object.entries(oldForms)) {
    // Bug fix: purana-ank numbering dot ke baad chipka
    // sahi link nahi todta; trailing/naam pehle bhi theek.
    halka(`purana-${name}-leading-numbering`,
      (b) => `#g=g1.${ch}${b}`);
    khule(`${url}${ch}${ch}`, `purana-${name} trailing chipka`);
    khule(`खेल ${ch} ${url}`, `purana-${name} naam pehle`);
    khule(`#g=g1.${body.slice(0, 20)}${ch}${body.slice(20)}`,
      `purana-${name} separator beech extra`);
    // Marker ank purana roop seema hai (Nd nahi): akele
    // wajah ke saath invalid, sahi link ko nahi rokta.
    naKhule(`#g=g${ch}.${body}`, `purana-${name} marker seema`);
    khule(`${url} #g=g${ch}.${b2}`,
      `sahi + purana-${name} marker kata-jaisa`);
    assert.equal(sharePasteMarkerCount(`#g=g${ch}.${body}`), 0,
      `purana-${name} marker ginati seema`);
  }
  ekParat('superscript-leading-numbering', (b) => `#g=g1.¹²${b}`);
  ekParat('subscript-leading-numbering', (b) => `#g=g1.₁₂${b}`);
  ekParat('circled-leading-numbering', (b) => `#g=g1.①②${b}`);
  // Superscript/subscript payload ank seema: akele kabhi
  // nahi, sahi link CRC se khulta hai, kata kabhi nahi.
  const sup = '⁰¹²³⁴⁵⁶⁷⁸⁹', sub = '₀₁₂₃₄₅₆₇₈₉';
  naKhule(`#g=g1.${mapd(body, sup)}`, 'superscript payload seema');
  naKhule(`#g=g1.${mapd(body, sub)}`, 'subscript payload seema');
  naKhule(`#g=g1.${body.replace(/[0-9]/, (c) => sup[+c])}`,
    'superscript ek payload ank seema');
  khule(`${url} #g=g1.${mapd(b2, sup)}`,
    'sahi + superscript payload seema, sahi CRC se khule');
  khule(`${url} #g=g1.${mapd(b2.slice(0, -12), sup)}`,
    'sahi + superscript kata khule');
});

test('mathematical ank: sab roop + mile-jule', () => {
  const mathZeros = {
    bold: 0x1d7ce, double: 0x1d7d8, sans: 0x1d7e2,
    sansBold: 0x1d7ec, mono: 0x1d7f6,
  };
  for (const [name, zero] of Object.entries(mathZeros)) {
    const one = String.fromCodePoint(zero + 1);
    const table = [...Array(10)]
      .map((_, i) => String.fromCodePoint(zero + i)).join('');
    halka(`math-${name}-marker`, (b) => `#g=g${one}.${b}`);
    halka(`math-${name}-payload`, (b) => `#g=g1.${mapd(b, table)}`);
    halka(`math-${name}-leading-numbering`,
      (b) => `#g=g1.${one}${b}`);
    khule(`${url}${one}`, `math-${name} trailing chipka`);
  }
  ekParat('math-marker-dev-payload',
    (b) => `#g=g𝟏.${mapd(b, DEV)}`);
  khule(`Level 𝟏𝟐𝟑 ${url}`, 'math ank naam pehle');
  // Math akshar g seema hai.
  naKhule(`#g=𝐠𝟏.${body}`, 'math-bold g seema');
  naKhule(`#g=𝗀𝟣.${body}`, 'math-sans g seema');
  khule(`${url} #g=𝐠𝟏.${b2}`, 'sahi + math-g kata-jaisa');
});

test('ank wala game naam link ke saath', () => {
  for (const name of ['Level १२३', 'खेल 2026', 'g1. wala khel',
      'g१. wala', 'Level g1', '१२३', 'Khel १,०००',
      'Score ५०/१००', 'Level 𝟏𝟐']) {
    const u = encodeShareLink(makeGame(name), BASE).url;
    khule(u, `naam ${name} akele link`, name);
    khule(`${name} khelo: ${u}`, `naam ${name} text + link`, name);
    khule(`${name}${u}`, `naam ${name} chipka link`, name);
    khule(`${u} ${name}`, `link + naam ${name}`, name);
  }
  // Naam mein g1. ho to ginati 2 hoti hai par sahi link
  // CRC se khulta hai; kata ke saath wajah duplicate hai.
  assert.equal(sharePasteMarkerCount(`g1. wala khel: ${url}`), 2,
    'naam g1. ginati 2');
  khule(`g1. wala khel: ${url}`, 'naam g1. + sahi khule');
  duplicate(`g1. wala: ${url} ${url2}`, 'naam g1. + do sahi duplicate');
  duplicate(`Level १ ${url} Level २ ${url2}`,
    'do ank-naam do link duplicate');
  khule(`Level १२३ ${url} Level १२३`, 'wahi naam dono taraf khule');
  khule(`${'g1. '.repeat(7)}${url}`, 'saat naam-nishan + sahi 8th khule');
  duplicate(`${'g1. '.repeat(8)}${url}`,
    'aath naam-nishan + sahi 9th duplicate budget');
});

test('budget ginati naye roop mix exact 8/9', () => {
  const forms = [
    (b) => `#g=g1.${b}`,
    (b) => `#g=g1.१2${b}`,
    (b) => `#g=g१\ufe0f\u20e3.${b}`,
    (b) => `#g=g1.,${b}`,
    (b) => `#g=g1.${b.replace(/(.{8})/g, '$1_')}`,
    (b) => `#g=g1.¹²${b}`,
    (b) => `\u202e#g=g1.${b}\u202c`,
    (b) => `#g=g1.।${b}`,
  ];
  const eight = forms.map((f) => f(body)).join(' ');
  khule(eight, 'aath roop wahi game khule');
  assert.equal(sharePasteMarkerCount(eight), 8, 'mix count 8');
  duplicate(`${eight} ${url}`, 'mix aath + ek = 9 duplicate');
  assert.equal(sharePasteMarkerCount(`${eight} ${url}`), 9,
    'mix count 9');
  const sevenPlusOther = [...forms.slice(0, 7).map((f) => f(body)),
    forms[7](b2)].join(' ');
  duplicate(sevenPlusOther, 'saat wahi + aathvaan doosra duplicate');
  const fake = '#g=g1.,AAAA';
  khule([...Array(7).fill(fake), url].join(' '),
    'saat nakli comma candidate + sahi 8th khule');
  duplicate([...Array(8).fill(fake), url].join(' '),
    'aath nakli comma candidate + sahi 9th duplicate');
});

test('kata/badla naye roop mein kabhi nahi (CRC pin)', () => {
  const forms = {
    'mile-jula-leading': (b) => `#g=g1.१2${b}`,
    'keycap-dev': (b) => `#g=g१\ufe0f\u20e3.${b}`,
    'combining-virama': (b) => `#g=g१\u094d.${b}`,
    'comma-leading': (b) => `#g=g1.,${b}`,
    'underscore-grouped': (b) => `#g=g1.${b.replace(/(.{8})/g, '$1_')}`,
    'superscript-leading': (b) => `#g=g1.¹²${b}`,
    'rlo-wrap': (b) => `\u202e#g=g1.${b}\u202c`,
    'danda-leading': (b) => `#g=g1.।${b}`,
  };
  for (const [label, form] of Object.entries(forms)) {
    for (const cut of [1, 3, 8, 20, 40]) {
      naKhule(form(b2.slice(0, -cut)), `${label} kata cut ${cut}`);
    }
    naKhule(form(badlaBody(b2)), `${label} badla`);
    khule(`${url} ${form(b2.slice(0, -8))}`,
      `sahi + ${label} kata khule`);
  }
});

test('innocent text editor landing + seema pin', () => {
  for (const input of ['score १.५ hai', '1_000 rupaye',
      '१,००० rupaye', 'level ¹² hai', 'g१। agla', 'khelo १२३',
      '१\ufe0f\u20e3 pehla', 'score 𝟏.𝟓 hai', '१। २। ३।',
      'g,1.5 hai', 'g_1.5 hai', 'g1,.5 hai', 'g1_.5 hai',
      'score ①.② hai', 'کھیلو ۱۲۳']) {
    assert.equal(parseLandingHash(input, { lang: 'hi' }).mode, 'edit',
      `editor landing ${JSON.stringify(input)}`);
    assert.equal(hasSharePasteMarker(input), false,
      `nishan nahi ${JSON.stringify(input)}`);
  }
  // Comma/underscore marker ke beech seema hai (space khulta
  // hai); sahi link ko nahi rokta.
  for (const [label, form] of [['comma-g-ank', `#g=g,1.${body}`],
      ['underscore-g-ank', `#g=g_1.${body}`],
      ['comma-ank-dot', `#g=g1,.${body}`],
      ['underscore-ank-dot', `#g=g1_.${body}`]]) {
    naKhule(form, `${label} seema`);
    khule(`${url} ${form.replace(body, b2)}`,
      `sahi + ${label} kata-jaisa`);
  }
  // Dash/slash ank-jodi separator seema (payload akshar).
  naKhule(`#g=g1.${body.slice(0, 28)}-${body.slice(28)}`,
    'dash separator seema');
  naKhule(`#g=g1.${body.slice(0, 28)}/${body.slice(28)}`,
    'slash separator seema');
  // ASCII ank chipka trailing payload hi hai (purana pin).
  naKhule(`${url}1`, 'ascii ank chipka trailing seema');
  // Payload ka aakhri ank keycap: chipka numbering jaisa
  // hat-ta hai, bacha payload CRC se hi khulta hai.
  khule(`#g=g1.${body.slice(0, -1)}${body.at(-1)}\ufe0f\u20e3`,
    'aakhri ank keycap CRC se khule');
  assert.match(shareSrc, /function skipLeadingPayloadJunk\(/);
  assert.match(shareSrc, /const ND_KEYCAP_RE =/);
  assert.match(shareSrc, /const ASCII_KEYCAP_MID_RE =/);
  assert.match(shareSrc, /joinedMixed/);
});
