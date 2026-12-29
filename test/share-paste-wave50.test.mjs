// Wave 50 Task 312: share paste aur roop — Wave 48/49 ke
// baad asal chat ke aur roop probe se jaanche: Telegram/
// Discord formatting aur share-wrapper, Hindi viram chihn
// (danda/double-danda), parentheses ke andar, shortener
// jaisa dikhne wala par asal link, line ke beech toota
// link, tab/nbsp, Devanagari ank chipke, QR scanner
// prefix aur, do link ek sahi ek kata. Probe mein mile
// asal bug fix hue: do nishan hon to faisla CRC karta hai
// (ek sahi + ek kata, ya wahi link do baar, khulta hai;
// do alag sahi ab bhi duplicate), toote tukdo ke beech
// English/Roman shabd junk chhodkar jod, payload ka ank
// Devanagari/Arabic-Indic ban jaye to asal ank wala jod,
// Roman shabd link se chipak jaye (urlkhelo / khelog1....)
// to shabd hata kar jod. Har safai ke baad CRC jaanch
// lazmi: kata/badla payload kisi naye roop mein bhi kabhi
// nahi khulta (negative pin).
// Sach: real phone/screen-reader UNTESTED, asal WhatsApp/
// Telegram/Discord/QR-scanner app mein paste UNTESTED,
// users 0, revenue ₹0, pilot gate 0/10.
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
const url2 = encodeShareLink(makeGame('Doosra Khel'), BASE).url;
const hash = new URL(url).hash;
const payload = hash.slice(3); // g1....
const body = payload.slice(3);
const kata = url.slice(0, -12);
const badla = url.slice(0, -3) + (url.at(-3) === 'A' ? 'B' : 'A') + url.slice(-2);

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

test('Telegram/Discord formatting aur share wrapper', () => {
  khule(`**${url}**`, 'bold **url**');
  khule(`__${url}__`, 'underline __url__');
  khule(`~~${url}~~`, 'strike ~~url~~');
  khule(`||${url}||`, 'spoiler ||url||');
  khule(`||**${url}**||`, 'spoiler+bold');
  khule(`__**${url}**__`, '__**url**__');
  khule(`[khelo doston](${url})`, 'masked link');
  khule(`[khelo](<${url}>)`, 'masked <url>');
  khule(`[khelo](${url} "mera game")`, 'masked title ke saath');
  khule(`[${url}](${url})`, 'masked [url](url) dohra nishan');
  khule(`> ${url}`, 'quote > url');
  khule(`>>> ${url}`, 'Discord >>> url');
  khule('`' + url + '`', 'inline code');
  khule(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=khelo`,
    'Telegram share wrapper');
  khule(`https://api.whatsapp.com/send?text=${encodeURIComponent('khelo ' + url)}`,
    'WhatsApp api send wrapper');
  khule(`https://wa.me/?text=${encodeURIComponent(url)}`, 'wa.me wrapper');
  khule(`<${url}|khelo doston>`, 'Slack <url|text>');
  khule(`<a href="${url}">${url}</a>`, 'HTML anchor text=url');
  khule(`[khelo][1]\n\n[1]: ${url}`, 'markdown reference link');
  khule(`khelo[^1]\n\n[^1]: ${url}`, 'footnote');
  khule(`\\url{${url}}`, 'LaTeX url');
  khule(`\\href{${url}}{khelo}`, 'LaTeX href');
  khule(`Kheluma\nmera game khelo\n${url}\nBrowser mein khelo`,
    'link preview title+url+desc');
  khule(`<t:1767000000:R> ${url}`, 'Discord timestamp');
  khule(`@doston ${url} <@123456>`, 'mention ke saath');
});

