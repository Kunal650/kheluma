// Wave 49 Task 307: share paste aur roop — Wave 48 (Task 302)
// ke baad bache asal paste-bigad roop probe se jaanche:
// emoji ke saath/beech mein, line break beech mein (NEL, bullet/
// numbered line, hyphen-wrap, email quoted-printable), Hindi
// vaakya mein bina space chipka, QR scan text (URL:/Scanned/
// chat-export), naye bracket/quote, HTML numeric entity, JSON
// escape, terminal ANSI/OSC8, smart-dash autocorrect, chhupe
// nishan aur (CGJ, tag, variation selector, control). Har
// safai ke baad CRC jaanch lazmi: kata/badla payload kisi naye
// roop mein bhi kabhi nahi khulta (negative pin), do link hon
// to andaza nahi, wajah Hindi mein.
// Sach: real phone/screen-reader UNTESTED, asal WhatsApp/
// Telegram/QR-scanner app mein paste UNTESTED, users 0,
// revenue ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { encodeShareLink, decodeShareHash, isShareHash } from '../src/share.js';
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
const hash = new URL(url).hash;
const payload = hash.slice(3); // g1....
const body = payload.slice(3);

function khule(input, label) {
  const d = decodeShareHash(input);
  assert.equal(d.ok, true, `${label}: decode ${d.errors[0]?.code}`);
  assert.equal(d.game.name, 'Paste Wala', label);
  const p = parseLandingHash(input, { lang: 'hi' });
  assert.equal(p.mode, 'play', `${label}: landing ${p.errors[0]?.code}`);
  assert.equal(p.game.name, 'Paste Wala', label);
}
function naKhule(input, label) {
  assert.equal(decodeShareHash(input).ok, false, `${label}: decode`);
  assert.equal(parseLandingHash(input, { lang: 'hi' }).mode, 'invalid',
    `${label}: landing`);
}

test('emoji ke saath aur beech mein', () => {
  khule(`🔗${url}`, 'link emoji bina space');
  khule(`${url}👨‍👩‍👧‍👦`, 'ZWJ family emoji baad mein');
  khule(`${url}🇮🇳`, 'flag emoji baad mein');
  khule(`${url}❤️`, 'variation selector wala emoji');
  khule(`${url}1️⃣`, 'keycap emoji (chipka ank nahi)');
  khule(`👉👉 ${url} 👈👈`, 'dohre pointing emoji');
  // Tukdo ke beech emoji: wrap + emoji separator.
  khule(`${url.slice(0, 60)}🎮${url.slice(60)}`, 'emoji tukdo ke beech');
  khule(`${url.slice(0, 60)} 🎮 ${url.slice(60)}`, 'emoji+space beech');
  khule(`${url.slice(0, 60)}\n🎮\n${url.slice(60)}`, 'emoji apni line par');
  khule(`${url.slice(0, 60)}👉${url.slice(60)} doston`, 'pointing beech + shabd');
  khule(`${url.slice(0, 50)}🙏🏽${url.slice(50, 90)}🎲${url.slice(90)}`,
    'skin-tone emoji do jagah');
});

test('line break beech mein: NEL, bullet, numbered, hyphen, QP', () => {
  khule(`${url.slice(0, 60)}\r\n${url.slice(60)}`, 'CRLF wrap');
  khule(`${url.slice(0, 60)}\u0085${url.slice(60)}`, 'NEL U+0085 wrap');
  khule(`${url.slice(0, 60)}\n    ${url.slice(60)}`, 'indent wrap');
  khule(`- ${url.slice(0, 60)}\n- ${url.slice(60)}`, 'bullet line wrap');
  khule(`1. ${url.slice(0, 60)}\n2. ${url.slice(60)}`, 'numbered line wrap');
  khule(`> > ${url.slice(0, 60)}\n> > ${url.slice(60)}`, 'dohra quote wrap');
  khule(`${url.slice(0, 60)}-\n${url.slice(60)}`, 'hyphen-wrap');
  khule(`${url.slice(0, 60)}=\r\n${url.slice(60)}`, 'QP soft break');
  khule(`${BASE}#g=\n${payload}`, 'break #g= ke baad');
  khule(`${BASE}#g=g1.\n${body}`, 'break g1. ke baad');
  khule(`#g=g1.${body.replace(/(.{8})/g, '$1 ')}`, 'grouped space payload');
  khule(`${url.slice(0, 60)}.${url.slice(60)}`, 'dot tukdo ke beech');
  khule(`${url.slice(0, 60)},${url.slice(60)}`, 'comma tukdo ke beech');
  khule(`| ${url.slice(0, 60)} | ${url.slice(60)} |`, 'table pipe row');
});

