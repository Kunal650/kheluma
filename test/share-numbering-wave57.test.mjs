// Wave 57 Task 348: share numbering aur — "1." "1)"
// "(1)" "१." "१)" Roman ank (i. ii.), akshar numbering
// (a. b.), bullet •/-/*, numbering ke baad link agli
// line par, numbering bina space chipki, do numbered
// link (ek sahi ek kata — CRC faisla), kata/badla link
// kisi numbering roop mein kabhi na khule.
// Probe mein asal bug mile: (1) dot ke baad ASCII/Roman/
// akshar numbering segment chipka (#g=g1.1.<body>,
// g1.ii.<body>, g1.a.<body>, g1.(1)<body>) sahi link
// todta tha; Devanagari numbering chalta tha. (2)
// Numbering bina space chipki bare marker (1g1.<body>,
// ag1.<body>, khel1g1.<body>) gina hi nahi jaata tha —
// sahi link ke saath doosra game chhup jaata tha, kata
// roop chup editor landing tha. (3) Trailing numbering
// chipki (<link>1., <link>a., <link>1-, <link>2. khelo)
// aur payload shuru mein chipki numbering (g1.1<body>,
// g1.ii<body>) sahi link todti thi. Fix src/share.js
// mein hai (gluedBarePrefix, pehle chhote segment
// chhodkar candidate, numberingLens strip candidate) —
// sab extra candidate hain, CRC faisla karta hai.
// Bina viram chipka ASCII ank (<link>1) purani seema hi
// hai. Sach: real phone/screen-reader UNTESTED, asal
// chat app paste UNTESTED, users 0, ₹0, pilot gate 0/10.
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

test('numbering pehle: 1. 1) (1) १. १) roman akshar bullet', () => {
  for (const n of ['1.', '1)', '(1)', '[1]', '1]', '1:', '१.', '१)',
      '(१)', 'i.', 'ii.', 'iv.', 'I.', 'II.', 'a.', 'b.', 'a)', '(a)',
      'A.', 'B)', 'क.', 'ख)', '•', '◦', '▪', '▸', '·', '●', '-',
      '*', '–', '—', '१२.', '12.', '१२)', '(१२)']) {
    halka(`pehle-space-${n}`, (b) => `${n} #g=g1.${b}`);
  }
  ekParat('pehle-1-dot', (b) => `1. #g=g1.${b}`);
  ekParat('pehle-1-paren', (b) => `1) #g=g1.${b}`);
  ekParat('pehle-paren-1', (b) => `(1) #g=g1.${b}`);
  ekParat('pehle-dev-dot', (b) => `१. #g=g1.${b}`);
  ekParat('pehle-dev-paren', (b) => `१) #g=g1.${b}`);
  ekParat('pehle-roman-ii', (b) => `ii. #g=g1.${b}`);
  ekParat('pehle-akshar-a', (b) => `a. #g=g1.${b}`);
  ekParat('pehle-bullet', (b) => `• #g=g1.${b}`);
  ekParat('pehle-dash-bullet', (b) => `- #g=g1.${b}`);
  ekParat('pehle-star-bullet', (b) => `* #g=g1.${b}`);
  khule(`1. Paste Wala khelo: ${url}`, 'numbering + naam + link');
  khule(`• Paste Wala\n${url}`, 'bullet + naam agli line link');
});

test('numbering bina space chipki: url/hash/bare ke saath', () => {
  for (const n of ['1.', '1)', '(1)', '१.', '१)', 'i.', 'ii.', 'a.',
      'b)', '•', '-', '*', '12.', 'क.']) {
    halka(`chipki-url-${n}`, (b) => `${n}${BASE}#g=g1.${b}`);
    halka(`chipki-hash-${n}`, (b) => `${n}#g=g1.${b}`);
    halka(`chipki-bare-${n}`, (b) => `${n}g1.${b}`);
  }
  // Bug fix: bina viram chipki numbering bare marker ke
  // peeche (1g1. / ag1. / khel1g1.) gina jaata hai.
  ekParat('chipki-bare-1g1', (b) => `1g1.${b}`);
  ekParat('chipki-bare-ag1', (b) => `ag1.${b}`);
  ekParat('chipki-bare-iig1', (b) => `iig1.${b}`);
  ekParat('chipki-bare-khel1g1', (b) => `khel1g1.${b}`);
  ekParat('chipki-bare-12g1', (b) => `12g1.${b}`);
  khule(`१g1.${body}`, 'chipki bare dev ank');
  khule(`viiig1.${body}`, 'chipki bare roman viii');
  khule(`score 1g1.${body}`, 'vaakya mein chipki bare');
});

