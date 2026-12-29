// Wave 51 Task 317: share do-link kinare — Wave 50 faisla
// (do-link par CRC faisla karta hai: ek sahi + ek kata/
// badla ho to sahi khulta hai, do alag sahi game par Hindi
// wajah, kata/badla kabhi nahi khulta) ke aur kinare
// jaanche: wahi link do/teen baar, sahi + usi ka kata
// roop, do sahi ek wrapper mein, teesra link, sahi ke
// saath nakli G= token, order ulta, ek sahi ek doosre
// app ka link. Probe mein asal bug mila aur fix hua:
// plain link ke saath URL-encoded / quoted-printable /
// Roman-chipka bare doosra link chhup jaata tha (do alag
// sahi par pehla khul jaata, kata + encoded sahi khulta
// hi nahi), aur king=g1.... jaisa nishan match kha jaata
// tha. Ab sab roop ek hi CRC faisle mein gine jaate hain.
// Sach: real phone/screen-reader UNTESTED, asal chat app
// mein paste UNTESTED, users 0, revenue ₹0, pilot 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  encodeShareLink, decodeShareHash, isShareHash, sharePasteMarkerCount,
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
const url3 = encodeShareLink(makeGame('Teesra Khel'), BASE).url;
const payload = new URL(url).hash.slice(3);
const body = payload.slice(3);
const p2 = new URL(url2).hash.slice(3);
const b2 = p2.slice(3);
const kata = url.slice(0, -12);
const kata2 = url2.slice(0, -12);
const kata3 = url3.slice(0, -12);
const badla = url.slice(0, -3) + (url.at(-3) === 'A' ? 'B' : 'A') + url.slice(-2);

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
  assert.equal(p.mode, 'invalid', `${label}: landing`);
  assert.equal(p.errors[0].code, 'LANDING_DUPLICATE_GAME', label);
  assert.match(formatErrors(p.errors, 'hi'), /दो गेम/, `${label}: Hindi wajah`);
}
function naKhule(input, label) {
  assert.equal(decodeShareHash(input).ok, false, `${label}: decode`);
  assert.equal(parseLandingHash(input, { lang: 'hi' }).mode, 'invalid',
    `${label}: landing`);
}

test('wahi link do/teen baar, order ulta, chipka bhi', () => {
  khule(`${url} ${url}`, 'wahi do baar');
  khule(`${url}\n${url}`, 'wahi newline par');
  khule(`${url};${url}`, 'wahi semicolon par');
  khule(`${url}${url}`, 'wahi chipka bina space');
  khule(`${url} ${url} ${url}`, 'wahi teen baar');
  khule(`${url}${url}${url}`, 'wahi teen chipke');
  khule(Array(8).fill(url).join(' '), 'wahi aath baar budget ke andar');
  duplicate(Array(9).fill(url).join(' '), 'wahi nau baar budget se bahar');
  khule(Array(8).fill(`khelo${payload}`).join(' '), 'bare chipka aath baar');
  duplicate(Array(9).fill(`khelo${payload}`).join(' '),
    'bare chipka nau baar budget se bahar');
  duplicate([...Array(8).fill(url), `khelo${payload}`].join(' '),
    'plain aath + bare ek = nau');
  khule([url, ...Array(7).fill(encodeURIComponent(url))].join(' '),
    'plain ek + encoded saat = aath');
  duplicate([url, ...Array(8).fill(encodeURIComponent(url))].join(' '),
    'plain ek + encoded aath = nau');
});

test('sahi + usi ka kata/badla roop, teesra bhi kata', () => {
  khule(`${url} ${kata}`, 'sahi + kata');
  khule(`${kata} ${url}`, 'kata + sahi ulta order');
  khule(`${url}${kata}`, 'sahi + kata chipka');
  khule(`${kata}${url}`, 'kata + sahi chipka');
  khule(`${url} ${badla}`, 'sahi + badla');
  khule(`${badla} ${url}`, 'badla + sahi');
  khule(`${url} ${badla} ${kata}`, 'sahi + badla + kata teesra');
  khule(`${kata} ${badla} ${url}`, 'kata + badla + sahi teesra');
  khule(`${badla} ${url} ${kata}`, 'badla + sahi + kata beech mein sahi');
  khule(`${url} ${kata2} ${kata3}`, 'sahi + do alag kata');
  khule([...Array(7).fill(kata2), url].join(' '), 'saat kata + sahi aath nishan');
  duplicate([...Array(8).fill(kata2), url].join(' '),
    'aath kata + sahi nau nishan budget se bahar');
  khule(`khelo ${kata}...\npoora link: ${url}`, 'preview kata + poora neeche');
  khule(`[${kata}](${url})`, 'wrapper kata text + sahi target');
  khule(`[${url}](${kata})`, 'wrapper sahi text + kata target');
  khule(`**${url} ${kata}**`, 'bold mein sahi + kata');
  khule(`{"a":"${url}","b":"${kata}"}`, 'JSON mein sahi + kata');
  khule(`Parsed result\n${kata}\nRaw result\n${url}`, 'QR kata parsed + sahi raw');
  khule(`https://wa.me/?text=${encodeURIComponent(`${url} ${kata}`)}`,
    'WhatsApp wrapper encoded sahi + kata');
});

