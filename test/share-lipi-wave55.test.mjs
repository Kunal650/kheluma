// Wave 55 Task 338: share lipi aur — Wave 54 ke 9 Bharatiya
// lipi/Urdu ank ke aage bache hue ank-block, mixed-script
// ank, RTL chipka text, Devanagari viram, alag Unicode
// space/zero-width roop probe se jaanche. Probe mein asal
// bug mile: (1) Sinhala/Ol Chiki/Meetei/Brahmi/Sharada/
// Wancho aadi bache hue sab Nd ank-block marker 'g෧.' aur
// payload ank dono mein ginati se bahar the — akele chup/
// corrupt, doosra sahi game chhup jaata tha. Ab ASCII/
// fullwidth chhodkar sab 66 Nd block ek niyam par hain.
// (2) NEL (U+0085) aur Braille blank (U+2800) space marker
// todte the, encoded roop bhi. (3) Mongolian FVS, 206A-206F,
// annotation, Hangul filler jaise zero-width marker todte
// the, aur RLM/ALM/isolate jaise purane zero-width ke
// entity/uesc roop plain ke barabar nahi the. (4) Astral
// ank ke uesc surrogate/brace roop aur payload se pehle
// chipka astral numbering ank nahi khulta tha. Kata/badla
// kisi roop mein kabhi nahi khulta (CRC pin). Danda-dot
// Wave 54 ki seema hi hai. Sach: real phone/screen-reader
// UNTESTED, asal chat app paste UNTESTED, users 0, ₹0.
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
const one = (zero) => String.fromCodePoint(zero + 1);
const table = (zero) =>
  [...Array(10)].map((_, i) => String.fromCodePoint(zero + i));
const mapd = (b, zero) => {
  const t = table(zero);
  return b.replace(/[0-9]/g, (c) => t[+c]);
};
// ASCII/fullwidth chhodkar sab Unicode Nd ank-block (66).
const ZEROS = [
  0x660, 0x6f0, 0x7c0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66,
  0xbe6, 0xc66, 0xce6, 0xd66, 0xde6, 0xe50, 0xed0, 0xf20,
  0x1040, 0x1090, 0x17e0, 0x1810, 0x1946, 0x19d0, 0x1a80,
  0x1a90, 0x1b50, 0x1bb0, 0x1c40, 0x1c50, 0xa620, 0xa8d0,
  0xa900, 0xa9d0, 0xa9f0, 0xaa50, 0xabf0, 0x104a0, 0x10d30,
  0x11066, 0x110f0, 0x11136, 0x111d0, 0x112f0, 0x11450,
  0x114d0, 0x11650, 0x116c0, 0x11730, 0x118e0, 0x11950,
  0x11c50, 0x11d50, 0x11da0, 0x11f50, 0x16a60, 0x16ac0,
  0x16b50, 0x1d7ce, 0x1d7d8, 0x1d7e2, 0x1d7ec, 0x1d7f6,
  0x1e140, 0x1e2f0, 0x1e4f0, 0x1e950, 0x1fbf0,
];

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
// Halka pin: akele khule + gina jaaye + doosra na chhupe.
function halka(label, form) {
  khule(form(b2), `${label} akele khule`, 'Doosra Khel');
  assert.equal(sharePasteMarkerCount(form(b2)), 1, `${label} count 1`);
  assert.equal(hasSharePasteMarker(form(b2)), true, `${label} has`);
  assert.equal(isShareHash(form(b2)), true, `${label} isShareHash`);
  duplicate(`${url} ${form(b2)}`, `sahi + ${label} doosra chhupa nahi`);
  naKhule(form(b2.slice(0, -12)), `${label} kata akele`);
}

test('bug fix: sab 66 Nd ank-block marker khulta + gina jaata hai', () => {
  assert.equal(ZEROS.length, 66, 'Nd block ginati');
  for (const zero of ZEROS) {
    halka(`marker-U+${zero.toString(16)}`,
      (b) => `#g=g${one(zero)}.${b}`);
  }
  // Bharatiya lipi namune poore ek-parat niyam par.
  const indian = {
    sinhala: 0xde6, tibetan: 0xf20, limbu: 0x1946,
    lepcha: 0x1c40, olchiki: 0x1c50, saurashtra: 0xa8d0,
    meetei: 0xabf0, brahmi: 0x11066, sora: 0x110f0,
    chakma: 0x11136, sharada: 0x111d0, khudawadi: 0x112f0,
    newa: 0x11450, tirhuta: 0x114d0, modi: 0x11650,
    takri: 0x116c0, ahom: 0x11730, warang: 0x118e0,
    dives: 0x11950, bhaiksuki: 0x11c50, masaram: 0x11d50,
    gunjala: 0x11da0, wancho: 0x1e2f0, nagmundari: 0x1e4f0,
    tangsa: 0x16ac0, mro: 0x16a60, rohingya: 0x10d30,
    myanmar: 0x1040, mathbold: 0x1d7ce, segmented: 0x1fbf0,
  };
  for (const [name, zero] of Object.entries(indian)) {
    ekParat(`${name}-ank`, (b) => `#g=g${one(zero)}.${b}`);
    halka(`${name}-bare-chipka`, (b) => `khelog${one(zero)}.${b}`);
    halka(`${name}-space-colon`,
      (b) => `#g=g ${one(zero)} : ${b}`);
  }
});