test('Hindi vaakya mein bina space chipka link', () => {
  khule(`खेलो${url}`, 'Hindi shabd pehle bina space');
  khule(`${url}खेलो`, 'Hindi shabd baad mein bina space');
  khule(`मेरागेम${url}खेलकरबताओ`, 'Hindi dono taraf bina space');
  khule(`खेलो${payload}जल्दी`, 'bare payload Hindi ke beech');
  khule(`“मेरा गेम खेलो — ${url}।”`, 'Hindi quote + danda');
  khule(`${url.slice(0, 60)} खेलो ${url.slice(60)}`, 'Hindi shabd tukdo ke beech');
  khule(`#g=g१.${body}`, 'Devanagari ank g१.');
  khule(`#g=g1:${body}`, 'g1: colon roop');
});

test('QR scan text aur chat export roop', () => {
  khule(`URL: ${url}`, 'QR URL: prefix');
  khule(`Scanned QR code:\n${url}\n`, 'QR scanned prefix');
  khule(`Kheluma — mera game\n${url}\nScan karke khelo`, 'QR title line');
  khule(`[29/12/26, 7:35:16 AM] Kunal: ${url}`, 'chat export iOS');
  khule(`29/12/2026, 7:35 am - Kunal: ${url}`, 'chat export Android');
  khule(`Forwarded\n${url}`, 'forwarded label');
  khule(`🎮 QR scan karo: [${url}]`, 'QR bracket + emoji');
});

test('bracket aur wrapper ke aur roop', () => {
  khule(`[[${url}]]`, 'nested [[ ]]');
  khule(`([${url}])`, 'nested ([ ])');
  khule(`【${url}】`, 'CJK bracket');
  khule(`《${url}》`, 'double angle bracket');
  khule(`〈${url}〉`, 'angle bracket');
  khule(`‹${url}›`, 'single guillemet');
  khule(`„${url}“`, 'german quote');
  khule(`「${url}」`, 'corner bracket');
  khule(`『${url}』`, 'white corner bracket');
  khule(`(see ${url})`, 'paren mein shabd + link');
  khule(`[link: ${url}]`, 'bracket mein link:');
  khule(`<a href="${url}">khelo</a>`, 'HTML anchor');
  khule(`[url]${url}[/url]`, 'BBCode url');
  khule(`[url=${url}]khelo[/url]`, 'BBCode url=');
  khule(`*_${url}_*`, 'WhatsApp bold+italic');
  khule('```\n' + url + '\n```', 'code block');
  khule(`[${url.slice(0, 60)}]\n[${url.slice(60)}]`, 'bracket tukde');
});

test('entity, escape, terminal aur chhupe nishan aur', () => {
  khule(url.replace('#', '&#35;').replace('g=', 'g&#61;')
    .replace('g1.', 'g1&#46;'), 'HTML numeric entity');
  khule(url.replace('#', '&#x23;').replace('g=', 'g&#x3d;'),
    'HTML hex entity');
  khule(url.replace('#', '&num;'), '&num; entity');
  khule(`&nbsp;${url}&nbsp;`, '&nbsp; aas-paas');
  khule(`"${url.replace('#', '\\u0023')}"`, 'JSON unicode escape');
  khule(`"${url.replace('#', '\\x23')}"`, 'JS hex escape');
  khule(JSON.stringify(url), 'JSON quoted link');
  khule(url.replace('g=', 'g=3D'), 'QP =3D nishan mein');
  khule('#g=g1.' + body.replace(/-/g, '=2D').replace(/_/g, '=5F'),
    'QP akshar payload mein');
  khule(`\x1b[36m${url}\x1b[0m`, 'ANSI rang code');
  khule(`\x1b]8;;${url}\x07khelo\x1b]8;;\x07`, 'OSC8 hyperlink');
  khule(`${url.slice(0, 60)}\x1b[36m${url.slice(60)}`, 'ANSI tukdo ke beech');
  const at = (ch) => hash.slice(0, 40) + ch + hash.slice(40);
  khule(at('\u0001\u0002'), 'control akshar beech mein');
  khule(at('\u034f'), 'combining grapheme joiner');
  khule(at('\u061c'), 'arabic letter mark');
  khule(at('\u{e0001}'), 'tag akshar');
  khule(at('\ufe0f'), 'variation selector beech mein');
});

