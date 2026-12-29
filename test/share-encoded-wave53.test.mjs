// Wave 53 Task 327: share encoded test aur — encoded share
// link ke aur roop/kinare: double/triple-encoded, mixed
// encoded+plain do-link, encoded kata/badla, unicode/
// fullwidth encoded, budget ginati encoded roopon ke saath.
// Probe mein asal bug mile: (1) '#g=g%0B1....' / %0C / %A0
// (vtab/formfeed/NBSP percent) akele khulta tha par ginati
// 0 thi — doosra sahi game chhup jaata tha, 8 ke baad 9th
// par bhi pehla khul jaata tha. (2) Shabd-chipka bare
// encoded 'khelo%67%31....' gina jaata tha par akele khulta
// nahi tha. (3) Percent-colon '#g=g1%3A....' plain 'g1:'
// khulne ke bawajood nahi khulta tha. (4) Fullwidth/Hindi-
// ank UTF-8 percent aur entity/uesc fullwidth roop chup
// editor par girte the, tehra encoded bhi. Ab ek parat
// encoded har roop khulta + gina jaata hai, gehri parat
// (double/triple) kata jaisi hai par wajah bolti hai.
// Kata/badla kisi encoded roop mein kabhi nahi khulta
// (CRC pin barkarar). Sach: real phone/screen-reader
// UNTESTED, asal chat app paste UNTESTED, users 0,
// revenue ₹0, pilot 0/10.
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
const p2 = new URL(url2).hash.slice(3);
const b2 = p2.slice(3);
const kata = url.slice(0, -12);
const badlaBody = (b) =>
  b.slice(0, -3) + (b.at(-3) === 'A' ? 'B' : 'A') + b.slice(-2);
const enc = (u) => encodeURIComponent(u);
const fw = (s) => [...s].map((c) => {
  const k = c.charCodeAt(0);
  return k >= 33 && k <= 126 ? String.fromCharCode(k + 0xfee0) : c;
}).join('');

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
// Ek parat encoded roop: akele khule, gina jaaye, doosra
// game na chhupe, kata na khule.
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

test('bug fix: percent whitespace %0B/%0C/%A0 ginati mein', () => {
  for (const hx of ['0B', '0C', 'A0', '0b', '0c', 'a0']) {
    ekParat(`pct-ws-%${hx}`, (b) => `#g=g%${hx}1.${b}`);
  }
  ekParat('pct-vtab-after-eq', (b) => `#g=%0Bg1.${b}`);
  ekParat('pct-a0-after-eq', (b) => `#g=%A0g1.${b}`);
  const vtab = (b) => `#g=g%0B1.${b}`;
  khule(Array(8).fill(vtab(body)).join(' '), 'vtab wahi aath baar');
  duplicate(Array(9).fill(vtab(body)).join(' '), 'vtab wahi nau baar');
  assert.equal(sharePasteMarkerCount(
    [...Array(7).fill(url), vtab(b2)].join(' ')), 8, 'saat plain + vtab count 8');
  duplicate([...Array(7).fill(url), vtab(b2)].join(' '),
    'saat plain + vtab doosra =8');
  duplicate([...Array(8).fill(url), vtab(b2)].join(' '),
    'aath plain + vtab doosra 9th budget bahar');
});

test('bug fix: percent-colon plain colon jaisa khule + gina jaaye', () => {
  ekParat('pct-colon', (b) => `#g=g1%3A${b}`);
  ekParat('pct-colon-lower', (b) => `#g=g1%3a${b}`);
  ekParat('bare-glued-pct-colon', (b) => `khelog1%3A${b}`);
  khule(Array(8).fill(`#g=g1%3A${body}`).join(' '), 'pct-colon wahi aath');
  duplicate(Array(9).fill(`#g=g1%3A${body}`).join(' '), 'pct-colon wahi nau');
});

test('bug fix: shabd-chipka bare encoded akele bhi khule', () => {
  ekParat('bare-glued-pct-g1', (b) => `khelo%67%31.${b}`);
  ekParat('bare-glued-pct-dot', (b) => `khelog1%2E${b}`);
  ekParat('bare-glued-qp-dot', (b) => `khelog1=2E${b}`);
  ekParat('bare-glued-qp-g1', (b) => `khelo=67=31.${b}`);
  ekParat('bare-glued-fw-utf8', (b) => `khelo%EF%BD%87%EF%BC%91%EF%BC%8E${b}`);
  khule(Array(8).fill(`khelo%67%31.${body}`).join(' '),
    'bare-glued-pct wahi aath baar');
  duplicate(Array(9).fill(`khelo%67%31.${body}`).join(' '),
    'bare-glued-pct wahi nau baar');
  // Plain bare sahi variant se bigde nahi.
  khule(`khelo${payload}`, 'plain bare-glued waisa hi');
  duplicate(`khelo${payload} ${enc(url2)}`, 'plain bare + enc doosra');
});