test('Hindi viram chihn aur parentheses ke andar', () => {
  khule(`।${url}।`, 'danda dono taraf');
  khule(`${url}॥`, 'double danda baad mein');
  khule(`॥${url}॥`, 'double danda dono taraf');
  khule(`${url}। खेलकर बताओ`, 'danda + Hindi vaakya');
  khule(`खेलो।${url}`, 'Hindi vaakya danda link');
  khule(`${url}!।`, 'url!।');
  khule(`${url}?।`, 'url?।');
  khule(`${url},।`, 'url,।');
  khule(`${url}॰`, 'url॰');
  khule(`(${url}।)`, '(url।)');
  khule(`“${url}।”`, 'Hindi quote + danda');
  khule(`${url}—`, 'url— em dash');
  khule(`—${url}—`, '—url—');
  khule(`।${payload}।`, 'bare payload danda mein');
  khule(`${url.slice(0, 60)}।${url.slice(60)}`, 'danda tukdo ke beech');
  khule(`(${url})`, '(url)');
  khule(`((${url}))`, '((url)) nested');
  khule(`(khelo: ${url})`, '(khelo: url)');
  khule(`(${url} khelo)`, '(url khelo)');
  khule(`(${url}).`, '(url).');
  khule(`(${url}.)`, '(url.)');
  khule(`${url})`, 'url) unmatched');
  khule(`(${url}`, '(url unmatched');
  khule(`[${url})`, '[url) mismatched');
  khule(`（${url}）`, 'fullwidth parentheses');
  khule(`(${url.slice(0, 60)}) (${url.slice(60)})`, 'parentheses tukde');
});

test('shortener jaisa dikhne wala par asal link', () => {
  khule(`https://bit.ly/3xYzAb#g=g1.${body}`, 'bit.ly + hash');
  khule(`https://t.co/aBc123Xy#g=g1.${body}`, 't.co + hash');
  khule(`tinyurl.com/kheluma#g=g1.${body}`, 'tinyurl bina scheme');
  khule(`https://bit.ly/g1.${body}`, 'short path mein payload');
  khule(`https://example.com/g=g1.${body}`, 'path g=g1. roop');
  khule(`https://bit.ly/abc?g=g1.${body}`, 'short query ?g=');
  khule(`https://bit.ly/abc?utm_source=wa#g=g1.${body}`, 'utm + hash');
  khule(`${BASE}?fbclid=IwAR123xyz#g=g1.${body}`, 'fbclid hash se pehle');
  khule(`https://www.google.com/url?q=${encodeURIComponent(url)}&sa=D`,
    'Google redirect wrapper');
  khule(`https://l.facebook.com/l.php?u=${encodeURIComponent(url)}&h=AT123`,
    'Facebook l.php wrapper');
  khule(`https://www.youtube.com/redirect?q=${encodeURIComponent(url)}`,
    'YouTube redirect wrapper');
  khule(`https://nam.safelinks.protection.outlook.com/?url=${encodeURIComponent(url)}&data=05`,
    'Outlook safelinks wrapper');
  khule(`googlechrome://navigate?url=${encodeURIComponent(url)}`,
    'Chrome navigate wrapper');
  khule(`intent://kunal650.github.io/kheluma/#g=g1.${body}#Intent;scheme=https;end`,
    'Android intent URI');
  khule(`http://192.168.1.5:8000/#g=g1.${body}`, 'LAN IP host');
  khule(`https://example.com:8080/kheluma/#g=g1.${body}`, 'port wala host');
  khule(`https://kunal@example.com/#g=g1.${body}`, 'userinfo host');
  khule(`https:\\\\kunal650.github.io\\kheluma\\#g=g1.${body}`, 'backslash URL');
  khule(`${BASE}#!g=g1.${body}`, 'hashbang #!g=');
  khule(`${BASE}##g=g1.${body}`, 'double hash ##g=');
  khule(`${url}#`, 'aakhir mein chipka #');
  khule(`${url}#khelo`, 'hash section baad mein');
  khule(`bit.ly/kheluma par khelo: ${url}`, 'short text + asal link');
});