test('bug fix: payload ank sab lipi + mixed-script ank', () => {
  for (const zero of ZEROS) {
    halka(`payload-U+${zero.toString(16)}`,
      (b) => `#g=g1.${mapd(b, zero)}`);
  }
  ekParat('payload-sinhala', (b) => `#g=g1.${mapd(b, 0xde6)}`);
  ekParat('payload-brahmi', (b) => `#g=g1.${mapd(b, 0x11066)}`);
  ekParat('payload-wancho', (b) => `#g=g1.${mapd(b, 0x1e2f0)}`);
  // Mixed-script: har ank alag lipi mein, baari-baari.
  const cycle = (zeros) => (b) => {
    let i = 0;
    return `#g=g1.${b.replace(/[0-9]/g,
      (c) => table(zeros[i++ % zeros.length])[+c])}`;
  };
  ekParat('payload-mixed-dev-bengali-urdu-tamil-ascii',
    (b) => {
      const tables = ['०१२३४५६७८९', '০১২৩৪৫৬৭৮৯',
        '۰۱۲۳۴۵۶۷۸۹', '௦௧௨௩௪௫௬௭௮௯', '0123456789'];
      let i = 0;
      return `#g=g1.${b.replace(/[0-9]/g,
        (c) => tables[i++ % tables.length][+c])}`;
    });
  ekParat('payload-mixed-sinhala-olchiki-brahmi',
    cycle([0xde6, 0x1c50, 0x11066]));
  // Marker ek lipi, payload ank doosri lipi.
  ekParat('marker-sinhala-payload-urdu',
    (b) => `#g=g${one(0xde6)}.${mapd(b, 0x6f0)}`);
  ekParat('marker-brahmi-payload-devanagari',
    (b) => `#g=g${one(0x11066)}.${mapd(b, 0x966)}`);
  // Chipke do ank, dono alag lipi (separator rescue).
  ekParat('chipke-ank-mixed', (b) => `#g=g1.${b.replace(
    /[0-9][0-9]/,
    (m) => '०१२३४५६७८९'[m[0]] + '০১২৩৪৫৬৭৮৯'[m[1]])}`);
  // Numbering ank chipka payload nahi banta, sahi khulta hai.
  khule(`#g=g1.${one(0x11066)}${body}`, 'leading brahmi numbering');
  khule(`#g=g1.१${String.fromCodePoint(0x11068)}${body}`,
    'leading mixed numbering');
  khule(`${url}१২`, 'trailing mixed numbering chipka');
  khule(`${url}${one(0x11066)}${String.fromCodePoint(0x11068)}`,
    'trailing brahmi numbering chipka');
});

test('bug fix: astral ank encoded + encoded-g/dot mixed', () => {
  ekParat('entity-brahmi', (b) => `#g=g&#x11067;.${b}`);
  ekParat('entity-dec-brahmi', (b) => `#g=g&#${0x11067};.${b}`);
  ekParat('pct-utf8-brahmi', (b) => `#g=g%F0%91%81%A7.${b}`);
  ekParat('qp-utf8-brahmi', (b) => `#g=g=F0=91=81=A7.${b}`);
  ekParat('uesc-surrogate-brahmi',
    (b) => `#g=g\\uD804\\uDC67.${b}`);
  ekParat('uesc-brace-brahmi', (b) => `#g=g\\u{11067}.${b}`);
  ekParat('entity-sinhala', (b) => `#g=g&#xde7;.${b}`);
  ekParat('pct-utf8-sinhala', (b) => `#g=g%E0%B7%A7.${b}`);
  const si1 = one(0xde6);
  ekParat('qp-soft-g-sinhala', (b) => `#g=g=\n${si1}.${b}`);
  ekParat('qp-soft-sinhala-dot', (b) => `#g=g${si1}=\n.${b}`);
  ekParat('qp-soft-bare-sinhala', (b) => `g=\n${si1}.${b}`);
  // Encoded g/dot ke saath plain naya ank (variant fold).
  ekParat('pct-g-plain-sinhala', (b) => `#g=%67${si1}.${b}`);
  ekParat('pct-dot-plain-sinhala', (b) => `#g=g${si1}%2E${b}`);
  ekParat('qp-g-plain-sinhala', (b) => `#g==67${si1}.${b}`);
  ekParat('entity-g-plain-sinhala', (b) => `#g=&#103;${si1}.${b}`);
});