test('smart-dash autocorrect: asal hyphen wapas, CRC jaanch', () => {
  // Is game ke payload mein '-' aur '--' dono hain (pin).
  const dashUrl = encodeShareLink(
    makeGame('Dash Khel 560 xxxxx', 10), BASE).url;
  assert.ok(new URL(dashUrl).hash.slice(6).includes('--'),
    'dash wala payload mila');
  const name = decodeShareHash(dashUrl).game.name;
  for (const [label, mangled] of [
    ['en-dash', dashUrl.replace(/-/g, '–')],
    ['minus sign', dashUrl.replace(/-/g, '−')],
    ['nonbreaking hyphen', dashUrl.replace(/-/g, '‑')],
    ['em-dash -- ki jagah', dashUrl.replace(/--/g, '—')],
  ]) {
    const d = decodeShareHash(mangled);
    assert.equal(d.ok, true, `${label}: ${d.errors[0]?.code}`);
    assert.equal(d.game.name, name, label);
    assert.equal(parseLandingHash(mangled, { lang: 'hi' }).mode, 'play', label);
  }
});

test('negative: kata payload naye roop mein bhi na khule', () => {
  for (let i = 10; i < hash.length; i++) {
    naKhule(`khelo https://x/${hash.slice(0, i)}🎮doston`, `kata emoji ${i}`);
    naKhule(`- https://x/${hash.slice(0, 60)}\n- ${hash.slice(60, i)}`,
      `kata bullet ${i}`);
  }
  for (let i = 20; i < hash.length; i += 7) {
    naKhule(`${url.slice(0, i)}-\n${url.slice(i, -5)}`, `kata hyphen ${i}`);
    naKhule(`${url.slice(0, i)}=\r\n${url.slice(i, -5)}`, `kata QP ${i}`);
    naKhule(`【https://x/${hash.slice(0, i)}】`, `kata bracket ${i}`);
    naKhule(`खेलोhttps://x/${hash.slice(0, i)}जल्दी`, `kata Hindi ${i}`);
    naKhule(`URL: https://x/${hash.slice(0, i)}`, `kata QR ${i}`);
  }
  // Kata link ke baad doosre game ka tukda jodkar bhi na khule.
  const doosra = encodeShareLink(makeGame('Doosra'), BASE).url;
  naKhule(`${url.slice(0, 60)}🎮${doosra.slice(60)}`, 'kata + doosra tukda');
  naKhule(`${url.slice(0, -5)} खेलो`, 'kata + Hindi shabd');
});

test('negative: badla payload naye roop mein bhi na khule', () => {
  for (let i = 6; i < hash.length; i += 3) {
    const f = hash.slice(0, i) + (hash[i] === 'A' ? 'B' : 'A') + hash.slice(i + 1);
    naKhule(`🎮https://x/${f}🎮`, `badla emoji ${i}`);
    naKhule(`- https://x/${f.slice(0, 60)}\n- ${f.slice(60)}`, `badla bullet ${i}`);
    naKhule(`https://x/${f}`.replace('#', '&#35;'), `badla entity ${i}`);
    naKhule(`https://x/${f.slice(0, 60)}-\n${f.slice(60)}`, `badla hyphen ${i}`);
    naKhule('#g=g1.' + f.slice(6).replace(/-/g, '–'), `badla smart-dash ${i}`);
  }
  naKhule(url + '1', 'chipka ank akela (keycap nahi)');
  naKhule(`${url.slice(0, 60)}🎮${url.slice(61)}`, 'emoji + akshar gayab');
  naKhule(encodeURIComponent(encodeURIComponent(url)), 'dohra-encoded ab bhi na');
});

test('negative: do link, khaali, editor landing bachi rahe', () => {
  const doosra = encodeShareLink(makeGame('Doosra'), BASE).url;
  for (const input of [`🎮 ${url} 🎮 ${doosra}`, `[${url}] [${doosra}]`]) {
    const p = parseLandingHash(input, { lang: 'hi' });
    assert.equal(p.mode, 'invalid', 'do link andaza nahi');
    assert.equal(p.errors[0].code, 'LANDING_DUPLICATE_GAME');
    assert.match(formatErrors(p.errors, 'hi'), /दो गेम/);
  }
  naKhule('#g=g१.', 'khaali Hindi-ank roop');
  naKhule('#g=g1:', 'khaali colon roop');
  for (const input of ['', '#', '#templates', '#edit', '#lang=en',
    'https://example.test/kheluma/']) {
    assert.equal(parseLandingHash(input, { lang: 'hi' }).mode, 'edit',
      `editor landing ${JSON.stringify(input)}`);
  }
  assert.equal(isShareHash(`🎮 ${url} 🎮`), true);
  assert.equal(isShareHash('#g=g१.' + body), true);
  assert.equal(isShareHash('#templates'), false);
});

test('source pin: Task 307 safai raasta', () => {
  assert.match(shareSrc, /function tokenSegmentsDetailed\(s, start\)/);
  assert.match(shareSrc, /function qpDecode\(s\)/);
  assert.match(shareSrc, /NAMED_ENTITIES/);
  assert.match(shareSrc, /g\[1\\u0967١\]/); // Devanagari ank escape roop mein (Wave 49)
});
