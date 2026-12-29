// Wave 59 Task 358: share chipka aur — ank/akshar/viram
// chipka sahi link, doosra game chhupna, payload tail.
// Wave 58 (docs/SHARE-CHIPKA-WAVE58.md) ke baad aur roop
// probe se jaanche: viram chipka suffix (ab! ABC!
// khelo123! a1! 1a1!), dash/date chipka suffix (1-2 -123
// 2026-12-29 khelo-123 12KHELO 123khelo456), payload
// shuru chipka (g1.Khelo<body> g1.ab<body> g1.a1<body>
// g1.khelo123<body> g1.123Khelo<body> g1.-khelo<body>
// date), bare se pehle ank-akshar chipka (1xg1. a1g1.
// a1234g1.), do link date/ank-dash/1x se chipke, aur
// alag-alag payload tail wale game. Kata/badla link CRC
// se kabhi nahi khulna chahiye — pin barkarar.
// Probe mein asal bug mile: (1) viram ke saath 2-akshar/
// all-caps/shabd+ank suffix (ab! KHELO! khelo123!)
// nahi khulta tha, doosra game chhup jaata tha; bina
// viram ab/ABC/khelo123 Wave 50 seema pin barkarar hai.
// (2) Dash/date suffix (1-2, -123, 2026-12-29) aur
// ank+all-caps/ank+shabd+ank (12KHELO, 123khelo456)
// nahi khulta tha; date se chipke do link mein pehla
// game chhup jaata tha. (3) Payload shuru chipka shabd
// sirf lowercase 3-12 tha — Khelo/KHELO/ab/a1/khelo123/
// 123Khelo/-khelo/date prefix nahi khulta tha, jabki
// aakhir mein Khelo/123khelo khulta tha. (4) Bare se
// pehle ank-akshar (1xg1. a1g1.) nishan hi nahi gina
// jaata tha — akele chup editor landing, sahi ke saath
// doosra game chhup jaata tha. Fix src/share.js
// (gluedBarePrefix ank-akshar, suffix viram/dash/date
// strip candidate, prefix shabd/ank/date candidate) mein
// hai — sab extra candidate hain, CRC faisla karta hai.
// Sach: real phone/screen-reader UNTESTED, asal chat app
// paste UNTESTED, users 0, ₹0, pilot gate 0/10.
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