test('line ke beech toota link, shabd junk ke saath bhi', () => {
  khule(`${url.slice(0, 60)}\n\n${url.slice(60)}`, 'blank line beech mein');
  khule(`${url.slice(0, 60)}\n>\n> ${url.slice(60)}`, 'quote blank line');
  khule(`${url.slice(0, 60)} khelo ${url.slice(60)}`,
    'English/Roman shabd tukdo ke beech');
  khule(`${url.slice(0, 60)}\nkhelo doston\n${url.slice(60)}`,
    'shabd line tukdo ke beech');
  khule(`${url.slice(0, 60)} (part 2) ${url.slice(60)}`, '(part 2) beech mein');
  khule(`${url.slice(0, 60)}...more\n${url.slice(60)}`, '...more beech mein');
  khule(`${url.slice(0, 60)}\nKunal: baaki ye raha\n${url.slice(60)}`,
    'username line tukdo ke beech');
  khule(`• ${url.slice(0, 60)}\n• ${url.slice(60)}`, 'bullet • tukde');
  khule(`१. ${url.slice(0, 60)}\n२. ${url.slice(60)}`, 'Hindi ank numbered tukde');
  khule(`१) ${url.slice(0, 60)}\n२) ${url.slice(60)}`, 'Hindi ank paren tukde');
  khule(`${BASE}\n#g=g1.${body}`, 'host/hash boundary par toota');
  khule(`${url.slice(0, 60)}\t \n\t${url.slice(60)}`, 'tab line kinare');
  khule(`${url.slice(0, 50)}\n\n${url.slice(50, 90)}\n\n${url.slice(90)}`,
    'teen tukde blank line ke saath');
  khule(`${url.slice(0, 60)}\r\n\r\n    ${url.slice(60)}`, 'CRLF blank + indent');
});

test('tab, nbsp aur aas-paas ke format', () => {
  khule(`\t${url}\t`, 'tab dono taraf');
  khule(`${url.slice(0, 60)}\t${url.slice(60)}`, 'tab tukdo ke beech');
  khule(`\u00a0${url}\u00a0`, 'nbsp dono taraf');
  khule(`${url.slice(0, 60)}\u00a0${url.slice(60)}`, 'nbsp tukdo ke beech');
  khule(`${url.slice(0, 60)}\u202f${url.slice(60)}`, 'narrow nbsp beech mein');
  khule(`${url.slice(0, 60)}\u2009${url.slice(60)}`, 'thin space beech mein');
  khule(`${url.slice(0, 60)}\u2003${url.slice(60)}`, 'em space beech mein');
  khule(`${url.slice(0, 60)}\u2007${url.slice(60)}`, 'figure space beech mein');
  khule(`#g\t=\tg1.${body}`, 'tab marker ke beech');
  khule(`#g\u00a0=\u00a0g1.${body}`, 'nbsp marker ke beech');
  khule(`"${url}",khelo`, 'CSV cell');
  khule(`khelo\t${url}\tdoston`, 'TSV cell');
  khule(`{"url": "${url}", "name": "mera"}`, 'JSON object');
  khule(`<link>${url}</link>`, 'XML link tag');
  khule(`url: ${url}`, 'YAML');
  khule(`GAME_URL=${url}`, 'env var');
  khule(`export GAME_URL="${url}"`, 'shell export');
});