test('RTL chipka text: Urdu/Hebrew/NKo/Adlam', () => {
  ekParat('urdu-before-chipka', (b) => `کھیلو#g=g1.${b}`);
  ekParat('urdu-bare-chipka', (b) => `کھیلوg1.${b}`);
  ekParat('urdu-after-chipka', (b) => `#g=g1.${b}کھیلو`);
  halka('hebrew-bare-chipka', (b) => `שחקg1.${b}`);
  halka('rlm-marker', (b) => `#g=g\u200f1.${b}`);
  halka('rli-payload-beech',
    (b) => `#g=g1.${b.slice(0, 20)}\u2067${b.slice(20)}\u2069`);
  halka('alm-marker', (b) => `#\u061cg=g1.${b}`);
  halka('isolate-wrap', (b) => `\u2067${BASE}#g=g1.${b}\u2069`);
  halka('urdu-sentence',
    (b) => `یہ گیم کھیلو: ${BASE}#g=g1.${b}۔ شکریہ`);
  halka('urdu-numbering-before',
    (b) => `۱۲۳ ${BASE}#g=g1.${b}`);
  khule(`${url}۱۲`, 'urdu ank trailing chipka numbering');
  ekParat('nko-ank-rtl', (b) => `#g=g${one(0x7c0)}.${b}`);
  ekParat('adlam-ank-rtl', (b) => `#g=g${one(0x1e950)}.${b}`);
});

test('Devanagari viram: danda aas-paas, virama beech mein', () => {
  halka('danda-dono-taraf', (b) => `।${BASE}#g=g1.${b}।`);
  halka('double-danda-baad', (b) => `${BASE}#g=g1.${b}॥`);
  halka('abbrev-baad', (b) => `${BASE}#g=g1.${b}॰`);
  halka('hindi-vaakya-danda',
    (b) => `खेलो। ${BASE}#g=g1.${b}। खेलकर बताओ`);
  ekParat('virama-payload-beech',
    (b) => `#g=g1.${b.slice(0, 20)}्${b.slice(20)}`);
  ekParat('hindi-chipka-bare', (b) => `खेलोg1.${b}`);
  halka('hindi-chipka-url', (b) => `खेलो${BASE}#g=g1.${b}`);
  halka('devanagari-ank-colon', (b) => `#g=g१:${b}`);
});

test('bug fix: NEL/Braille space + bache zero-width roop', () => {
  ekParat('nel-space-marker', (b) => `#g=g\u00851.${b}`);
  ekParat('braille-blank-marker', (b) => `#g=g\u28001.${b}`);
  halka('nel-payload-beech',
    (b) => `#g=g1.${b.slice(0, 20)}\u0085${b.slice(20)}`);
  halka('braille-payload-beech',
    (b) => `#g=g1.${b.slice(0, 20)}\u2800${b.slice(20)}`);
  ekParat('entity-nel', (b) => `#g=g&#133;1.${b}`);
  ekParat('pct-utf8-nel', (b) => `#g=g%C2%851.${b}`);
  ekParat('qp-utf8-nel', (b) => `#g=g=C2=851.${b}`);
  ekParat('uesc-nel', (b) => `#g=g\\u00851.${b}`);
  ekParat('entity-braille', (b) => `#g=g&#x2800;1.${b}`);
  ekParat('pct-utf8-braille', (b) => `#g=g%E2%A0%801.${b}`);
  // Baaki unicode space plain marker mein (pin).
  for (const cp of [0x2007, 0x1680, 0xa0, 0x202f, 0x205f,
      0x3000, 0xb, 0xc, 0x2028, 0x2029]) {
    halka(`space-U+${cp.toString(16)}`,
      (b) => `#g=g${String.fromCodePoint(cp)}1.${b}`);
  }
  // Bache hue zero-width/format marker mein.
  ekParat('mongolian-fvs-marker', (b) => `#g=g\u180b1.${b}`);
  ekParat('inhibit-206a-marker', (b) => `#g=g\u206a1.${b}`);
  for (const cp of [0x180f, 0x206f, 0xfff9, 0x3164, 0xffa0,
      0x115f, 0x1160, 0x17b4, 0x17b5, 0x1bca0, 0x1d173]) {
    halka(`zw-U+${cp.toString(16)}`,
      (b) => `#g=g${String.fromCodePoint(cp)}1.${b}`);
    halka(`zw-payload-U+${cp.toString(16)}`,
      (b) => `#g=g1.${b.slice(0, 20)}` +
        `${String.fromCodePoint(cp)}${b.slice(20)}`);
  }
  // Purane zero-width ke encoded roop plain ke barabar.
  ekParat('entity-rlm', (b) => `#g=g&#x200f;1.${b}`);
  ekParat('entity-alm', (b) => `#g=g&#x61c;1.${b}`);
  for (const cp of [0x200e, 0x202a, 0x202e, 0x2066, 0x2069,
      0x34f, 0x180e, 0x2060]) {
    const hex = cp.toString(16);
    halka(`entity-zw-${hex}`, (b) => `#g=g&#x${hex};1.${b}`);
    halka(`uesc-zw-${hex}`,
      (b) => `#g=g\\u${hex.padStart(4, '0')}1.${b}`);
  }
  ekParat('entity-fvs', (b) => `#g=g&#x180b;1.${b}`);
  ekParat('entity-206a', (b) => `#g=g&#x206a;1.${b}`);
});