test('numbering ke baad link agli line par', () => {
  for (const n of ['1.', '1)', '(1)', '१.', '१)', 'i.', 'ii.', 'a.',
      'b)', '•', '-', '*', 'क.']) {
    halka(`agli-line-${n}`, (b) => `${n}\n#g=g1.${b}`);
    khule(`${n}\n${url}`, `agli line url ${n}`);
    khule(`${n}\ng1.${body}`, `agli line bare ${n}`);
  }
  khule(`1. Paste Wala\n${url}`, 'numbering naam agli line');
  khule(`1.\nPaste Wala\n${url}`, 'numbering agli line naam link');
  khule(`  1. ${url}`, 'indent numbering');
  khule(`1.\t${url}`, 'tab numbering');
  khule(`- pehla\n  - ${url}`, 'nested bullet');
});

test('bug fix: dot ke baad numbering segment chipka', () => {
  for (const n of ['1.', '1)', '(1)', '[1]', '1]', '1:', '१.', '१)',
      '(१)', 'i.', 'ii.', 'iv.', 'viii.', 'I.', 'II.', 'a.', 'b.',
      'a)', '(a)', 'A.', 'B)', 'क.', '•', '-', '*', '1-', '12.',
      '१२.', '1234.']) {
    halka(`dot-baad-${n}`, (b) => `#g=g1.${n}${b}`);
    khule(`#g=g1.${n} ${body}`, `dot baad space ${n}`);
  }
  ekParat('dot-baad-1-dot', (b) => `#g=g1.1.${b}`);
  ekParat('dot-baad-paren-1', (b) => `#g=g1.(1)${b}`);
  ekParat('dot-baad-dev-dot', (b) => `#g=g1.१.${b}`);
  ekParat('dot-baad-roman-ii', (b) => `#g=g1.ii.${b}`);
  ekParat('dot-baad-akshar-a', (b) => `#g=g1.a.${b}`);
  ekParat('dot-baad-bullet', (b) => `#g=g1.•${b}`);
  // Do numbering / numbering + shabd dot ke baad.
  khule(`#g=g1.1.a.${body}`, 'dot baad do numbering');
  khule(`#g=g1.1.khelo ${body}`, 'dot baad numbering shabd');
  khule(`#g=g1.•khelo ${body}`, 'dot baad bullet shabd');
  khule(`#g=g1.1g1.${body}`, 'dot baad 1g1 numbering');
  khule(`1g1.1.${body}`, 'chipki bare + dot baad numbering');
  assert.equal(hasSharePasteMarker(`1g1.1.${body}`), true,
    'chipki bare dot-baad numbering has sach');
  assert.equal(isShareHash(`1g1.1.${body}`), true,
    'chipki bare dot-baad numbering isShareHash sach');
  // Payload beech numbering segment.
  khule(`#g=g1.${body.slice(0, 20)} 2. ${body.slice(20)}`,
    'beech numbering segment');
  khule(`#g=g1.${body.slice(0, 20)} • ${body.slice(20)}`,
    'beech bullet segment');
  khule(`#g=g1.${body.slice(0, 20)} ii. ${body.slice(20)}`,
    'beech roman segment');
});