test('Devanagari ank chipke aur payload ank badla', () => {
  khule(`१२३${url}`, 'ank pehle chipke');
  khule(`${url}१२३`, 'ank baad chipke');
  khule(`१२३${payload}४५६`, 'ank dono taraf bare payload');
  khule(`१. ${url}`, '१. numbering');
  khule(`(१) ${url}`, '(१) numbering');
  khule(`${url.slice(0, 60)}१२३${url.slice(60)}`, 'ank tukdo ke beech');
  khule(`${url}①②③`, 'circled ank baad mein');
  khule(`${url}¹²³`, 'superscript ank baad mein');
  khule(`${url}١٢٣`, 'Arabic-Indic ank baad mein');
  // Payload ka ank Hindi ank ban jaye to asal ank wala jod
  // CRC se khulta hai (smart-dash jaisa hi niyam).
  const dev = (s) => s.replace(/\d/g, (d) => '०१२३४५६७८९'[d]);
  const arab = (s) => s.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
  assert.ok(/\d/.test(body), 'payload mein ank hai (pin)');
  khule(`#g=g1.${dev(body)}`, 'saare ank Devanagari');
  khule(`#g=g1.${arab(body)}`, 'saare ank Arabic-Indic');
  const di = body.search(/\d/);
  khule(`#g=g1.${body.slice(0, di)}${dev(body[di])}${body.slice(di + 1)}`,
    'ek ank Devanagari beech mein');
  // Circled ank marker mein jaankari gayi maani jaati hai.
  naKhule(`#g=g①.${body}`, 'g①. circled marker na khule');
});

test('QR scanner prefix aur', () => {
  khule(`QR Code: ${url}`, 'QR Code: prefix');
  khule(`QRCode:${url}`, 'QRCode: chipka prefix');
  khule(`Result: ${url}`, 'Result: prefix');
  khule(`Content: ${url}`, 'Content: prefix');
  khule(`Raw value: ${url}`, 'Raw value: prefix');
  khule(`Barcode: ${url}`, 'Barcode: prefix');
  khule(`Scanned: ${url}`, 'Scanned: prefix');
  khule(`Type: URL\nContent: ${url}`, 'Type/Content do line');
  khule(`Format: QR_CODE\nRaw value: ${url}`, 'Format/Raw do line');
  khule(`Parsed result\n${url}\nRaw result\n${url}`,
    'ZXing parsed+raw wahi link do baar');
  khule(`क्यूआर कोड: ${url}`, 'Hindi QR prefix');
  khule(`स्कैन किया: ${url}`, 'Hindi scan prefix');
  khule(`URL:${url}`, 'URL: chipka prefix');
  khule(`Link: ${url}`, 'Link: prefix');
  khule(`Open link: ${url}`, 'Open link: prefix');
  khule(`Scanned on 29 Dec 2026, 7:35 AM\n${url}`, 'scanner timestamp line');
  khule(`qr-code://${url}`, 'qr-code:// wrapper');
  khule(`Kheluma — make 2D games\n${url}`, 'Lens title + url');
});

test('do link: ek sahi ek kata khule, do alag sahi duplicate', () => {
  khule(`${url} ${kata}`, 'sahi + kata (wahi game)');
  khule(`${kata} ${url}`, 'kata + sahi (wahi game)');
  khule(`${url} ${url2.slice(0, -12)}`, 'sahi + kata (alag game)');
  khule(`${url2.slice(0, -12)} ${url}`, 'kata alag + sahi');
  khule(`${url} ${badla}`, 'sahi + badla');
  khule(`${badla} ${url}`, 'badla + sahi');
  khule(`${url} ${url}`, 'wahi sahi do baar');
  khule(`khelo ${kata}...\npoora link: ${url}`, 'preview kata + poora neeche');
  khule(`#g=${payload}&g=${payload}&lang=en`, 'dohra g param + lang');
  assert.equal(parseLandingHash(`#g=${payload}&g=${payload}&lang=en`).lang, 'en');
  for (const input of [`${url} ${url2}`, `${url2} ${url}`,
      `#g=${payload}&g=${new URL(url2).hash.slice(3)}`]) {
    const p = parseLandingHash(input, { lang: 'hi' });
    assert.equal(p.mode, 'invalid', 'do alag sahi andaza nahi');
    assert.equal(p.errors[0].code, 'LANDING_DUPLICATE_GAME');
    assert.match(formatErrors(p.errors, 'hi'), /दो गेम/);
    assert.equal(decodeShareHash(input).errors[0].code, 'LANDING_DUPLICATE_GAME');
  }
  naKhule(`${kata} ${kata}`, 'kata + kata');
  naKhule(Array(9).fill(url).join(' '), '9 nishan budget se bahar');
});