test('budget ginati naye roop mix exact 8/9', () => {
  const forms = [
    (b) => `#g=g1.${b}`,
    (b) => `#g=g${one(0xde6)}.${b}`,
    (b) => `#g=g${one(0x11066)}.${b}`,
    (b) => `#g=g\u00851.${b}`,
    (b) => `#g=g\u28001.${b}`,
    (b) => `#g=g\u180b1.${b}`,
    (b) => `#g=g&#x11067;.${b}`,
    (b) => `کھیلوg1.${b}`,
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
  const fake = `#g=g${one(0xde6)}.AAAA`;
  khule([...Array(7).fill(fake), url].join(' '),
    'saat nakli sinhala + sahi 8th khule');
  duplicate([...Array(8).fill(fake), url].join(' '),
    'aath nakli sinhala + sahi 9th duplicate');
});

test('kata/badla naye roop mein kabhi nahi (CRC pin)', () => {
  const forms = {
    'sinhala-ank': (b) => `#g=g${one(0xde6)}.${b}`,
    'brahmi-ank': (b) => `#g=g${one(0x11066)}.${b}`,
    'nel-space': (b) => `#g=g\u00851.${b}`,
    'fvs-zw': (b) => `#g=g\u180b1.${b}`,
    'mixed-payload': (b) => `#g=g1.${mapd(b, 0x1c50)}`,
    'urdu-chipka': (b) => `کھیلوg1.${b}`,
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

test('innocent text editor landing waisi ki waisi', () => {
  for (const input of ['score ෧.෫ hai', 'price ᱑.᱕ hai',
      'کھیلو ۱۲۳', 'level g1। agla', '𝐠𝟏.5 hai',
      'g⠀5 hai', 'version g\\1.5', 'khelog෧.5',
      'score 𑁧.𑁫 hai', '&#x11067;', 'g\\u{11067}5 hai']) {
    assert.equal(parseLandingHash(input, { lang: 'hi' }).mode, 'edit',
      `editor landing ${JSON.stringify(input)}`);
    assert.equal(hasSharePasteMarker(input), false,
      `nishan nahi ${JSON.stringify(input)}`);
  }
});

test('seema pin: danda-dot/circled/math-g nahi khulta', () => {
  // Viram-chihn dot ki jagah Wave 54 ki seema hi hai:
  // wajah ke saath invalid, sahi link ko nahi rokta.
  for (const [label, dot] of [['danda', '।'], ['double-danda', '॥'],
      ['abbrev', '॰'], ['arabic-fullstop', '۔'],
      ['sinhala-kunddaliya', '෴'], ['tibetan-shad', '།'],
      ['myanmar-section', '။']]) {
    naKhule(`#g=g1${dot}${body}`, `${label}-dot seema`);
    khule(`${url} #g=g1${dot}${b2}`, `sahi + ${label}-dot kata-jaisa`);
    assert.equal(
      parseLandingHash(`g1${dot}${body}`, { lang: 'hi' }).mode,
      'edit', `${label}-dot bare seema editor`);
  }
  naKhule(`#g=g①.${body}`, 'circled marker seema');
  naKhule(`#g=g¹.${body}`, 'superscript marker seema');
  naKhule(`#g=g₁.${body}`, 'subscript marker seema');
  naKhule(`#g=g⑴.${body}`, 'paren marker seema');
  naKhule(`#g=gⅠ.${body}`, 'roman marker seema');
  naKhule(`#g=𝐠𝟏.${body}`, 'math-bold g seema');
  khule(`${url} #g=𝐠𝟏.${b2}`, 'sahi + math-bold kata-jaisa');
  naKhule(`#g=g\uFFFC1.${body}`, 'object-replacement seema');
  assert.match(shareSrc, /const DIGIT_BLOCK_ZEROS = \[/);
  assert.match(shareSrc, /function foldDigitOne\(s\)/);
  assert.match(shareSrc, /const QP_ONE_RE = new RegExp\(/);
});
