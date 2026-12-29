// Wave 54 Task 333: share encoded aur — Wave 52/53 ke baad
// encoded/paste roop ke aur kinare probe se jaanche:
// markdown-escape, doosri Bharatiya lipi/Urdu ank, QP soft
// break + QP UTF-8, unicode-space encoded, keycap marker,
// bina-semicolon entity, payload-poora-encoded, wrap roop.
// Probe mein asal bug mile: (1) '\#g\=g1\....' markdown-
// escaped link chup editor par girta tha aur doosra sahi
// game chhup jaata tha. (2) Bengali/Punjabi/Gujarati/
// Tamil/Telugu/Kannada/Malayalam/Odia/Urdu ank 'g১.' akele
// nahi khulta tha, ginati 0 thi, payload ke woh ank bhi
// corrupt girte the — Hindi/Arabic ank khulta tha. (3) QP
// soft break marker ke beech 'g=\n1.' aur QP UTF-8
// '=E0=A5=A7' ginati se bahar the. (4) Thin-space jaise
// unicode space ke entity/uesc/percent roop plain ke
// barabar nahi the. (5) Keycap 'g1️⃣.' mein ank hi ud
// jaata tha. Ab ek parat har roop khulta + gina jaata hai.
// Kata/badla kisi roop mein kabhi nahi khulta (CRC pin).
// Sach: real phone/screen-reader UNTESTED, asal chat app
// paste UNTESTED, users 0, revenue ₹0, pilot 0/10.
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
const payload = new URL(url).hash.slice(3);
const body = payload.slice(3);
const b2 = new URL(url2).hash.slice(6);
const kata = url.slice(0, -12);
const badlaBody = (b) =>
  b.slice(0, -3) + (b.at(-3) === 'A' ? 'B' : 'A') + b.slice(-2);