test('Roman shabd chipka link', () => {
  khule(`${url}khelo`, 'url + khelo chipka');
  khule(`${url}Khelo`, 'url + Khelo chipka');
  khule(`khelo${payload}`, 'khelo + bare payload chipka');
  khule(`${payload}khelo`, 'bare payload + khelo chipka');
  khule(`khelo${payload}khelo`, 'bare payload dono taraf chipka');
  khule(`khelo${url}`, 'khelo + url chipka');
  // Ek-do akshar, ank ya all-caps chipka ab bhi nahi khulta.
  naKhule(url + 'A', 'chipka ek akshar');
  naKhule(url + 'ab', 'chipke do akshar');
  naKhule(url + 'ABC', 'chipke all-caps akshar');
  naKhule(url + '7', 'chipka ank');
  naKhule(url + 'khelo123', 'shabd+ank chipka');
  naKhule(kata + 'khelo', 'kata + khelo chipka');
  naKhule(badla + 'khelo', 'badla + khelo chipka');
  naKhule(url + 'A khelo', 'chipka akshar + alag shabd (Wave 48 pin)');
  naKhule(encodeURIComponent(encodeURIComponent(url)),
    'dohra-encoded bare raaste se na khule');
});

test('negative: kata/badla naye roop mein bhi na khule', () => {
  for (let i = 20; i < hash.length; i += 5) {
    const kataI = `https://x/${hash.slice(0, i)}`;
    naKhule(`**${kataI}**`, `kata bold ${i}`);
    naKhule(`।${kataI}।`, `kata danda ${i}`);
    naKhule(`(${kataI})`, `kata paren ${i}`);
    naKhule(`QR Code: ${kataI}`, `kata QR prefix ${i}`);
    naKhule(`${kataI.slice(0, 60)} khelo doston ${kataI.slice(60)}`,
      `kata shabd-junk toota ${i}`);
    naKhule(`${kataI}khelo`, `kata chipka shabd ${i}`);
    naKhule(`khelo${hash.slice(3, i)}`, `kata bare chipka ${i}`);
    const f = hash.slice(0, i) + (hash[i] === 'A' ? 'B' : 'A') + hash.slice(i + 1);
    naKhule(`||https://x/${f}||`, `badla spoiler ${i}`);
    naKhule(`https://x/${f.slice(0, 60)} khelo ${f.slice(60)}`,
      `badla shabd-junk toota ${i}`);
    naKhule('#g=g1.' + f.slice(6).replace(/\d/g, (d) => '०१२३४५६७८९'[d]),
      `badla Hindi-ank roop ${i}`);
  }
  naKhule(`https://bit.ly/abc#g=g1.${body.slice(0, -8)}`, 'kata shortener hash');
  naKhule(`\t${kata}\u00a0`, 'kata tab/nbsp');
  // Kata tukda + doosre game ka tukda shabd-junk ke saath bhi na.
  naKhule(`${url.slice(0, 60)} khelo ${url2.slice(60)}`,
    'kata tukda + doosra tukda shabd beech mein');
});

test('editor landing bachi rahe, source pin', () => {
  for (const input of ['', '#', '#templates', '#edit', '#lang=en',
    'https://example.test/kheluma/', 'king1.abc']) {
    assert.equal(parseLandingHash(input, { lang: 'hi' }).mode, 'edit',
      `editor landing ${JSON.stringify(input)}`);
  }
  assert.equal(isShareHash(`||${url}||`), true);
  assert.equal(isShareHash('#templates'), false);
  assert.match(shareSrc, /function tryShareMarker\(s, start\)/);
  assert.match(shareSrc, /function hindiDigitText\(text\)/);
  assert.match(shareSrc, /LANDING_DUPLICATE_GAME/);
});
