// Wave 48 Task 302: share paste saaf aur — Wave 47 (Task 296)
// ke baad bache asal paste-bigad roop probe se jaanche:
// chat ke vaakya mein chipka link (aas-paas shabd/emoji),
// < > quote markdown WhatsApp * _ ~ ` wrapper, aakhir mein
// chipke , ; : ! ? ' " ] } emoji danda slash, beech mein
// zero-width/BOM/soft-hyphen/direction nishan, poora
// URL-encoded roop, http/https/www bina, bada-chhota G=,
// # ke pehle/baad space, '?g=' aur '#/g=' roop, fullwidth
// akshar. Har safai ke baad CRC jaanch lazmi: kata/badla
// payload kisi wrapper mein bhi kabhi nahi khulta (negative
// pin), do link hon to andaza nahi, wajah Hindi mein.
// Sach: real phone/screen-reader UNTESTED, users 0,
// revenue ₹0, pilot gate 0/10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { encodeShareLink, decodeShareHash, isShareHash } from '../src/share.js';
import { parseLandingHash } from '../src/landing.js';
import { formatErrors } from '../src/error-messages.js';

const shareSrc = readFileSync(new URL('../src/share.js', import.meta.url), 'utf8');
const landingSrc = readFileSync(new URL('../src/landing.js', import.meta.url), 'utf8');

function makeGame(name) {
  const w = 28, h = 8;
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

test('chat ke vaakya mein chipka link: aas-paas shabd/emoji', () => {
  khule(`Mera game khelo doston: ${url} mazaa aayega!`, 'words around');
  khule(`ये मेरा गेम है 👉 ${url} 👈 खेलकर बताओ`, 'hindi words + emoji');
  khule(`khelo\n${url}\nkal phir khelenge`, 'newline words');
  khule(`> ${url}`, 'quote prefix');
  khule(`ye lo ${payload} khelo`, 'bare payload words mein');
  khule(`${url}%20khelo%20doston`, '%20 words (browser hash roop)');
  khule(`${url}+khelo`, '+ separator shabd');
  khule(`${url}/khelo`, '/ separator shabd');
  // Wrap se toota link + baad mein shabd: tukde judkar khule,
  // shabd payload mein na ghusein.
  khule(`khelo ${url.slice(0, 60)}\n${url.slice(60)} doston mazaa`, 'wrap + words');
  khule(`khelo ${url.slice(0, 50)} ${url.slice(50, 90)} ${url.slice(90)} doston`,
    'wrap 3 tukde + words');
  khule(`> ${url.slice(0, 60)}\n> ${url.slice(60)}`, 'email quote wrap');
});

test('wrapper mein band link: < > quote markdown WhatsApp', () => {
  khule(`<${url}>`, 'angle');
  khule(`"${url}"`, 'double quote');
  khule(`'${url}'`, 'single quote');
  khule(`“${url}”`, 'smart quote');
  khule(`«${url}»`, 'guillemet');
  khule(`[Mera game khelo](${url})`, 'markdown');
  khule(`(${url})`, 'paren');
  khule(`[${url}]`, 'bracket');
  khule(`{${url}}`, 'brace');
  khule(`*${url}*`, 'whatsapp bold');
  khule(`_${url}_`, 'whatsapp italic');
  khule(`__${url}__`, 'markdown bold underscore');
  khule(`~${url}~`, 'strikethrough');
  khule('`' + url + '`', 'backtick');
  khule(`🎮${url}🎮`, 'emoji dono taraf');
});

test('aakhir mein chipke nishan saaf hon', () => {
  for (const tail of [',', ';', ':', '!', '?', "'", '"', ']', '}', ')', '>',
    '.', '...', '…', '।', '🎮', '/', '*', '~', '`', '|', '\\']) {
    khule(url + tail, `trail ${JSON.stringify(tail)}`);
  }
  khule(`${hash};lang=en`, '; param alag');
  khule(`${url}?utm_source=whatsapp`, '? utm alag');
  khule(`${url}&amp;lang=en`, '&amp; entity');
});

test('beech ke chhupe nishan: zero-width, BOM, direction', () => {
  const at = (ch) => hash.slice(0, 40) + ch + hash.slice(40);
  khule(at('\u200b'), 'zero-width space');
  khule(at('\u200c'), 'zero-width non-joiner');
  khule(at('\u200d'), 'zero-width joiner');
  khule(at('\ufeff'), 'BOM');
  khule(at('\u00ad'), 'soft hyphen');
  khule(at('\u200e'), 'left-to-right mark');
  khule(at('\u202a'), 'direction embedding');
  khule(at('\u2066'), 'direction isolate');
  khule(at('\u00a0'), 'nbsp');
  khule('#g\u200b=' + payload, 'zero-width g= mein');
  khule('\ufeff' + url, 'BOM shuru mein');
});

test('URL-encoded roop khule, dohra-encoded na khule', () => {
  khule(encodeURIComponent(url), 'poora encodeURIComponent');
  khule(url.replace('#', '%23').replace('g=', 'g%3D'), '%23 %3D');
  khule('#g%3Dg1%2E' + payload.slice(3), 'g%3D g1%2E');
  khule(hash.replace(/A/g, '%41'), 'payload akshar %41');
  khule(hash.replace(/-/g, '%2D').replace(/_/g, '%5F'), '%2D %5F');
  khule('#g=g1.' + payload.slice(3).replace(/-/g, '+').replace(/_/g, '/'),
    'standard base64 +/');
  khule(hash + '==', 'padding chipka');
  khule(hash + '==.', 'padding + dot');
  naKhule(encodeURIComponent(encodeURIComponent(url)), 'dohra-encoded');
  naKhule('#g=g1.%3Cscript%3E', '%3C script kabhi na khule');
});

test('scheme/www bina, bada-chhota, # ke aas-paas space', () => {
  khule(url.replace('https://', ''), 'bina scheme');
  khule('www.' + url.replace('https://', ''), 'www bina scheme');
  khule('kunal650.github.io/kheluma/' + hash, 'host + hash');
  khule(url.replace('https://', 'http://'), 'http');
  khule('HTTPS://KUNAL650.GITHUB.IO/kheluma/' + hash, 'bada scheme/host');
  khule('#G=' + payload, 'bada G=');
  khule('#g=G1.' + payload.slice(3), 'bada G1.');
  khule('#G=G1.' + payload.slice(3), 'bada G= G1.');
  khule(url.replace('#', ' #'), '# se pehle space');
  khule(url.replace('#', '# '), '# ke baad space');
  khule(url.replace('#g=', '#g = '), '= ke aas-paas space');
  khule(url.replace('g1.', 'g1 .'), 'g1 . space');
  khule(url.replace('#g=', '?g='), '?g= roop');
  khule(url.replace('#g=', 'g='), 'path g= roop');
  khule('#/' + hash.slice(1), '#/g= roop');
  khule('#/play' + hash, '#/play#g= roop');
  khule('#ｇ=ｇ1.' + payload.slice(3), 'fullwidth g=');
  khule(url.replace(/[!-~]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0xfee0)),
    'poora fullwidth link');
  khule('#g=g1。' + payload.slice(3), 'japanese dot');
});