test('bug fix: chipki numbering payload shuru/aakhir mein', () => {
  ekParat('shuru-chipki-1', (b) => `#g=g1.1${b}`);
  ekParat('shuru-chipki-12', (b) => `#g=g1.12${b}`);
  ekParat('shuru-chipki-a', (b) => `#g=g1.a${b}`);
  ekParat('shuru-chipki-ii', (b) => `#g=g1.ii${b}`);
  ekParat('shuru-chipki-1-dash', (b) => `#g=g1.1-${b}`);
  ekParat('shuru-chipki-a-dash', (b) => `#g=g1.a-${b}`);
  khule(`#g=g1.viii${body}`, 'shuru chipki viii');
  khule(`#g=g1.1234${body}`, 'shuru chipki 1234');
  ekParat('aakhir-chipki-1-dot', (b) => `#g=g1.${b}1.`);
  ekParat('aakhir-chipki-a-dot', (b) => `#g=g1.${b}a.`);
  ekParat('aakhir-chipki-ii-dot', (b) => `#g=g1.${b}ii.`);
  ekParat('aakhir-chipki-1-paren', (b) => `#g=g1.${b}1)`);
  ekParat('aakhir-chipki-1-dash', (b) => `#g=g1.${b}1-`);
  khule(`${url}12.`, 'aakhir chipki 12.');
  khule(`${url}1:`, 'aakhir chipki 1:');
  khule(`${url}1]`, 'aakhir chipki 1]');
  khule(`${url}a-`, 'aakhir chipki a-');
  khule(`${url}ii-`, 'aakhir chipki ii-');
  khule(`${url} (2)`, 'aakhir paren numbering');
  khule(`${url}•`, 'aakhir bullet chipki');
  khule(`${url}2. khelo`, 'aakhir agla item chipki');
  khule(`${url}2.khelo`, 'aakhir agla item shabd chipki');
  khule(`#g=g1.1${body}2.`, 'dono taraf chipki numbering');
  khule(`#g=g1.1.${body}2.`, 'dot baad + aakhir numbering');
});

test('do numbered link: CRC faisla, doosra chhupa nahi', () => {
  khule(`1. ${url}\n2. ${url2.slice(0, -12)}`,
    'list sahi + kata, sahi khule');
  khule(`1. ${kata}\n2. ${url2}`, 'list kata + sahi khule',
    'Doosra Khel');
  duplicate(`1. ${url}\n2. ${url2}`, 'list do sahi duplicate');
  khule(`1. ${url}\n2. ${url}`, 'list wahi do baar khule');
  khule(`• ${url}\n• ${url2.slice(0, -12)}`, 'bullet sahi + kata');
  duplicate(`• ${url}\n• ${url2}`, 'bullet do sahi duplicate');
  khule(`i. ${url}\nii. ${url2.slice(0, -12)}`, 'roman sahi + kata');
  duplicate(`i. ${url}\nii. ${url2}`, 'roman do sahi duplicate');
  khule(`a. ${url}\nb. ${url2.slice(0, -12)}`, 'akshar sahi + kata');
  duplicate(`a. ${url}\nb. ${url2}`, 'akshar do sahi duplicate');
  khule(`१. ${url}\n२. ${url2.slice(0, -12)}`, 'dev sahi + kata');
  duplicate(`१. ${url}\n२. ${url2}`, 'dev do sahi duplicate');
  khule(`1.\n${url}\n2.\n${url2.slice(0, -12)}`,
    'agli line list sahi + kata');
  duplicate(`1.\n${url}\n2.\n${url2}`, 'agli line list do sahi');
  khule(`- ${url}\n- ${url2.slice(0, -12)}`, 'dash sahi + kata');
  khule(`* ${url}\n* ${url2.slice(0, -12)}`, 'star sahi + kata');
  // Bug fix: chipki bare doosra game chhupta nahi.
  duplicate(`${url} 1g1.${b2}`, 'sahi + chipki bare doosra');
  duplicate(`${url} ag1.${b2}`, 'sahi + akshar chipki doosra');
  duplicate(`${url} khel1g1.${b2}`, 'sahi + naam-ank chipki doosra');
  khule(`${url} 1g1.${b2.slice(0, -12)}`, 'sahi + chipki kata khule');
  duplicate(`1. ${url} 2. #g=g1.1.${b2}`,
    'sahi + dot-baad numbering doosra');
  khule(`1. ${url} 2. #g=g1.1.${b2.slice(0, -12)}`,
    'sahi + dot-baad numbering kata khule');
});

test('markdown/quote/checkbox numbering roop', () => {
  halka('markdown-link', (b) => `1. [khel](${BASE}#g=g1.${b})`);
  halka('checkbox', (b) => `- [ ] #g=g1.${b}`);
  halka('checkbox-x', (b) => `- [x] #g=g1.${b}`);
  khule(`- [ ]${url}`, 'checkbox chipki url');
  khule(`**1.** ${url}`, 'bold numbering');
  khule(`**•** ${url}`, 'bold bullet');
  khule(`__1.__ ${url}`, 'underline numbering');
  khule(`> 1. ${url}`, 'quote numbering');
  khule(`>${url}`, 'quote chipki');
  khule(`#1.g=g1.${body}`, 'hash numbering');
  khule(`#•g=g1.${body}`, 'hash bullet');
  khule(`1. a. ${url}`, 'do numbering pehle');
  khule(`1.a.${url}`, 'do numbering chipki');
  khule(`• 1. ${url}`, 'bullet + numbering');
  khule(`1. • ${url}`, 'numbering + bullet');
});

