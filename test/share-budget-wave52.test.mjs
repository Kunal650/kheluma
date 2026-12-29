// Wave 52 Task 322: share budget kinare — candidate budget
// 8 (plain+bare+encoded sab milakar, Wave 51) ke kinare:
// sahi link 9th position par, budget bharne wale nakli
// candidate, encoded+bare+plain+QP mix ginati, do sahi
// game budget ke andar/bahar, kata/badla budget ke baad
// bhi kabhi nahi khulta (CRC pin), budget khatam hone par
// Hindi wajah sach hai ya chup-chaap fail. Probe mein asal
// bug mila: '#g=%67%31....' (percent-encoded g1) aur
// '#g=g 1....' (g aur ank ke beech space) akele khulte the
// par ginati mein nahi the — doosra sahi game chhup jaata
// tha aur 8 ke baad 9th par bhi pehla khul jaata tha.
// Hindi wajah bhi jhooth thi: 9 wahi link / 8 nakli + 1
// sahi / 2 kata par bhi "do game" bolti thi. Ab ginati
// sab roop ki hai aur wajah "do game ya bahut saari chipki
// cheezein" sach bolti hai. Sach: real phone/screen-reader
// UNTESTED, asal chat app paste UNTESTED, users 0,
// revenue ₹0, pilot 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  encodeShareLink, decodeShareHash, sharePasteMarkerCount,
  hasSharePasteMarker,
} from '../src/share.js';
import { parseLandingHash } from '../src/landing.js';
import { formatErrors } from '../src/error-messages.js';

const shareSrc = readFileSync(new URL('../src/share.js', import.meta.url), 'utf8');
const msgSrc = readFileSync(
  new URL('../src/error-messages.js', import.meta.url), 'utf8');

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
const kata2 = url2.slice(0, -12);
const badla = url.slice(0, -3) + (url.at(-3) === 'A' ? 'B' : 'A') + url.slice(-2);
const enc = (u) => encodeURIComponent(u);
const qp = (b) => `#g=3Dg1.${b}`;
const bare = (p) => `khelo${p}`;
const pctG1 = (b) => `#g=%67%31.${b}`;
const spaceG1 = (b) => `#g=g 1.${b}`;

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
    `${label}: landing`);
}

test('sahi link 9th position par: budget bandha, wajah sach', () => {
  khule([...Array(7).fill(kata2), url].join(' '), 'saat kata + sahi 8th');
  duplicate([...Array(8).fill(kata2), url].join(' '), 'aath kata + sahi 9th');
  duplicate([url, ...Array(8).fill(kata2)].join(' '), 'sahi pehle + aath kata');
  duplicate(Array(9).fill(url).join(' '), 'wahi sahi nau baar');
  khule(Array(8).fill(url).join(' '), 'wahi sahi aath baar budget andar');
  duplicate([...Array(8).fill(enc(kata)), url].join(' '),
    'aath encoded kata + sahi 9th');
  duplicate([...Array(8).fill(qp(body.slice(0, -12))), url].join(' '),
    'aath QP kata + sahi 9th');
  duplicate([...Array(8).fill(bare(payload.slice(0, -12))), url].join(' '),
    'aath bare kata + sahi 9th');
});

test('budget bharne wale nakli candidate bhi gine jaate hain', () => {
  // Chhota nakli bhi candidate hai: toote/wrap link ka
  // pehla tukda chhota ho sakta hai, andaze se nahi chhodte.
  for (const fake of ['#g=g1.AAAA', 'g1.', 'version g1.5 hai',
      'https://example.com/g1.abc123', '#g=g1.' + 'A'.repeat(80),
      '#g=3Dg1.AAAA', '%23g%3Dg1.AAAA', 'khelog1.AAAA', 'king=g1.AAAA']) {
    khule([...Array(7).fill(fake), url].join(' '),
      `saat nakli ${fake.slice(0, 18)} + sahi 8th`);
    duplicate([...Array(8).fill(fake), url].join(' '),
      `aath nakli ${fake.slice(0, 18)} + sahi 9th`);
    duplicate([url, ...Array(8).fill(fake)].join(' '),
      `sahi pehle + aath nakli ${fake.slice(0, 18)}`);
  }
  assert.equal(sharePasteMarkerCount(
    [...Array(8).fill('#g=g1.AAAA'), url].join(' ')), 9, 'count nakli sahit');
});