test('unicode/fullwidth encoded ek parat khule + gina jaaye', () => {
  ekParat('fw-utf8-marker', (b) =>
    `%EF%BC%83%EF%BD%87%EF%BC%9D%EF%BD%87%EF%BC%91%EF%BC%8E${b}`);
  ekParat('fw-utf8-hash-eq', (b) => `%EF%BC%83g%EF%BC%9Dg1.${b}`);
  ekParat('fw-entity-bare', (b) => `&#xff47;&#xff11;&#xff0e;${b}`);
  ekParat('fw-entity-marker', (b) =>
    `&#xff03;&#xff47;&#xff1d;&#xff47;&#xff11;&#xff0e;${b}`);
  ekParat('fw-uesc-bare', (b) => `\\uff47\\uff11\\uff0e${b}`);
  ekParat('hindi-ank-utf8', (b) => `#g=g%E0%A5%A7.${b}`);
  ekParat('arabic-ank-utf8', (b) => `#g=g%D9%A1.${b}`);
  ekParat('hindi-ank-entity', (b) => `#g=g&#2407;.${b}`);
  ekParat('hindi-ank-uesc', (b) => `#g=g\\u0967.${b}`);
  ekParat('nbsp-utf8', (b) => `#g=g%C2%A01.${b}`);
  ekParat('ideo-space-utf8', (b) => `#g=g%E3%80%801.${b}`);
  ekParat('ideo-dot-utf8', (b) => `#g=g1%E3%80%82${b}`);
  ekParat('zwsp-utf8', (b) => `#g=g%E2%80%8B1.${b}`);
  ekParat('entity-vtab', (b) => `#g=g&#11;1.${b}`);
  ekParat('entity-nbsp', (b) => `#g=g&#160;1.${b}`);
  ekParat('uesc-nbsp', (b) => `#g=g\\u00a01.${b}`);
  ekParat('qp-vtab', (b) => `#g=g=0B1.${b}`);
  ekParat('qp-nbsp', (b) => `#g=g=A01.${b}`);
  // Poora fullwidth link URL-encoded (body bhi fullwidth).
  khule(enc(fw(url2)), 'enc(fullwidth url) khule', 'Doosra Khel');
  assert.equal(sharePasteMarkerCount(enc(fw(url2))), 1,
    'enc(fullwidth url) count 1');
  duplicate(`${url} ${enc(fw(url2))}`, 'sahi + enc(fullwidth doosra)');
  naKhule(enc(fw(url2.slice(0, -12))), 'enc(fullwidth kata)');
});

test('double/triple-encoded: khule nahi, wajah bole, kata jaisa', () => {
  for (const [label, form] of [
    ['double', enc(enc(url2))],
    ['triple', enc(enc(enc(url2)))],
    ['quad', enc(enc(enc(enc(url2))))],
    ['double-kata', enc(enc(url2.slice(0, -12)))],
    ['triple-kata', enc(enc(enc(url2.slice(0, -12))))],
    ['double-bare-glued', `khelo%2567%2531.${b2}`],
  ]) {
    naKhule(form, `${label} akele`);
    assert.equal(hasSharePasteMarker(form), true, `${label} wajah nishan`);
    assert.equal(isShareHash(form), false, `${label} share hash nahi`);
    assert.equal(sharePasteMarkerCount(form), 0,
      `${label} budget candidate nahi`);
    // Gehri parat sahi ko nahi rokti (Wave 52 seema barkarar).
    khule(`${url} ${form}`, `sahi + ${label} doosra kata jaisa`);
  }
  naKhule(Array(9).fill(enc(enc(url))).join(' '),
    'nau double wahi bhi nahi khulta');
  khule([...Array(8).fill(url), enc(enc(url2))].join(' '),
    'aath plain + double doosra budget ke bahar nahi gina');
  // Seema: 4 peel se gehra (chhathi parat) wajah bhi nahi —
  // bandha kaam, andaza nahi.
  const six = enc(enc(enc(enc(enc(enc(url2))))));
  assert.equal(hasSharePasteMarker(six), false, 'chhathi parat seema');
  assert.equal(parseLandingHash(six, { lang: 'hi' }).mode, 'edit',
    'chhathi parat editor seema');
});