const pct = (s) => [...s].map((c) =>
  '%' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')).join('');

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

test('bug fix: markdown-escaped link chup editor nahi', () => {
  ekParat('md-escaped', (b) => `\\#g\\=g1\\.${b}`);
  ekParat('md-escaped-bare', (b) => `g1\\.${b}`);
  ekParat('md-esc-payload', (b) =>
    `#g=g1.${b.replace(/_/g, '\\_').replace(/-/g, '\\-')}`);
  ekParat('md-esc-slashes', (b) =>
    `https\\:\\/\\/kunal650.github.io\\/kheluma\\/#g=g1.${b}`);
});

test('bug fix: Bharatiya lipi/Urdu ank marker + payload', () => {
  const ones = {
    bengali: '১', punjabi: '੧', gujarati: '૧', odia: '୧',
    tamil: '௧', telugu: '౧', kannada: '೧', malayalam: '൧',
    urdu: '۱',
  };
  for (const [name, one] of Object.entries(ones)) {
    ekParat(`${name}-ank`, (b) => `#g=g${one}.${b}`);
  }
  ekParat('bengali-bare-chipka', (b) => `khelog১.${b}`);
  const mapd = (b, table) => b.replace(/[0-9]/g, (c) => table[+c]);
  ekParat('payload-bengali-ank', (b) =>
    `#g=g1.${mapd(b, '০১২৩৪৫৬৭৮৯')}`);
  ekParat('payload-urdu-ank', (b) =>
    `#g=g1.${mapd(b, '۰۱۲۳۴۵۶۷۸۹')}`);
  ekParat('payload-tamil-ank', (b) =>
    `#g=g1.${mapd(b, '௦௧௨௩௪௫௬௭௮௯')}`);
  // Encoded roop bhi plain ke barabar.
  ekParat('entity-bengali', (b) => `#g=g&#x9e7;.${b}`);
  ekParat('uesc-bengali', (b) => `#g=g\\u09e7.${b}`);
  ekParat('pct-utf8-bengali', (b) => `#g=g%E0%A7%A7.${b}`);
  ekParat('pct-utf8-urdu', (b) => `#g=g%DB%B1.${b}`);
  ekParat('entity-urdu', (b) => `#g=g&#x6f1;.${b}`);
});

test('bug fix: QP soft break + QP UTF-8', () => {
  ekParat('qp-softbreak-marker', (b) => `#g=g=\r\n1.${b}`);
  ekParat('qp-softbreak-dot', (b) => `#g=g1=\n.${b}`);
  ekParat('qp-softbreak-bare', (b) => `g=\n1.${b}`);
  ekParat('qp-softbreak-tab', (b) => `#g=g=\t\n1.${b}`);
  ekParat('qp-utf8-hindi-ank', (b) => `#g=g=E0=A5=A7.${b}`);
  ekParat('qp-utf8-bengali-ank', (b) => `#g=g=E0=A7=A7.${b}`);
  ekParat('qp-utf8-fullwidth', (b) =>
    `#g==EF=BD=87=EF=BC=91=EF=BC=8E${b}`);
  ekParat('qp-utf8-thin-space', (b) => `#g=g=E2=80=891.${b}`);
  // Plain wrap '#g=\n g1.' soft break nahi hai, waisa hi khule.
  khule(`${BASE}#g=\n${payload}`, 'plain break #g= ke baad');
});

test('bug fix: unicode-space encoded plain ke barabar', () => {
  ekParat('thin-entity', (b) => `#g=g&#8201;1.${b}`);
  ekParat('thin-uesc', (b) => `#g=g\\u20091.${b}`);
  ekParat('thin-pct-utf8', (b) => `#g=g%E2%80%891.${b}`);
  ekParat('thin-named', (b) => `#g=g&thinsp;1.${b}`);
  ekParat('ensp-named', (b) => `#g=g&ensp;1.${b}`);
  ekParat('narrow-nbsp-entity', (b) => `#g=g&#8239;1.${b}`);
  ekParat('line-sep-entity', (b) => `#g=g&#8232;1.${b}`);
  ekParat('line-sep-pct-utf8', (b) => `#g=g%E2%80%A81.${b}`);
});

test('bug fix: keycap marker ank + bina-semicolon entity', () => {
  ekParat('keycap-marker', (b) => `#g=g1\ufe0f\u20e3.${b}`);
  ekParat('keycap-bare', (b) => `g1\ufe0f\u20e3.${b}`);
  ekParat('hash-keycap', (b) => `#\ufe0f\u20e3g=g1.${b}`);
  // Chipka keycap ank payload nahi hai, waisa hi khule.
  khule(`${url}1\ufe0f\u20e3`, 'keycap chipka ank nahi');
  ekParat('entity-nosemi-dot', (b) => `#g=g1&#46${b}`);
  ekParat('entity-nosemi-hex', (b) => `#g=g1&#x2e${b}`);
  ekParat('entity-nosemi-eq', (b) => `#g&#61g1.${b}`);
});

test('payload poora encoded + wrap roop pin', () => {
  ekParat('payload-pct-all', (b) => `#g=g1.${pct(b)}`);
  ekParat('payload-qp-all', (b) => `#g=g1.${[...b].map((c) =>
    '=' + c.charCodeAt(0).toString(16).toUpperCase()
      .padStart(2, '0')).join('')}`);
  ekParat('payload-entity-all', (b) => `#g=g1.${[...b].map((c) =>
    `&#${c.charCodeAt(0)};`).join('')}`);
  ekParat('payload-uesc-all', (b) => `#g=g1.${[...b].map((c) =>
    '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).join('')}`);
  ekParat('payload-xesc-all', (b) => `#g=g1.${[...b].map((c) =>
    '\\x' + c.charCodeAt(0).toString(16).padStart(2, '0')).join('')}`);
  ekParat('md-link', (b) => `[khelo](${BASE}#g=g1.${b})`);
  ekParat('angle-wrap', (b) => `<${BASE}#g=g1.${b}>`);
  ekParat('html-anchor', (b) =>
    `<a href="${BASE}#g=g1.${b}">khelo</a>`);
  ekParat('whatsapp-bold', (b) => `*${BASE}#g=g1.${b}*`);
  ekParat('codefence', (b) => '```\n' + BASE + '#g=g1.' + b + '\n```');
  ekParat('email-quote-wrap', (b) =>
    `> ${BASE}#g=g1.${b.slice(0, 30)}\n> ${b.slice(30)}`);
  ekParat('crlf-wrap76', (b) =>
    (BASE + '#g=g1.' + b).replace(/(.{76})/g, '$1\r\n'));
});

test('budget ginati naye roop mix exact 8/9', () => {
  const forms = [
    (b) => `#g=g1.${b}`,
    (b) => `\\#g\\=g1\\.${b}`,
    (b) => `#g=g১.${b}`,
    (b) => `#g=g=\r\n1.${b}`,
    (b) => `#g=g&#8201;1.${b}`,
    (b) => `#g=g1\ufe0f\u20e3.${b}`,
    (b) => `#g=g=E0=A5=A7.${b}`,
    (b) => `#g=g1&#46${b}`,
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
  // Nakli naya-roop candidate bhi budget bharta hai.
  const fake = '#g=g১.AAAA';
  khule([...Array(7).fill(fake), url].join(' '),
    'saat nakli bengali + sahi 8th khule');
  duplicate([...Array(8).fill(fake), url].join(' '),
    'aath nakli bengali + sahi 9th duplicate');
});

test('kata/badla naye roop mein kabhi nahi (CRC pin)', () => {
  const forms = {
    'md-escaped': (b) => `\\#g\\=g1\\.${b}`,
    'bengali-ank': (b) => `#g=g১.${b}`,
    'qp-softbreak': (b) => `#g=g=\r\n1.${b}`,
    'thin-entity': (b) => `#g=g&#8201;1.${b}`,
    'keycap': (b) => `#g=g1\ufe0f\u20e3.${b}`,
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
  for (const input of ['king\\=31\\.5', 'price \\#5 hai',
      'score ১.৫ hai', '1\ufe0f\u20e3 pehla', 'a=b\nc',
      'path C:\\games\\khel', '&#8201;', 'version g\\1.5',
      'king=31.5', '100%25 sure']) {
    assert.equal(parseLandingHash(input, { lang: 'hi' }).mode, 'edit',
      `editor landing ${JSON.stringify(input)}`);
    assert.equal(hasSharePasteMarker(input), false,
      `nishan nahi ${JSON.stringify(input)}`);
  }
});

test('seema pin: circled/math/danda/ambiguous nahi khulta', () => {
  naKhule(`#g=g①.${body}`, 'circled marker seema');
  khule(`${url} #g=g①.${b2}`, 'sahi + circled kata-jaisa');
  naKhule(`#g=𝐠𝟏.${body}`, 'math-bold seema');
  naKhule(`#g=g1।${body}`, 'danda dot seema');
  naKhule(`#g=g1&period${body}`, 'named entity bina semi seema');
  // Ank se shuru payload par bina-semi entity ambiguous hai.
  naKhule(`#g=g1&#46${'5' + body}`, 'entity-nosemi ank-body seema');
  naKhule(`#g=g1.${body.replace(/-/g, '%252D')}`,
    'dohra percent payload char kata-jaisa');
  assert.match(shareSrc, /function digitFold\(code\)/);
  assert.match(shareSrc, /function foldCodepoint\(code\)/);
  assert.match(shareSrc, /function utf8Fold\(bytes\)/);
});