test('encoded+bare+plain+QP mix ginati exact 8/9', () => {
  const mix8 = [url, url, bare(payload), bare(payload),
    enc(url), enc(url), qp(body), qp(body)];
  assert.equal(sharePasteMarkerCount(mix8.join(' ')), 8, 'mix count 8');
  khule(mix8.join(' '), 'mix plain2+bare2+enc2+qp2 wahi game =8');
  assert.equal(sharePasteMarkerCount([...mix8, url].join(' ')), 9,
    'mix count 9');
  duplicate([...mix8, url].join(' '), 'mix8 + ek plain =9');
  duplicate([...mix8.slice(0, 7), bare(p2)].join(' '),
    'mix7 wahi + bare doosra =8 do sahi');
  khule([url, url, url, bare(payload), bare(payload), bare(payload),
    enc(url), enc(url)].join(' '), 'plain3+bare3+enc2 wahi =8');
  duplicate([url, url, url, bare(payload), bare(payload), bare(payload),
    enc(url), enc(url), enc(url)].join(' '), 'plain3+bare3+enc3 wahi =9');
  khule([...Array(4).fill(enc(url)), ...Array(4).fill(qp(body))].join(' '),
    'enc4+qp4 wahi =8');
  duplicate([...Array(4).fill(enc(url)), ...Array(4).fill(qp(b2))].join(' '),
    'enc4 sahi + qp4 doosra =8 do sahi');
  duplicate([...Array(4).fill(enc(url)), ...Array(4).fill(qp(body)), url2]
    .join(' '), 'enc4+qp4 wahi + plain doosra 9th');
});

test('do sahi game budget ke andar aur bahar, koi roop chhupa nahi', () => {
  duplicate([...Array(6).fill('#g=g1.AAAA'), url, url2].join(' '),
    'chhe nakli + do sahi =8');
  duplicate([...Array(7).fill('#g=g1.AAAA'), url, url2].join(' '),
    'saat nakli + do sahi =9');
  duplicate([...Array(6).fill(kata), url, url2].join(' '),
    'chhe kata + do sahi =8');
  for (const [label, second] of [
    ['encoded', enc(url2)], ['QP', qp(b2)], ['bare', bare(p2)],
    ['percent-g1', pctG1(b2)], ['space-g-1', spaceG1(b2)],
    ['plain', url2],
  ]) {
    duplicate([...Array(7).fill(url), second].join(' '),
      `saat wahi + ${label} doosra =8`);
    duplicate([...Array(8).fill(url), second].join(' '),
      `aath wahi + ${label} doosra 9th budget bahar`);
  }
  duplicate([...Array(8).fill(enc(url)), url2].join(' '),
    'aath encoded wahi + plain doosra 9th');
  duplicate([...Array(8).fill(qp(body)), url2].join(' '),
    'aath QP wahi + plain doosra 9th');
});