function makeGame(name, width = 28, extra = 0) {
  const w = width, h = 8;
  const solid = new Array(w * h).fill(0);
  for (let x = 0; x < w; x++) solid[(h - 1) * w + x] = 1;
  const entities = [
    { id: 'start-1', type: 'start', x: 1, y: h - 2 },
    { id: 'goal-1', type: 'goal', x: w - 2, y: h - 2 },
  ];
  for (let i = 0; i < extra; i++) {
    entities.push({ id: 'coin-' + i, type: 'coin', x: 2 + (i % (w - 4)), y: h - 3 });
  }
  return {
    version: 1, name, tileSize: 32, width: w, height: h,
    layers: {
      background: new Array(w * h).fill(0), solid,
      foreground: new Array(w * h).fill(0),
    },
    entities,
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

test('bug fix: viram chipka suffix ab! ABC! khelo123!', () => {
  const forms = {
    'ab-bang': (b) => `#g=g1.${b}ab!`,
    'AB-bang': (b) => `#g=g1.${b}AB!`,
    'aB-bang': (b) => `#g=g1.${b}aB!`,
    'Ab-bang': (b) => `#g=g1.${b}Ab!`,
    'KHELO-bang': (b) => `#g=g1.${b}KHELO!`,
    'ABC-bang': (b) => `#g=g1.${b}ABC!`,
    'khelo123-bang': (b) => `#g=g1.${b}khelo123!`,
    'ABC123-bang': (b) => `#g=g1.${b}ABC123!`,
    'Ab1-bang': (b) => `#g=g1.${b}Ab1!`,
    'a1-bang': (b) => `#g=g1.${b}a1!`,
    '1a1-bang': (b) => `#g=g1.${b}1a1!`,
    '123khelo456-bang': (b) => `#g=g1.${b}123khelo456!`,
    'ab-comma': (b) => `#g=g1.${b}ab,`,
    'ab-danda': (b) => `#g=g1.${b}ab।`,
    'khelo123-emoji': (b) => `#g=g1.${b}khelo123🎮`,
    'KHELO-semi': (b) => `#g=g1.${b}KHELO;`,
  };
  for (const [label, form] of Object.entries(forms)) halka(label, form);
  ekParat('ab-bang-ek', forms['ab-bang']);
  ekParat('khelo123-bang-ek', forms['khelo123-bang']);
});

test('bug fix: dash/date chipka suffix', () => {
  const forms = {
    '1dash2': (b) => `#g=g1.${b}1-2`,
    '1under2': (b) => `#g=g1.${b}1_2`,
    '1slash2': (b) => `#g=g1.${b}1/2`,
    '1plus2': (b) => `#g=g1.${b}1+2`,
    'dash123': (b) => `#g=g1.${b}-123`,
    'under123': (b) => `#g=g1.${b}_123`,
    'date': (b) => `#g=g1.${b}2026-12-29`,
    'date-slash': (b) => `#g=g1.${b}29/12/2026`,
    'time-dash': (b) => `#g=g1.${b}12-30`,
    'khelo-dash123': (b) => `#g=g1.${b}khelo-123`,
    '123-dash-khelo': (b) => `#g=g1.${b}123-khelo`,
    '12KHELO': (b) => `#g=g1.${b}12KHELO`,
    '123khelo456': (b) => `#g=g1.${b}123khelo456`,
    '123Khelo456': (b) => `#g=g1.${b}123Khelo456`,
    'url-date': (b) => `${BASE}#g=g1.${b}2026-12-29`,
    'url-1dash2': (b) => `${BASE}#g=g1.${b}1-2`,
  };
  for (const [label, form] of Object.entries(forms)) halka(label, form);
  ekParat('date-ek', forms['date']);
  ekParat('1dash2-ek', forms['1dash2']);
});

test('bug fix: payload shuru chipka Khelo/ab/a1/date', () => {
  const forms = {
    'pre-Khelo': (b) => `#g=g1.Khelo${b}`,
    'pre-KHELO': (b) => `#g=g1.KHELO${b}`,
    'pre-ab': (b) => `#g=g1.ab${b}`,
    'pre-AB': (b) => `#g=g1.AB${b}`,
    'pre-Ab': (b) => `#g=g1.Ab${b}`,
    'pre-aB': (b) => `#g=g1.aB${b}`,
    'pre-a1': (b) => `#g=g1.a1${b}`,
    'pre-A1': (b) => `#g=g1.A1${b}`,
    'pre-ab12': (b) => `#g=g1.ab12${b}`,
    'pre-khelo123': (b) => `#g=g1.khelo123${b}`,
    'pre-123Khelo': (b) => `#g=g1.123Khelo${b}`,
    'pre-123KHELO': (b) => `#g=g1.123KHELO${b}`,
    'pre-123khelo456': (b) => `#g=g1.123khelo456${b}`,
    'pre-dashkhelo': (b) => `#g=g1.-khelo${b}`,
    'pre-underkhelo': (b) => `#g=g1._khelo${b}`,
    'pre-pluskhelo': (b) => `#g=g1.+khelo${b}`,
    'pre-dashKhelo': (b) => `#g=g1.-Khelo${b}`,
    'pre-date': (b) => `#g=g1.2026-12-29${b}`,
    'pre-date-slash': (b) => `#g=g1.29/12/2026${b}`,
  };
  for (const [label, form] of Object.entries(forms)) halka(label, form);
  ekParat('pre-Khelo-ek', forms['pre-Khelo']);
  ekParat('pre-khelo123-ek', forms['pre-khelo123']);
  ekParat('pre-date-ek', forms['pre-date']);
});

test('bug fix: bare se pehle ank-akshar chipka 1xg1.', () => {
  const forms = {
    'bare-1x': (b) => `1xg1.${b}`,
    'bare-a1': (b) => `a1g1.${b}`,
    'bare-1a': (b) => `1ag1.${b}`,
    'bare-a12': (b) => `a12g1.${b}`,
    'bare-12a': (b) => `12ag1.${b}`,
    'bare-a1234': (b) => `a1234g1.${b}`,
    'bare-1234a': (b) => `1234ag1.${b}`,
  };
  for (const [label, form] of Object.entries(forms)) halka(label, form);
  ekParat('bare-1x-ek', forms['bare-1x']);
});

test('bug fix: do link date/ank-dash/1x se chipke', () => {
  duplicate(`g1.${body}2026-12-29g1.${b2}`, 'bare-date-bare duplicate');
  assert.equal(sharePasteMarkerCount(`g1.${body}2026-12-29g1.${b2}`), 2,
    'bare-date-bare count 2');
  khule(`g1.${body}2026-12-29g1.${body}`, 'bare-date-bare wahi khule');
  khule(`g1.${body}2026-12-29g1.${b2.slice(0, -12)}`,
    'bare-date-bare sahi + kata khule');
  khule(`g1.${body.slice(0, -12)}2026-12-29g1.${b2}`,
    'bare-date-bare kata + sahi khule', 'Doosra Khel');
  duplicate(`${url}2026-12-29${url2}`, 'url-date-url duplicate, pehla chhupa nahi');
  khule(`${url}2026-12-29${url2.slice(0, -12)}`, 'url-date-kata sahi khule');
  khule(`${kata}2026-12-29${url2}`, 'kata-date-url sahi khule', 'Doosra Khel');
  duplicate(`${url}1-2${url2}`, 'url-1dash2-url duplicate');
  khule(`${url}1-2${url2.slice(0, -12)}`, 'url-1dash2-kata sahi khule');
  duplicate(`g1.${body} 1xg1.${b2}`, 'bare-1x-bare duplicate');
  assert.equal(sharePasteMarkerCount(`g1.${body} 1xg1.${b2}`), 2,
    'bare-1x-bare count 2');
  khule(`g1.${body} 1xg1.${b2.slice(0, -12)}`, 'bare-1x-kata sahi khule');
  duplicate(`${url} 1xg1.${b2}`, 'url-1x-bare duplicate');
  duplicate(`${url}ab!${url2}`, 'url-ab-bang-url duplicate');
  khule(`${url}ab!${url2.slice(0, -12)}`, 'url-ab-bang-kata sahi khule');
  duplicate(`${url}khelo123!${url2}`, 'url-khelo123-bang-url duplicate');
  khule(`${url}khelo123!${url}`, 'url-khelo123-bang-wahi khule');
});

test('payload tail: alag-alag tail wale game chipka khule', () => {
  const forms = {
    'suf-ab-bang': (b) => `#g=g1.${b}ab!`,
    'suf-KHELO-bang': (b) => `#g=g1.${b}KHELO!`,
    'suf-date': (b) => `#g=g1.${b}2026-12-29`,
    'suf-1dash2': (b) => `#g=g1.${b}1-2`,
    'pre-Khelo': (b) => `#g=g1.Khelo${b}`,
    'bare-1x': (b) => `1xg1.${b}`,
  };
  const tails = new Set();
  for (let i = 0; i < 18; i++) {
    const game = makeGame(`Tail Khel ${i} ${'x'.repeat(i % 13)}`,
      12 + (i % 30), i % 5);
    const u = encodeShareLink(game, BASE).url;
    const b = new URL(u).hash.slice(6);
    tails.add(b.at(-1));
    for (const [label, form] of Object.entries(forms)) {
      const d = decodeShareHash(form(b));
      assert.equal(d.ok, true, `${label} tail ${b.slice(-4)}: ${d.errors[0]?.code}`);
      assert.equal(d.game.name, game.name.trim(), `${label} tail naam`);
    }
    assert.equal(decodeShareHash(`#g=g1.${b.slice(0, -12)}ab!`).ok, false,
      `kata tail ${b.slice(-4)} na khule`);
  }
  assert.ok(tails.size >= 4, `tail variety ${[...tails].join('')}`);
});

test('budget ginati chipka mix exact 8/9', () => {
  const forms = [
    (b) => `#g=g1.${b}ab!`,
    (b) => `#g=g1.${b}KHELO!`,
    (b) => `#g=g1.${b}2026-12-29`,
    (b) => `#g=g1.${b}1-2`,
    (b) => `#g=g1.Khelo${b}`,
    (b) => `#g=g1.khelo123${b}`,
    (b) => `1xg1.${b}`,
    (b) => `#g=g1.2026-12-29${b}`,
  ];
  const eight = forms.map((f) => f(body)).join('\n');
  khule(eight, 'aath chipka roop wahi game khule');
  assert.equal(sharePasteMarkerCount(eight), 8, 'mix count 8');
  duplicate(`${eight}\n9. ${url}`, 'mix aath + ek = 9 duplicate');
  assert.equal(sharePasteMarkerCount(`${eight}\n9. ${url}`), 9,
    'mix count 9');
  const sevenPlusOther = [...forms.slice(0, 7).map((f) => f(body)),
    forms[7](b2)].join('\n');
  duplicate(sevenPlusOther, 'saat wahi + aathvaan doosra duplicate');
});

test('kata/badla chipka roop mein kabhi nahi (CRC pin)', () => {
  const forms = {
    'ab-bang': (b) => `#g=g1.${b}ab!`,
    'KHELO-bang': (b) => `#g=g1.${b}KHELO!`,
    'khelo123-bang': (b) => `#g=g1.${b}khelo123!`,
    'a1-bang': (b) => `#g=g1.${b}a1!`,
    '1dash2': (b) => `#g=g1.${b}1-2`,
    'dash123': (b) => `#g=g1.${b}-123`,
    'date-suf': (b) => `#g=g1.${b}2026-12-29`,
    '12KHELO': (b) => `#g=g1.${b}12KHELO`,
    'pre-Khelo': (b) => `#g=g1.Khelo${b}`,
    'pre-ab': (b) => `#g=g1.ab${b}`,
    'pre-khelo123': (b) => `#g=g1.khelo123${b}`,
    'pre-date': (b) => `#g=g1.2026-12-29${b}`,
    'bare-1x': (b) => `1xg1.${b}`,
    'bare-a1234': (b) => `a1234g1.${b}`,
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

test('innocent chipka text + seema pin', () => {
  for (const input of ['1xg1.5 hai', 'a1g1.5 hai', 'level1g1. hai',
      'king1.abc', '1-2 score hai', '2026-12-29 ko khelo',
      'ab! wah', 'ABC! wah', 'khelo123! wah', 'score 12-30 hai']) {
    assert.equal(parseLandingHash(input, { lang: 'hi' }).mode, 'edit',
      `editor landing ${JSON.stringify(input)}`);
    assert.equal(hasSharePasteMarker(input), false,
      `nishan nahi ${JSON.stringify(input)}`);
  }
  // Seema: bina viram ab/ABC/khelo123 Wave 50 pin, ank=
  // Wave 58 pin, akshar + space shabd Wave 48 pin —
  // wajah ke saath invalid, sahi link ko nahi rokta.
  naKhule(`${url}ab`, 'bina viram do akshar seema');
  naKhule(`${url}ABC`, 'bina viram all-caps seema');
  naKhule(`${url}khelo123`, 'bina viram shabd+ank seema');
  naKhule(`${url}1=`, 'ank barabar seema');
  naKhule(`${url}1=2`, 'ank barabar ank seema');
  naKhule(`${url}ab khelo`, 'do akshar + space shabd seema');
  khule(`${url} ${url2}ab`, 'sahi + bina-viram-ab kata-jaisa');
  khule(`${url} ${url2}1=2`, 'sahi + ank-barabar kata-jaisa');
  // Dohra-encoded parat (%253Dg1.) ank-akshar run jaisi
  // dikhti hai par gehri parat seema pin barkarar hai.
  naKhule(encodeURIComponent(encodeURIComponent(url2)),
    'dohra-encoded bare raaste se na khule');
  khule(`${url} ${encodeURIComponent(encodeURIComponent(url2))}`,
    'sahi + dohra-encoded kata-jaisa');
  assert.match(shareSrc, /Wave 58: chipke bare\/viram\/shabd/);
      });