test('budget ginati numbering mix exact 8/9', () => {
  const forms = [
    (b) => `1. #g=g1.${b}`,
    (b) => `#g=g1.1.${b}`,
    (b) => `• #g=g1.${b}`,
    (b) => `ii. #g=g1.${b}`,
    (b) => `a) #g=g1.${b}`,
    (b) => `१. #g=g1.${b}`,
    (b) => `- #g=g1.${b}`,
    (b) => `#g=g1.${b}1.`,
  ];
  const eight = forms.map((f) => f(body)).join('\n');
  khule(eight, 'aath numbering roop wahi game khule');
  assert.equal(sharePasteMarkerCount(eight), 8, 'mix count 8');
  duplicate(`${eight}\n9. ${url}`, 'mix aath + ek = 9 duplicate');
  assert.equal(sharePasteMarkerCount(`${eight}\n9. ${url}`), 9,
    'mix count 9');
  const sevenPlusOther = [...forms.slice(0, 7).map((f) => f(body)),
    forms[7](b2)].join('\n');
  duplicate(sevenPlusOther, 'saat wahi + aathvaan doosra duplicate');
});

test('kata/badla numbering roop mein kabhi nahi (CRC pin)', () => {
  const forms = {
    'pehle-1-dot': (b) => `1. #g=g1.${b}`,
    'pehle-paren': (b) => `(1) #g=g1.${b}`,
    'pehle-dev': (b) => `१. #g=g1.${b}`,
    'pehle-roman': (b) => `ii. #g=g1.${b}`,
    'pehle-akshar': (b) => `a. #g=g1.${b}`,
    'pehle-bullet': (b) => `• #g=g1.${b}`,
    'pehle-dash': (b) => `- #g=g1.${b}`,
    'pehle-star': (b) => `* #g=g1.${b}`,
    'agli-line': (b) => `1.\n#g=g1.${b}`,
    'chipki-url': (b) => `1.${BASE}#g=g1.${b}`,
    'chipki-bare-1g1': (b) => `1g1.${b}`,
    'chipki-bare-ag1': (b) => `ag1.${b}`,
    'dot-baad-1': (b) => `#g=g1.1.${b}`,
    'dot-baad-roman': (b) => `#g=g1.ii.${b}`,
    'dot-baad-akshar': (b) => `#g=g1.a.${b}`,
    'shuru-chipki': (b) => `#g=g1.1${b}`,
    'aakhir-chipki': (b) => `#g=g1.${b}1.`,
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

test('innocent numbering text + seema pin', () => {
  for (const input of ['1. pehla 2. doosra', 'a. b. c.',
      'i. ii. iii.', '• bullet point', '- dash wala',
      '* star wala', '१. पहला २. दूसरा', '(1) note hai',
      '1) ek 2) do', 'score 1.5 hai', 'क. ख. ग.',
      '1g1.5 hai', 'ag1.5 hai', 'level1g1. hai',
      'score ag1.5', '1. 2. 3. ginati']) {
    assert.equal(parseLandingHash(input, { lang: 'hi' }).mode, 'edit',
      `editor landing ${JSON.stringify(input)}`);
    assert.equal(hasSharePasteMarker(input), false,
      `nishan nahi ${JSON.stringify(input)}`);
  }
  // Bina viram chipka ASCII ank purani seema hi hai
  // (payload ka ank ho sakta hai); sahi link ko nahi rokta.
  naKhule(`${url}1`, 'ascii ank chipki trailing seema');
  khule(`${url} ${url2}1`, 'sahi + trailing-ank kata-jaisa');
  // Entity bina semi seema Wave 54 pin barkarar.
  naKhule(`#g=g1&#465${body}`, 'entity-nosemi ank-body seema');
  assert.match(shareSrc, /function gluedBarePrefix\(/);
  assert.match(shareSrc, /joinedDrop/);
  assert.match(shareSrc, /const numberingLens =/);
});