test('bug fix: percent-g1 aur space-g-1 roop ginati mein', () => {
  for (const [label, form, formSame] of [
    ['percent-g1', pctG1(b2), pctG1(body)],
    ['percent-G1', `#g=%47%31.${b2}`, `#g=%47%31.${body}`],
    ['percent-g-only', `#g=%671.${b2}`, `#g=%671.${body}`],
    ['percent-1-only', `#g=g%31.${b2}`, `#g=g%31.${body}`],
    ['percent-bare', `%67%31.${b2}`, `%67%31.${body}`],
    ['percent-space', `#g=g%201.${b2}`, `#g=g%201.${body}`],
    ['space-g-1', spaceG1(b2), spaceG1(body)],
    ['tab-g-1', `#g=g\t1.${b2}`, `#g=g\t1.${body}`],
    ['newline-g-1', `#g=g\n1.${b2}`, `#g=g\n1.${body}`],
    ['spaces-everywhere', `#g = g 1 . ${b2}`, `#g = g 1 . ${body}`],
  ]) {
    khule(form, `${label} akele khule`, 'Doosra Khel');
    assert.equal(sharePasteMarkerCount(form), 1, `${label} count 1`);
    duplicate(`${url} ${form}`, `sahi + ${label} doosra chhupa nahi`);
    khule(`${kata} ${formSame}`, `kata + ${label} sahi khule`);
    khule(`${url} ${formSame}`, `sahi + ${label} wahi khule`);
  }
  khule(Array(8).fill(pctG1(body)).join(' '), 'percent-g1 wahi aath baar');
  duplicate(Array(9).fill(pctG1(body)).join(' '), 'percent-g1 wahi nau baar');
  khule(Array(8).fill(spaceG1(body)).join(' '), 'space-g-1 wahi aath baar');
  duplicate(Array(9).fill(spaceG1(body)).join(' '), 'space-g-1 wahi nau baar');
  // Shabd-chipka percent-bare akele bhi wajah bole, chup edit nahi.
  assert.equal(hasSharePasteMarker(`khelo%67%31.${b2}`), true,
    'khelo percent-bare nishan');
  naKhule(`khelo%67%31.${b2.slice(0, -12)}`, 'khelo percent-bare kata');
  duplicate(`${url} khelo%67%31.${b2}`, 'sahi + khelo percent-bare doosra');
});

test('kata/badla budget ke baad bhi kabhi nahi khulta (CRC pin)', () => {
  naKhule(Array(9).fill(kata).join(' '), 'nau kata');
  naKhule([...Array(8).fill(kata), badla].join(' '), 'aath kata + badla 9th');
  naKhule(`${kata} ${badla}`, 'kata + badla');
  naKhule(Array(3).fill(kata).join(' '), 'teen kata');
  naKhule(pctG1(b2.slice(0, -12)), 'percent-g1 kata akele');
  naKhule(spaceG1(b2.slice(0, -12)), 'space-g-1 kata akele');
  naKhule(`${pctG1(body.slice(0, -12))} ${spaceG1(body.slice(0, -12))}`,
    'percent kata + space kata');
  khule(`${url} ${pctG1(b2.slice(0, -12))}`, 'sahi + percent-g1 kata');
  khule(`${url} ${spaceG1(b2.slice(0, -12))}`, 'sahi + space-g-1 kata');
  duplicate([...Array(8).fill(pctG1(body.slice(0, -12))), url].join(' '),
    'aath percent kata + sahi 9th budget bandha');
});

test('budget khatam: Hindi wajah sach, chup-chaap fail nahi', () => {
  for (const [label, input] of [
    ['nau wahi', Array(9).fill(url).join(' ')],
    ['aath nakli + sahi', [...Array(8).fill('#g=g1.AAAA'), url].join(' ')],
    ['do kata', `${kata} ${kata2}`],
    ['do sahi', `${url} ${url2}`],
  ]) {
    const p = parseLandingHash(input, { lang: 'hi' });
    assert.equal(p.mode, 'invalid', `${label}: invalid, edit nahi`);
    assert.match(formatErrors(p.errors, 'hi'),
      /दो गेम या बहुत सारी चिपकी चीज़ें/, `${label}: Hindi sach`);
    assert.match(formatErrors(p.errors, 'hi'), /एक गेम वाला साफ़ लिंक/,
      `${label}: Hindi upaay`);
    assert.match(formatErrors(p.errors, 'en'),
      /two games or too much pasted clutter/, `${label}: English sach`);
    assert.match(formatErrors(p.errors, 'hinglish'),
      /do game ya bahut saari chipki cheezein/, `${label}: Hinglish sach`);
  }
  // Share nishan hi na ho to editor landing waisi ki waisi.
  for (const input of ['', '#', '#templates', 'king1.abc', 'king 1.5 hai',
      'https://www.youtube.com/watch?v=abc123XYZ']) {
    assert.equal(parseLandingHash(input, { lang: 'hi' }).mode, 'edit',
      `editor landing ${JSON.stringify(input)}`);
  }
  assert.match(shareSrc, /67\|47\|31\|20\|09\|0a\|0d/);
  assert.match(shareSrc, /g\\s\*\[1/);
  assert.match(msgSrc, /दो गेम या बहुत सारी चिपकी चीज़ें/);
});