test('do sahi ek wrapper mein: andaza nahi, Hindi wajah', () => {
  duplicate(`[${url}](${url2})`, 'markdown [url1](url2)');
  duplicate(`[${url2}](${url})`, 'markdown [url2](url1) ulta');
  duplicate(`<a href="${url}">${url2}</a>`, 'HTML href sahi text doosra');
  duplicate(`<a href="${url2}">${url}</a>`, 'HTML href doosra text sahi');
  duplicate(`<${url}|${url2}>`, 'Slack <url1|url2>');
  duplicate(`**${url} ${url2}**`, 'bold mein do sahi');
  duplicate(`(${url} ${url2})`, 'parentheses mein do sahi');
  duplicate(`{"a":"${url}","b":"${url2}"}`, 'JSON mein do sahi');
  duplicate(`> ${url}\n> ${url2}`, 'quote mein do sahi');
  duplicate('```\n' + url + '\n' + url2 + '\n```', 'code fence mein do sahi');
  duplicate(`Parsed result\n${url}\nRaw result\n${url2}`, 'QR parsed/raw do alag');
  duplicate(`https://wa.me/?text=${encodeURIComponent(`${url} ${url2}`)}`,
    'WhatsApp wrapper encoded do sahi');
  duplicate(`https://t.me/share/url?url=${encodeURIComponent(url)}` +
    `&text=${encodeURIComponent(url2)}`, 'Telegram wrapper do sahi');
  duplicate(`${url}${url2}`, 'do sahi chipke bina space');
  duplicate(`${url2}${url}`, 'do sahi chipke ulta order');
  duplicate(`${url},${url2}`, 'do sahi comma par');
});

test('teesra link: do sahi kahin bhi hon to duplicate', () => {
  duplicate(`${url} ${url} ${url2}`, 'do wahi + teesra alag');
  duplicate(`${url2} ${url} ${url}`, 'alag pehle + do wahi');
  duplicate(`${url} ${url2} ${url}`, 'alag beech mein');
  duplicate(`${url} ${url2} ${url3}`, 'teen alag sahi');
  duplicate(`${url3} ${url2} ${url}`, 'teen alag ulta order');
  duplicate(`${url} ${kata2} ${url2}`, 'sahi + kata + doosra sahi');
  duplicate(`${kata2} ${url} ${url2}`, 'kata + sahi + doosra sahi');
  duplicate(`${url.slice(0, 60)} khelo ${url.slice(60)} ${url2}`,
    'toota sahi + doosra sahi');
  duplicate(`${url2} ${url.slice(0, 60)} khelo ${url.slice(60)}`,
    'doosra sahi + toota sahi ulta');
  khule(`${kata.slice(0, 60)} khelo ${kata.slice(60)} ${url}`,
    'toota kata + sahi khule');
});