test('mixed encoded+plain do-link har kram mein', () => {
  khule(`${url} ${enc(url)}`, 'plain + enc wahi');
  khule(`${enc(url)} ${url}`, 'enc + plain wahi');
  duplicate(`${url} ${enc(url2)}`, 'plain + enc doosra');
  duplicate(`${enc(url2)} ${url}`, 'enc doosra + plain');
  khule(`${enc(kata)} ${url}`, 'enc kata + plain sahi');
  khule(`${kata} ${enc(url)}`, 'plain kata + enc sahi');
  khule(`${enc(url2.slice(0, -12))} ${enc(url)}`, 'enc kata + enc sahi');
  khule(`${url} ${enc(url2.slice(0, -12))}`, 'plain sahi + enc kata');
  const badla2 = `#g=g1.${badlaBody(b2)}`;
  khule(`${enc(BASE + badla2)} ${url}`, 'enc badla + plain sahi');
  khule(`${fw(url)} ${url}`, 'fullwidth + plain wahi');
  duplicate(`${fw(url2)} ${url}`, 'fullwidth doosra + plain');
  khule(`#g=3Dg1.${body} ${enc(url)}`, 'QP + enc wahi');
  duplicate(`#g=3Dg1.${b2} ${enc(url)}`, 'QP doosra + enc');
});

test('encoded kata/badla kabhi nahi khulta (CRC pin)', () => {
  for (const n of [1, 2, 3, 5, 8, 12, 20, 40]) {
    naKhule(enc(url2.slice(0, -n)), `enc kata cut ${n}`);
    naKhule(enc(fw(url2.slice(0, -n))), `enc fullwidth kata cut ${n}`);
  }
  naKhule(enc(BASE + `#g=g1.${badlaBody(b2)}`), 'enc badla');
  naKhule(`#g=g1%3A${badlaBody(b2)}`, 'pct-colon badla');
  naKhule(`#g=g%0B1.${badlaBody(b2)}`, 'pct-vtab badla');
  naKhule(`khelo%67%31.${badlaBody(b2)}`, 'bare-glued-pct badla');
  naKhule(`%EF%BC%83g%EF%BC%9Dg1.${badlaBody(b2)}`, 'fw-utf8 badla');
  naKhule(`${enc(kata)} ${enc(url2.slice(0, -12))}`, 'do enc kata');
});

test('budget ginati encoded roopon ke saath exact 8/9', () => {
  const mix8 = [
    url, enc(url), `#g=g1%3A${body}`, `#g=g%0B1.${body}`,
    `khelo%67%31.${body}`,
    `%EF%BC%83%EF%BD%87%EF%BC%9D%EF%BD%87%EF%BC%91%EF%BC%8E${body}`,
    `#g=3Dg1.${body}`, `&#xff47;&#xff11;&#xff0e;${body}`,
  ];
  assert.equal(sharePasteMarkerCount(mix8.join(' ')), 8, 'encoded mix count 8');
  khule(mix8.join(' '), 'encoded mix8 wahi game khule');
  assert.equal(sharePasteMarkerCount([...mix8, url].join(' ')), 9,
    'encoded mix count 9');
  duplicate([...mix8, url].join(' '), 'encoded mix8 + ek plain =9');
  duplicate([...mix8.slice(0, 7), enc(url2)].join(' '),
    'encoded mix7 wahi + enc doosra =8 do sahi');
  duplicate([...Array(8).fill(enc(url)), `#g=g%0B1.${b2}`].join(' '),
    'aath enc wahi + vtab doosra 9th');
  khule(Array(8).fill(enc(url)).join(' '), 'enc wahi aath baar');
  duplicate(Array(9).fill(enc(url)).join(' '), 'enc wahi nau baar');
  // Nakli encoded candidate bhi budget bharta hai.
  for (const fake of ['#g=g1%3AAAAA', '#g=g%0B1.AAAA',
      '%EF%BC%83g%EF%BC%9Dg1.AAAA', 'khelo%67%31.AAAA']) {
    khule([...Array(7).fill(fake), url].join(' '),
      `saat nakli ${fake.slice(0, 16)} + sahi 8th`);
    duplicate([...Array(8).fill(fake), url].join(' '),
      `aath nakli ${fake.slice(0, 16)} + sahi 9th`);
  }
});

test('innocent text editor landing waisi ki waisi', () => {
  for (const input of ['', '#', '#templates', 'king1.abc',
      'king 1.5 hai', 'king=31.5 hai', 'king%31.5 hai',
      '100%25 sure', 'g%253D', 'price %0B test',
      'https://www.youtube.com/watch?v=abc123XYZ',
      'https://example.com/page?a=1&b=2']) {
    assert.equal(parseLandingHash(input, { lang: 'hi' }).mode, 'edit',
      `editor landing ${JSON.stringify(input)}`);
    assert.equal(hasSharePasteMarker(input), false,
      `nishan nahi ${JSON.stringify(input)}`);
  }
  assert.match(shareSrc, /2e\|3a\|67\|47\|31\|20\|09\|0a\|0d\|0b\|0c\|a0/);
  assert.match(shareSrc, /ef%b\[cd\]/);
  assert.match(shareSrc, /bareShareLike\(decoded\)/);
  assert.match(shareSrc, /layer < 4/);
});