test('negative: kata payload kisi wrapper/shabd mein na khule', () => {
  for (let i = 10; i < hash.length; i++) {
    naKhule(`khelo https://x/${hash.slice(0, i)} doston`, `kata words ${i}`);
    naKhule(`_https://x/${hash.slice(0, i)}_`, `kata italic ${i}`);
    naKhule(`<https://x/${hash.slice(0, i)}>`, `kata angle ${i}`);
  }
  naKhule(`khelo ${url.slice(0, -5)} doston`, 'kata + shabd jodkar bhi na');
  naKhule(hash.slice(0, 60) + hash.slice(70), 'beech ka tukda gayab');
  naKhule(`${hash.slice(0, 60)} ${hash.slice(90)} ${hash.slice(60, 90)}`,
    'tukde ulte kram mein');
});

test('negative: badla/appended payload kabhi na khule', () => {
  for (let i = 6; i < hash.length; i += 3) {
    const f = hash.slice(0, i) + (hash[i] === 'A' ? 'B' : 'A') + hash.slice(i + 1);
    naKhule(`khelo https://x/${f} doston`, `badla words ${i}`);
    const zw = 'https://x/' + f;
    naKhule(zw.slice(0, 40) + '\u200b' + zw.slice(40), `badla zwsp ${i}`);
    naKhule(encodeURIComponent('https://x/' + f), `badla encoded ${i}`);
    naKhule(`_https://x/${f}_`, `badla italic ${i}`);
  }
  naKhule(url + 'A', 'appended akshar');
  naKhule(url + 'A khelo', 'appended akshar + shabd');
  naKhule(url + '7', 'appended ank');
  naKhule('#g=g1.' + payload.slice(3).split('')
    .map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join(''),
    'payload case ulta (caps lock) — jaankari gayi, na khule');
});

test('negative: do link, khaali, galat roop — Hindi wajah', () => {
  const doosra = encodeShareLink(makeGame('Doosra'), BASE).url;
  // Task 312 pin badla: wahi link do baar ho to ek hi game
  // CRC se sabit hai, woh khulta hai; do alag sahi game hon
  // to ab bhi andaza nahi, duplicate Hindi wajah.
  khule(`${url} ${url}`, 'wahi link do baar (Task 312)');
  for (const input of [`${url} khelo ${doosra}`]) {
    const p = parseLandingHash(input, { lang: 'hi' });
    assert.equal(p.mode, 'invalid', 'do link andaza nahi');
    assert.equal(p.errors[0].code, 'LANDING_DUPLICATE_GAME');
    assert.match(formatErrors(p.errors, 'hi'), /दो गेम/);
    assert.equal(decodeShareHash(input).errors[0].code, 'LANDING_DUPLICATE_GAME');
  }
  const khaali = parseLandingHash('https://x/?g=', { lang: 'hi' });
  assert.equal(khaali.mode, 'invalid', '?g= khaali chup edit na khule');
  assert.equal(khaali.errors[0].code, 'SHARE_EMPTY');
  assert.match(formatErrors(khaali.errors, 'hi'), /कोई गेम नहीं/);
  naKhule('#g=', 'khaali hash');
  naKhule('#g', 'bare g');
  naKhule('#g=g2.abc', 'g2 roop');
  naKhule('#g=hello', 'hello payload');
  // Share nishan hi na ho to aam editor landing bachi rahe.
  for (const input of ['', '#', '#templates', '#edit', '#lang=en',
    'https://example.test/kheluma/']) {
    assert.equal(parseLandingHash(input, { lang: 'hi' }).mode, 'edit',
      `editor landing ${JSON.stringify(input)}`);
  }
  assert.equal(isShareHash(`khelo ${url} doston`), true);
  assert.equal(isShareHash('#g='), false);
  assert.equal(isShareHash('#templates'), false);
});

test('source pin: safai + CRC jaanch raasta', () => {
  assert.match(shareSrc, /export function normalizeSharePaste\(input\)/);
  assert.match(shareSrc, /function findShareMarkers\(s\)/);
  assert.match(shareSrc, /function tokenSegments\(s, start\)/);
  assert.match(shareSrc, /LANDING_DUPLICATE_GAME/);
  assert.match(landingSrc, /hasSharePasteMarker\(input\)/);
});