test('nakli G= token sahi link ko na roke, na khule', () => {
  for (const fake of ['G=nakli', 'g=nakli', 'G=', 'g=', 'g=g1.', 'G=G1.',
      'g=g1.AAAA', 'g=12345', '&g=nakli', '#g=nakli',
      'g=g1.' + 'A'.repeat(80), `g=g2.${b2}`]) {
    khule(`${url} ${fake}`, `sahi + nakli ${fake.slice(0, 16)}`);
    khule(`${fake} ${url}`, `nakli ${fake.slice(0, 16)} + sahi ulta`);
  }
  khule(`#g=nakli&g=${payload}`, 'fragment nakli pehle');
  khule(`#g=${payload}&g=nakli`, 'fragment nakli baad mein');
  khule(`#g=&g=${payload}`, 'fragment khaali g= pehle');
  khule(`#g=${payload}&g=`, 'fragment khaali g= baad mein');
  khule(`#G=${payload}&g=${payload}`, 'fragment G= wahi game do baar');
  duplicate(`#g=${payload}&G=${p2}`, 'fragment G= doosra sahi');
  const langDup = parseLandingHash(`#g=${payload}&lang=en&g=${p2}`);
  assert.equal(langDup.mode, 'invalid', 'lang ke saath do sahi invalid');
  assert.equal(langDup.lang, 'en', 'lang bacha rahe');
  assert.equal(parseLandingHash(`#lang=en&g=nakli&g=${payload}`).lang, 'en');
  khule(`#lang=en&g=nakli&g=${payload}`, 'lang + nakli + sahi');
  const modeKata = parseLandingHash(
    `#mode=play&g=${payload}&g=${payload.slice(0, -12)}`, { lang: 'hi' });
  assert.equal(modeKata.mode, 'play', 'mode + sahi + kata khule');
  assert.equal(modeKata.requestedMode, 'play', 'requestedMode bacha rahe');
  duplicate(`#mode=play&g=${payload}&g=${p2}`, 'mode + do sahi duplicate');
  // g2 wala token akele bhi nahi khulta (anjaan version).
  naKhule(`g=g2.${body}`, 'g2 token akele na khule');
});

test('bug fix: encoded/QP/bare-chipka doosra link chhupa na rahe', () => {
  duplicate(`${url} ${encodeURIComponent(url2)}`, 'plain + encoded doosra');
  duplicate(`${encodeURIComponent(url2)} ${url}`, 'encoded doosra + plain ulta');
  khule(`${url} ${encodeURIComponent(url)}`, 'plain + encoded wahi');
  khule(`${kata} ${encodeURIComponent(url)}`, 'plain kata + encoded sahi');
  khule(`${encodeURIComponent(kata)} ${url}`, 'encoded kata + plain sahi');
  duplicate(`${url} #g=3Dg1.${b2}`, 'plain + QP doosra');
  khule(`${kata} #g=3Dg1.${body}`, 'plain kata + QP sahi');
  khule(`#g=3Dg1.${body.slice(0, -12)} ${url}`, 'QP kata + plain sahi');
  duplicate(`${url} khelo${p2}`, 'plain + bare chipka doosra');
  duplicate(`khelo${p2} ${url}`, 'bare chipka doosra + plain ulta');
  khule(`${url} khelo${payload}`, 'plain + bare chipka wahi');
  khule(`${kata} khelo${payload}`, 'plain kata + bare chipka sahi');
  duplicate(`#g=${payload}&x=khelo${p2}`, 'fragment param mein bare doosra');
  duplicate(`#g=${payload}&x=${encodeURIComponent(url2)}`,
    'fragment param mein encoded doosra');
  khule(`#g=${payload}&x=khelo${payload}`, 'fragment param mein bare wahi');
  duplicate(`${url} https://example.com/?redirect=${encodeURIComponent(url2)}`,
    'redirect encoded doosra');
  duplicate(`https://wa.me/?text=${encodeURIComponent(url2)} ${url}`,
    'WhatsApp wrapper encoded doosra + plain sahi');
  duplicate(`${url} %23g%3Dg1.${b2}`, 'plain + sirf hash encoded doosra');
  duplicate(`${url} #g%3Dg1.${b2}`, 'plain + barabar encoded doosra');
  khule(`${encodeURIComponent(kata)} ${encodeURIComponent(url)}`,
    'encoded kata + encoded sahi wahi game');
  assert.equal(sharePasteMarkerCount(`${url} ${encodeURIComponent(url2)}`), 2,
    'count encoded doosra bhi gine');
  assert.equal(sharePasteMarkerCount(`${url} khelo${p2}`), 2,
    'count bare chipka doosra bhi gine');
});

test('bug fix: king=g1.... nishan match kha na jaaye', () => {
  khule(`king=g1.${body}`, 'king=g1. akele khule');
  khule(`xg=g1.${body}`, 'xg=g1. akele khule');
  khule(`https://example.com/?king=g1.${body}`, '?king=g1. khule');
  duplicate(`${url} king=g1.${b2}`, 'sahi + king= doosra sahi');
  duplicate(`king=g1.${b2} ${url}`, 'king= doosra + sahi ulta');
  khule(`${url} king=g1.${b2.slice(0, -12)}`, 'sahi + king= kata');
  naKhule(`king=g1.${body.slice(0, -12)}`, 'king= kata akele wajah bole');
  // king1. bina barabar ke ab bhi share nishan nahi hai.
  assert.equal(parseLandingHash('king1.abc', { lang: 'hi' }).mode, 'edit');
  khule(`${url} king1.${'A'.repeat(60)}`, 'sahi + king1. junk');
  assert.equal(sharePasteMarkerCount(`king=g1.${body}`), 1, 'count king=');
});

test('ek sahi ek doosre app ka link: sahi khule', () => {
  for (const other of [
    'https://www.youtube.com/watch?v=abc123XYZ',
    'https://www.instagram.com/p/ABC123/',
    'https://maps.google.com/?q=Noida',
    'https://scratch.mit.edu/projects/123456/',
    'https://example.com/?g=12345',
    'https://example.com/#templates',
    'https://example.com/g1.abc123def456',
    'https://example.com/?game=g1.abc123',
    'https://pocketfm.com/show/abc',
    'mailto:dost@example.com',
    'tel:+919999999999',
    'https://example.com/path#g=nakli',
  ]) {
    khule(`${url} ${other}`, `sahi + doosra app ${other.slice(0, 28)}`);
    khule(`${other} ${url}`, `doosra app + sahi ulta ${other.slice(0, 28)}`);
  }
  khule(`${url}https://www.youtube.com/watch?v=abc`, 'sahi chipka YouTube');
  khule(`https://www.youtube.com/watch?v=abc${url}`, 'YouTube chipka sahi');
  khule(`${url} https://youtube.com/watch?v=x ${kata2}`,
    'sahi + doosra app + kata teesra');
  khule(`https://youtube.com/watch?v=x ${kata2} ${url}`,
    'doosra app + kata + sahi ulta');
  duplicate(`${url} https://example.com/?redirect=g1.${b2}`,
    'doosre app ke param mein doosra sahi game');
});

test('negative: kata/badla kisi jod mein kabhi na khule', () => {
  naKhule(`${kata} ${kata}`, 'kata + kata');
  naKhule(`${kata} ${kata2} ${kata3}`, 'teen kata');
  naKhule(`${badla} ${kata}`, 'badla + kata');
  naKhule(`${kata} ${encodeURIComponent(kata2)}`, 'kata + encoded kata');
  naKhule(`${encodeURIComponent(kata)} ${encodeURIComponent(kata2)}`,
    'encoded kata + encoded kata');
  naKhule(`khelo${payload.slice(0, -12)} ${kata}`, 'bare kata + kata');
  naKhule(`[${kata}](${kata2})`, 'wrapper mein do kata');
  naKhule(`${kata} https://www.youtube.com/watch?v=abc`,
    'kata + doosra app sahi na bane');
  // Dohra-encoded, ank-chipka, circled-marker roop akele
  // nahi khulte; sahi ke saath kata jaise maane jaate hain.
  naKhule(encodeURIComponent(encodeURIComponent(url)), 'dohra-encoded akele');
  khule(`${url} ${encodeURIComponent(encodeURIComponent(url2))}`,
    'sahi + dohra-encoded doosra kata-jaisa');
  assert.equal(
    sharePasteMarkerCount(`${url} ${encodeURIComponent(encodeURIComponent(url2))}`),
    1, 'count dohra-encoded na gine');
  // Wave 57: ank-chipka bare ab numbering-strip se asal doosra game
  // pehchana jaata hai, isliye kata-jaisa nahi, duplicate hai.
  duplicate(`${url} 123${p2}`, 'sahi + ank-chipka bare doosra sahi');
  khule(`${url} #g=g①.${b2}`, 'sahi + circled marker doosra kata-jaisa');
  duplicate(`${url} #g=g१.${b2}`, 'sahi + Hindi-ank marker doosra sahi');
  duplicate(`${url} #G=G1.${b2}`, 'sahi + bada G1 doosra sahi');
});

test('editor landing bachi rahe, source pin', () => {
  for (const input of ['', '#', '#templates', '#edit', 'king1.abc',
    'https://www.youtube.com/watch?v=abc123XYZ',
    'https://example.com/?g=12345']) {
    assert.equal(parseLandingHash(input, { lang: 'hi' }).mode, 'edit',
      `editor landing ${JSON.stringify(input)}`);
  }
  assert.equal(isShareHash(`${url} ${encodeURIComponent(url2)}`), true);
  assert.equal(isShareHash('king1.abc'), false);
  assert.match(shareSrc, /function shareCandidates\(s\)/);
  assert.match(shareSrc, /function shareVariantTexts\(s\)/);
  assert.match(shareSrc, /function bareGluedMarkers\(s, markerEnds\)/);
  assert.match(shareSrc, /LANDING_DUPLICATE_GAME/);
});
